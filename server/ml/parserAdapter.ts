import { MODEL_CONFIG } from './modelConfig';
import { getParserSession, filterInputsForSession, hasParserOnnxWeights } from './modelRegistry';
import { decodeBioSpans, deduplicateSpans, assembleParsedResumeFromSpans } from './bioDecoder';
import { ResumeParserV3Result, ExtractedBioSpan, LatencyBreakdown, ModelPrecision } from './types';
import { parseSelfEngine } from '../resumeEngine';

export async function parseWithMiniLMV3(
  rawText: string,
  fileName = 'resume.pdf',
  precisionOverride?: ModelPrecision,
  forceEnable = false
): Promise<ResumeParserV3Result> {
  const startFull = Date.now();
  const precision = precisionOverride || MODEL_CONFIG.PARSER_PRECISION;

  // 1. Check feature flag (unless explicitly bypassed in sandbox / test runner)
  if (!MODEL_CONFIG.ENABLE_MINILM_V3 && !forceEnable) {
    const fallbackRes = parseSelfEngine(rawText, fileName);
    return {
      parsed: fallbackRes,
      rawSpans: [],
      engineUsed: 'self',
      requestedEngine: 'minilm-v3',
      isFallback: true,
      fallbackReason: 'MiniLM V3 feature flag is disabled (ENABLE_MINILM_V3=false). Routed to Native NLP fallback.',
      precision,
      latency: {
        tokenizationMs: 0,
        warmInferenceMs: 0,
        postProcessingMs: 0,
        fullDocumentMs: Date.now() - startFull
      },
      modelVersion: MODEL_CONFIG.PARSER_VERSION
    };
  }

  // 2. Validate input constraints
  const cleanText = (rawText || '').trim();
  if (!cleanText || cleanText.length < 20) {
    const fallbackRes = parseSelfEngine(cleanText, fileName);
    return {
      parsed: fallbackRes,
      rawSpans: [],
      engineUsed: 'self',
      requestedEngine: 'minilm-v3',
      isFallback: true,
      fallbackReason: 'Document text content is empty or under minimum length (<20 chars).',
      precision,
      latency: {
        tokenizationMs: 0,
        warmInferenceMs: 0,
        postProcessingMs: 0,
        fullDocumentMs: Date.now() - startFull
      },
      modelVersion: MODEL_CONFIG.PARSER_VERSION
    };
  }

  // Bound text length for memory security
  const safeText = cleanText.slice(0, MODEL_CONFIG.MAX_RESUME_TEXT_CHARS);

  // 3. Gracefully degrade without error logs when local .onnx weights are not present
  if (!hasParserOnnxWeights(precision)) {
    const fallbackRes = parseSelfEngine(safeText, fileName);
    return {
      parsed: fallbackRes,
      rawSpans: [],
      engineUsed: 'self',
      requestedEngine: 'minilm-v3',
      isFallback: true,
      fallbackReason: 'Local MiniLM V3 ONNX weights not bundled on server; executed Native NLP fallback.',
      precision,
      latency: {
        tokenizationMs: 0,
        warmInferenceMs: 0,
        postProcessingMs: 0,
        fullDocumentMs: Date.now() - startFull
      },
      modelVersion: MODEL_CONFIG.PARSER_VERSION
    };
  }

  try {
    const sessionState = await getParserSession(precision);
    const { model, tokenizer, labels, inputNames, coldStartMs } = sessionState;

    const startTok = Date.now();
    // Tokenize with offsets
    const encoded = tokenizer(safeText, {
      return_offsets_mapping: true,
      truncation: true,
      max_length: 512
    });
    const tokenizationMs = Date.now() - startTok;

    // Filter inputs to exactly match session expectations (e.g. omit token_type_ids if not in ONNX graph)
    const filteredInputs = filterInputsForSession(encoded, inputNames);

    // Warm inference
    const startInf = Date.now();
    const outputs = await model(filteredInputs);
    const warmInferenceMs = Date.now() - startInf;

    // Post-processing
    const startPost = Date.now();
    const logitsTensor = outputs.logits;
    const [batchSize, seqLen, numClasses] = logitsTensor.dims;
    const logitsData: Float32Array = logitsTensor.data;

    // Argmax predictions
    const predLabelIds = new Array<number>(seqLen);
    for (let i = 0; i < seqLen; i++) {
      let maxVal = -Infinity;
      let maxIdx = 0;
      const rowOffset = i * numClasses;
      for (let c = 0; c < numClasses; c++) {
        const val = logitsData[rowOffset + c];
        if (val > maxVal) {
          maxVal = val;
          maxIdx = c;
        }
      }
      predLabelIds[i] = maxIdx;
    }

    const tokenOffsets: Array<[number, number]> = [];
    if (encoded.offset_mapping && encoded.offset_mapping.data) {
      const flat = Array.from(encoded.offset_mapping.data as any);
      for (let k = 0; k < flat.length; k += 2) {
        tokenOffsets.push([Number(flat[k]), Number(flat[k + 1])]);
      }
    }

    const rawSpans = decodeBioSpans(safeText, tokenOffsets, predLabelIds, labels, logitsData, numClasses);
    const dedupedSpans = deduplicateSpans(rawSpans);
    const parsed = assembleParsedResumeFromSpans(safeText, dedupedSpans, fileName);
    parsed.parserModel = `AuraATS-Resume-Parser-MiniLM-V3-${precision.toUpperCase()}`;

    const postProcessingMs = Date.now() - startPost;
    const fullDocumentMs = Date.now() - startFull;

    const latency: LatencyBreakdown = {
      coldStartMs,
      tokenizationMs,
      warmInferenceMs,
      postProcessingMs,
      fullDocumentMs
    };

    return {
      parsed,
      rawSpans: dedupedSpans,
      engineUsed: 'minilm-v3',
      requestedEngine: 'minilm-v3',
      isFallback: false,
      precision,
      latency,
      modelVersion: MODEL_CONFIG.PARSER_VERSION
    };
  } catch (err: any) {
    console.warn('[MiniLM V3 Parser Adapter] Inference failure, executing acyclic Native fallback:', err?.message || err);
    const fallbackRes = parseSelfEngine(safeText, fileName);
    return {
      parsed: fallbackRes,
      rawSpans: [],
      engineUsed: 'self',
      requestedEngine: 'minilm-v3',
      isFallback: true,
      fallbackReason: `MiniLM V3 exception: ${err?.message || 'Inference failure'}. Acyclically degraded to Native NLP.`,
      precision,
      latency: {
        tokenizationMs: 0,
        warmInferenceMs: 0,
        postProcessingMs: 0,
        fullDocumentMs: Date.now() - startFull
      },
      modelVersion: MODEL_CONFIG.PARSER_VERSION
    };
  }
}
