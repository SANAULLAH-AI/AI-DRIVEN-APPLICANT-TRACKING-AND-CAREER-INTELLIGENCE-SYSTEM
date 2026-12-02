import { MODEL_CONFIG } from './modelConfig';
import { getEmbedderSession, filterInputsForSession, hasEmbedderOnnxWeights } from './modelRegistry';
import { SemanticEmbedderV1Result, ModelPrecision } from './types';
import { generateDeterministic384Vector } from '../../src/utils/clientEmbedding';
import { callRemoteEmbed, isRemoteMlAvailableFast } from './remoteAuraClient';

export async function generateSemanticMiniLMEmbedding(
  text: string,
  precisionOverride?: ModelPrecision,
  forceEnable = false
): Promise<SemanticEmbedderV1Result> {
  const startT = Date.now();
  const precision = precisionOverride || MODEL_CONFIG.EMBEDDER_PRECISION;
  const cleanText = (text || '').trim();

  // 1. Check feature flag (unless forced in sandbox / test runner)
  if (!MODEL_CONFIG.ENABLE_SEMANTIC_MINILM_V1 && !forceEnable) {
    const hashVec = generateDeterministic384Vector(cleanText);
    return {
      embedding: hashVec,
      dimensions: 384,
      isNeural: false,
      model: 'deterministic-harmonic-hash-384',
      version: 'v1.0-legacy-fallback',
      precision,
      latencyMs: Date.now() - startT,
      isFallback: true,
      executionSource: 'deterministic-hash-fallback',
      fallbackReason: 'Semantic MiniLM V1 feature flag disabled (ENABLE_SEMANTIC_MINILM_V1=false). Routed to legacy hash fallback.',
      generatedAt: new Date().toISOString()
    };
  }

  // 2. Handle empty text
  if (!cleanText) {
    return {
      embedding: new Array(384).fill(0),
      dimensions: 384,
      isNeural: true,
      model: MODEL_CONFIG.EMBEDDER_MODEL_NAME,
      version: MODEL_CONFIG.EMBEDDER_VERSION,
      precision,
      latencyMs: Date.now() - startT,
      isFallback: false,
      executionSource: 'local-onnx',
      generatedAt: new Date().toISOString()
    };
  }

  const safeText = cleanText.slice(0, MODEL_CONFIG.MAX_EMBEDDING_TEXT_CHARS);

  // 3. Tier 1 Check: If local .onnx weights are absent, try Tier 2 Remote FastAPI /v1/embed -> Tier 3 Deterministic 384-d Hash
  if (!hasEmbedderOnnxWeights(precision)) {
    const shouldTryRemote = forceEnable || isRemoteMlAvailableFast();

    if (shouldTryRemote) {
      const remoteRes = await callRemoteEmbed(safeText, {
        modelVersion: precision,
        bypassCooldown: forceEnable,
        logToAudit: forceEnable,
      });

      if (remoteRes.ok && remoteRes.embedding.length === 384) {
        return {
          embedding: remoteRes.embedding,
          dimensions: 384,
          isNeural: true,
          model: MODEL_CONFIG.EMBEDDER_MODEL_NAME,
          version: `remote-${remoteRes.modelVersion}-${MODEL_CONFIG.EMBEDDER_VERSION}`,
          precision,
          latencyMs: Date.now() - startT,
          isFallback: false,
          executionSource: 'remote-fastapi',
          generatedAt: new Date().toISOString(),
        };
      }

      const hashVec = generateDeterministic384Vector(safeText);
      return {
        embedding: hashVec,
        dimensions: 384,
        isNeural: false,
        model: 'deterministic-harmonic-hash-384',
        version: 'v1.0-legacy-fallback',
        precision,
        latencyMs: Date.now() - startT,
        isFallback: true,
        executionSource: 'deterministic-hash-fallback',
        fallbackReason: `Local ONNX absent & Remote FastAPI /v1/embed unavailable (${remoteRes.error || 'error'}); using deterministic 384-d harmonic fallback.`,
        generatedAt: new Date().toISOString(),
      };
    }

    const hashVec = generateDeterministic384Vector(safeText);
    return {
      embedding: hashVec,
      dimensions: 384,
      isNeural: false,
      model: 'deterministic-harmonic-hash-384',
      version: 'v1.0-legacy-fallback',
      precision,
      latencyMs: Date.now() - startT,
      isFallback: true,
      executionSource: 'deterministic-hash-fallback',
      fallbackReason: 'Local Semantic MiniLM ONNX binary not bundled on server (Remote FastAPI skipped/cooldown); using deterministic 384-d harmonic fallback.',
      generatedAt: new Date().toISOString()
    };
  }

  try {
    const sessionState = await getEmbedderSession(precision);
    const { model, tokenizer, inputNames } = sessionState;

    const encoded = tokenizer(safeText, {
      truncation: true,
      max_length: 256
    });

    const filteredInputs = filterInputsForSession(encoded, inputNames);
    const outputs = await model(filteredInputs);

    let rawVector: number[] = [];

    // Check if graph directly produces sentence_embedding
    if (outputs.sentence_embedding) {
      rawVector = Array.from(outputs.sentence_embedding.data as Float32Array).slice(0, 384);
    } else if (outputs.last_hidden_state) {
      // Execute Sentence-Transformers mean pooling on non-padded tokens
      const hiddenTensor = outputs.last_hidden_state;
      const [batch, seqLen, hiddenDim] = hiddenTensor.dims;
      const hiddenData: Float32Array = hiddenTensor.data;
      const maskData: BigInt64Array | Int32Array = encoded.attention_mask.data;

      const sumVec = new Array<number>(hiddenDim).fill(0);
      let validCount = 0;

      for (let i = 0; i < seqLen; i++) {
        const mask = Number(maskData[i]);
        if (mask > 0) {
          validCount++;
          const offset = i * hiddenDim;
          for (let d = 0; d < hiddenDim; d++) {
            sumVec[d] += hiddenData[offset + d];
          }
        }
      }

      const denom = Math.max(1, validCount);
      rawVector = sumVec.map(v => v / denom).slice(0, 384);
    } else {
      throw new Error('ONNX model did not output sentence_embedding or last_hidden_state');
    }

    // Ensure strict L2 unit-norm
    const norm = Math.sqrt(rawVector.reduce((sum, val) => sum + val * val, 0));
    const normalizedVector = norm > 1e-12 ? rawVector.map(v => v / norm) : rawVector;

    return {
      embedding: normalizedVector,
      dimensions: 384,
      isNeural: true,
      model: MODEL_CONFIG.EMBEDDER_MODEL_NAME,
      version: MODEL_CONFIG.EMBEDDER_VERSION,
      precision,
      latencyMs: Date.now() - startT,
      isFallback: false,
      executionSource: 'local-onnx',
      generatedAt: new Date().toISOString()
    };
  } catch (err: any) {
    console.warn('[Semantic MiniLM V1 Adapter] Inference error, falling back to legacy vectorizer:', err?.message || err);
    const hashVec = generateDeterministic384Vector(safeText);
    return {
      embedding: hashVec,
      dimensions: 384,
      isNeural: false,
      model: 'deterministic-harmonic-hash-384',
      version: 'v1.0-legacy-fallback',
      precision,
      latencyMs: Date.now() - startT,
      isFallback: true,
      executionSource: 'deterministic-hash-fallback',
      fallbackReason: `Semantic MiniLM V1 exception: ${err?.message || 'Inference error'}. Degraded to legacy hash vectorizer.`,
      generatedAt: new Date().toISOString()
    };
  }
}
