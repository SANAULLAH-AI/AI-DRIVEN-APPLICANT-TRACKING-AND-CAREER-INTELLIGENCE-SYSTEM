import { MODEL_CONFIG } from './modelConfig';
import { getParserSession, filterInputsForSession, hasParserOnnxWeights } from './modelRegistry';
import { decodeBioSpans, deduplicateSpans, assembleParsedResumeFromSpans } from './bioDecoder';
import { ResumeParserV3Result, LatencyBreakdown, ModelPrecision } from './types';
import { parseSelfEngine } from '../resumeEngine';
import { callRemoteParseResume, isRemoteMlAvailableFast, RemoteParseResponse } from './remoteAuraClient';

function buildParsedFromRemoteMiniLM(
  remoteRes: RemoteParseResponse,
  safeText: string,
  fileName: string
) {
  // Reconstruct structured ParsedResume directly from Remote MiniLM-V3 spans/fields
  const baseFromSpans = assembleParsedResumeFromSpans(safeText, remoteRes.spans, fileName);

  const mergedSkills = Array.from(
    new Set([
      ...(remoteRes.skills || []),
      ...(baseFromSpans.extractedSkills?.technical || []),
    ].filter(Boolean))
  );
  const mergedCerts = Array.from(
    new Set([
      ...(remoteRes.certifications || []),
      ...(baseFromSpans.extractedSkills?.certifications || []),
    ].filter(Boolean))
  );

  return {
    ...baseFromSpans,
    id: `res_remote_minilm_${Date.now()}`,
    rawText: safeText,
    fullName: remoteRes.fullName || baseFromSpans.fullName,
    email: remoteRes.email || baseFromSpans.email,
    phone: remoteRes.phone || baseFromSpans.phone,
    summary: remoteRes.summary || baseFromSpans.summary,
    parserModel: `AuraATS-Resume-Parser-MiniLM-V3-${remoteRes.modelVersion.toUpperCase()} (Remote FastAPI)`,
    extractedSkills: {
      technical: mergedSkills,
      soft: baseFromSpans.extractedSkills?.soft || [],
      tools: baseFromSpans.extractedSkills?.tools || [],
      certifications: mergedCerts,
    },
    workExperience:
      remoteRes.workExperience?.length > 0 ? remoteRes.workExperience : baseFromSpans.workExperience,
    education:
      remoteRes.education?.length > 0 ? remoteRes.education : baseFromSpans.education,
    strengths: [
      `Parsed directly via Remote AuraATS-Resume-Parser-MiniLM-V3 (${remoteRes.modelVersion.toUpperCase()}, ${remoteRes.spans.length} NER spans, ${remoteRes.latencyMs}ms).`,
      ...(baseFromSpans.strengths || []),
    ].slice(0, 5),
  };
}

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
      executionSource: 'native-self-fallback',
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
      executionSource: 'native-self-fallback',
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

  // 3. Tier 1 Check: If local .onnx weights are absent, call Tier 2 Remote FastAPI /v1/parse-resume directly -> Tier 3 Native Self NLP
  if (!hasParserOnnxWeights(precision)) {
    const shouldTryRemote = forceEnable || isRemoteMlAvailableFast();

    if (shouldTryRemote) {
      const remoteRes = await callRemoteParseResume(safeText, {
        modelVersion: precision,
        bypassCooldown: forceEnable,
        logToAudit: forceEnable,
      });

      if (remoteRes.ok) {
        const startPost = Date.now();
        const parsedDirect = buildParsedFromRemoteMiniLM(remoteRes, safeText, fileName);
        const postProcessingMs = Date.now() - startPost;

        return {
          parsed: parsedDirect,
          rawSpans: remoteRes.spans,
          engineUsed: 'minilm-v3',
          requestedEngine: 'minilm-v3',
          isFallback: false,
          executionSource: 'remote-fastapi',
          remoteMetadata: {
            remoteAttempted: true,
            remoteSucceeded: true,
            remoteLatencyMs: remoteRes.latencyMs,
            remoteStatusCode: remoteRes.statusCode || 200,
            remoteModelVersion: remoteRes.modelVersion,
            spansDetected: remoteRes.spans.length,
            skillsExtracted: remoteRes.skills.length,
            notes: 'Executed directly via Remote Kaggle FastAPI /v1/parse-resume.',
          },
          precision,
          latency: {
            tokenizationMs: 0,
            warmInferenceMs: remoteRes.latencyMs,
            postProcessingMs,
            remoteNetworkMs: remoteRes.latencyMs,
            fullDocumentMs: Date.now() - startFull,
          },
          modelVersion: `${MODEL_CONFIG.PARSER_VERSION}-remote-${remoteRes.modelVersion}`,
        };
      }

      const fallbackRes = parseSelfEngine(safeText, fileName);
      return {
        parsed: fallbackRes,
        rawSpans: [],
        engineUsed: 'self',
        requestedEngine: 'minilm-v3',
        isFallback: true,
        executionSource: 'native-self-fallback',
        fallbackReason: `Local ONNX absent & Remote FastAPI unavailable (${remoteRes.error || 'error'}); executed Native NLP fallback.`,
        remoteMetadata: {
          remoteAttempted: true,
          remoteSucceeded: false,
          remoteLatencyMs: remoteRes.latencyMs,
          remoteStatusCode: remoteRes.statusCode ?? undefined,
          remoteModelVersion: precision,
          notes: remoteRes.error,
        },
        precision,
        latency: {
          tokenizationMs: 0,
          warmInferenceMs: 0,
          postProcessingMs: 0,
          remoteNetworkMs: remoteRes.latencyMs,
          fullDocumentMs: Date.now() - startFull,
        },
        modelVersion: MODEL_CONFIG.PARSER_VERSION,
      };
    }

    const fallbackRes = parseSelfEngine(safeText, fileName);
    return {
      parsed: fallbackRes,
      rawSpans: [],
      engineUsed: 'self',
      requestedEngine: 'minilm-v3',
      isFallback: true,
      executionSource: 'native-self-fallback',
      fallbackReason: 'Local MiniLM V3 ONNX weights not bundled on server (Remote FastAPI skipped/cooldown); executed Native NLP fallback.',
      remoteMetadata: {
        remoteAttempted: false,
        remoteSucceeded: false,
      },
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
      executionSource: 'local-onnx',
      remoteMetadata: {
        remoteAttempted: false,
        remoteSucceeded: false,
        spansDetected: dedupedSpans.length,
      },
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
      executionSource: 'native-self-fallback',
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
