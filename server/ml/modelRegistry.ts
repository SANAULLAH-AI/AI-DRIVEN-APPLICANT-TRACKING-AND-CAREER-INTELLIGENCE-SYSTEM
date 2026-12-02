import path from 'path';
import fs from 'fs';
import { MODEL_CONFIG } from './modelConfig';
import { ModelHealthReport, ModelPrecision } from './types';
import { getRemoteMlDiagnostics } from './remoteAuraClient';

interface LoadedParserState {
  model: any;
  tokenizer: any;
  labels: Record<string, string>;
  inputNames: string[];
  outputNames: string[];
  precision: ModelPrecision;
  coldStartMs: number;
}

interface LoadedEmbedderState {
  model: any;
  tokenizer: any;
  inputNames: string[];
  outputNames: string[];
  precision: ModelPrecision;
  coldStartMs: number;
}

let parserState: LoadedParserState | null = null;
let embedderState: LoadedEmbedderState | null = null;
let parserInitPromise: Promise<LoadedParserState> | null = null;
let embedderInitPromise: Promise<LoadedEmbedderState> | null = null;

let parserLastError: string | null = null;
let embedderLastError: string | null = null;

export function hasParserOnnxWeights(precisionOverride?: ModelPrecision): boolean {
  const precision = precisionOverride || MODEL_CONFIG.PARSER_PRECISION;
  const fileKey = precision === 'int8' ? 'onnx/model_quantized.onnx' : 'onnx/model.onnx';
  return (
    fs.existsSync(path.join(MODEL_CONFIG.PARSER_DIR, fileKey)) &&
    fs.existsSync(path.join(MODEL_CONFIG.PARSER_DIR, 'tokenizer.json'))
  );
}

export function hasEmbedderOnnxWeights(precisionOverride?: ModelPrecision): boolean {
  const precision = precisionOverride || MODEL_CONFIG.EMBEDDER_PRECISION;
  const fileKey = precision === 'int8' ? 'onnx/model_quantized.onnx' : 'onnx/model.onnx';
  return (
    fs.existsSync(path.join(MODEL_CONFIG.EMBEDDER_DIR, fileKey)) &&
    fs.existsSync(path.join(MODEL_CONFIG.EMBEDDER_DIR, 'tokenizer.json'))
  );
}

export async function getParserSession(precisionOverride?: ModelPrecision): Promise<LoadedParserState> {
  const precision = precisionOverride || MODEL_CONFIG.PARSER_PRECISION;
  if (parserState && parserState.precision === precision) {
    return parserState;
  }
  if (!hasParserOnnxWeights(precision)) {
    const fileKey = precision === 'int8' ? 'onnx/model_quantized.onnx' : 'onnx/model.onnx';
    throw new Error(`ONNX weights not present locally at models/resume-parser-v3/${fileKey}`);
  }
  if (parserInitPromise) {
    return parserInitPromise;
  }

  parserInitPromise = (async () => {
    const t0 = Date.now();
    try {
      const { AutoTokenizer, AutoModelForTokenClassification, env } = await import('@xenova/transformers');
      
      // Enforce strict local-only loading
      env.allowRemoteModels = false;
      env.allowLocalModels = true;
      env.localModelPath = MODEL_CONFIG.BASE_MODELS_DIR;

      const labelsPath = path.join(MODEL_CONFIG.PARSER_DIR, 'labels.json');
      const labels = JSON.parse(fs.readFileSync(labelsPath, 'utf-8'));

      const tokenizer = await AutoTokenizer.from_pretrained('resume-parser-v3');
      const isQuantized = precision === 'int8';
      const model = await AutoModelForTokenClassification.from_pretrained('resume-parser-v3', {
        quantized: isQuantized
      });

      const inputNames = model.session?.inputNames || ['input_ids', 'attention_mask'];
      const outputNames = model.session?.outputNames || ['logits'];
      const coldStartMs = Date.now() - t0;

      parserState = {
        model,
        tokenizer,
        labels,
        inputNames,
        outputNames,
        precision,
        coldStartMs
      };
      parserLastError = null;
      console.log(`[MiniLM-V3 Registry] Parser (${precision.toUpperCase()}) initialized in ${coldStartMs}ms. Inputs: [${inputNames.join(', ')}]`);
      return parserState;
    } catch (err: any) {
      parserLastError = err?.message || String(err);
      console.warn('[MiniLM-V3 Registry] Parser unavailable, using Native fallback:', parserLastError);
      parserInitPromise = null;
      throw err;
    }
  })();

  return parserInitPromise;
}

export async function getEmbedderSession(precisionOverride?: ModelPrecision): Promise<LoadedEmbedderState> {
  const precision = precisionOverride || MODEL_CONFIG.EMBEDDER_PRECISION;
  if (embedderState && embedderState.precision === precision) {
    return embedderState;
  }
  if (!hasEmbedderOnnxWeights(precision)) {
    const fileKey = precision === 'int8' ? 'onnx/model_quantized.onnx' : 'onnx/model.onnx';
    throw new Error(`ONNX weights not present locally at models/semantic-minilm-v1/${fileKey}`);
  }
  if (embedderInitPromise) {
    return embedderInitPromise;
  }

  embedderInitPromise = (async () => {
    const t0 = Date.now();
    try {
      const { AutoTokenizer, AutoModel, env } = await import('@xenova/transformers');
      
      env.allowRemoteModels = false;
      env.allowLocalModels = true;
      env.localModelPath = MODEL_CONFIG.BASE_MODELS_DIR;

      const tokenizer = await AutoTokenizer.from_pretrained('semantic-minilm-v1');
      const isQuantized = precision === 'int8';
      const model = await AutoModel.from_pretrained('semantic-minilm-v1', {
        quantized: isQuantized
      });

      const inputNames = model.session?.inputNames || ['input_ids', 'attention_mask', 'token_type_ids'];
      const outputNames = model.session?.outputNames || ['sentence_embedding'];
      const coldStartMs = Date.now() - t0;

      embedderState = {
        model,
        tokenizer,
        inputNames,
        outputNames,
        precision,
        coldStartMs
      };
      embedderLastError = null;
      console.log(`[Semantic-MiniLM-V1 Registry] Embedder (${precision.toUpperCase()}) initialized in ${coldStartMs}ms. Inputs: [${inputNames.join(', ')}]`);
      return embedderState;
    } catch (err: any) {
      embedderLastError = err?.message || String(err);
      console.warn('[Semantic-MiniLM-V1 Registry] Embedder unavailable, using harmonic fallback:', embedderLastError);
      embedderInitPromise = null;
      throw err;
    }
  })();

  return embedderInitPromise;
}

export function filterInputsForSession(inputs: Record<string, any>, requiredNames: string[]): Record<string, any> {
  const filtered: Record<string, any> = {};
  for (const name of requiredNames) {
    if (inputs[name] !== undefined) {
      filtered[name] = inputs[name];
    }
  }
  return filtered;
}

export function getModelHealthReport(): ModelHealthReport {
  let parserReleaseManifest: any = {};
  try {
    const parserManifestPath = path.join(MODEL_CONFIG.PARSER_DIR, 'release_manifest.json');
    if (fs.existsSync(parserManifestPath)) {
      parserReleaseManifest = JSON.parse(fs.readFileSync(parserManifestPath, 'utf-8'));
    }
  } catch {}

  let downloadManifest: any = {};
  try {
    const manifestPath = path.join(MODEL_CONFIG.BASE_MODELS_DIR, 'manifests', 'download_manifest.json');
    if (fs.existsSync(manifestPath)) {
      downloadManifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));
    }
  } catch {}

  const parserManifestFiles = parserReleaseManifest.files || downloadManifest.models?.['resume-parser-v3']?.files || {};
  const embedderManifestFiles = downloadManifest.models?.['semantic-minilm-v1']?.files || {};

  const parserPrecision = parserState?.precision || MODEL_CONFIG.PARSER_PRECISION;
  const embedderPrecision = embedderState?.precision || MODEL_CONFIG.EMBEDDER_PRECISION;

  const parserFileKey = parserPrecision === 'int8' ? 'onnx/model_quantized.onnx' : 'onnx/model.onnx';
  const embedderFileKey = embedderPrecision === 'int8' ? 'onnx/model_quantized.onnx' : 'onnx/model.onnx';

  const parserOnnxFullPath = path.join(MODEL_CONFIG.PARSER_DIR, parserFileKey);
  const embedderOnnxFullPath = path.join(MODEL_CONFIG.EMBEDDER_DIR, embedderFileKey);

  const parserOnnxPresent = fs.existsSync(parserOnnxFullPath);
  const embedderOnnxPresent = fs.existsSync(embedderOnnxFullPath);

  const parserTokenizerPresent = fs.existsSync(path.join(MODEL_CONFIG.PARSER_DIR, 'tokenizer.json'));
  const embedderTokenizerPresent = fs.existsSync(path.join(MODEL_CONFIG.EMBEDDER_DIR, 'tokenizer.json'));

  let parserActualBytes = 0;
  try {
    if (parserOnnxPresent) parserActualBytes = fs.statSync(parserOnnxFullPath).size;
  } catch {}

  let embedderActualBytes = 0;
  try {
    if (embedderOnnxPresent) embedderActualBytes = fs.statSync(embedderOnnxFullPath).size;
  } catch {}

  const parserExpectedBytes =
    parserManifestFiles[parserFileKey]?.bytes ||
    (parserPrecision === 'int8' ? 33843930 : 133132845);

  const embedderExpectedBytes =
    embedderManifestFiles[embedderFileKey]?.bytes ||
    (embedderPrecision === 'int8' ? 58730000 : 90377000);

  const remoteDiag = getRemoteMlDiagnostics();
  const remoteParserReady = Boolean(
    remoteDiag.enabled &&
    remoteDiag.configured &&
    !remoteDiag.circuitBreaker.active &&
    remoteDiag.inferenceAuthorized !== false &&
    (remoteDiag.serviceHealth?.parser_loaded ?? remoteDiag.reachable)
  );
  const remoteSemanticReady = Boolean(
    remoteDiag.enabled &&
    remoteDiag.configured &&
    !remoteDiag.circuitBreaker.active &&
    remoteDiag.inferenceAuthorized !== false &&
    (remoteDiag.serviceHealth?.semantic_loaded ?? remoteDiag.reachable)
  );

  const parserStatus = parserState
    ? 'ready'
    : !MODEL_CONFIG.ENABLE_MINILM_V3
    ? 'disabled'
    : parserOnnxPresent
    ? 'standby'
    : remoteParserReady
    ? 'remote_ready'
    : 'fallback_only';

  const embedderStatus = embedderState
    ? 'ready'
    : !MODEL_CONFIG.ENABLE_SEMANTIC_MINILM_V1
    ? 'disabled'
    : embedderOnnxPresent
    ? 'standby'
    : remoteSemanticReady
    ? 'remote_ready'
    : 'fallback_only';

  return {
    parserV3: {
      status: parserStatus,
      repoId: 'sanaullah7964/AuraATS-Resume-Parser-MiniLM-V3',
      repoUrl: 'https://huggingface.co/sanaullah7964/AuraATS-Resume-Parser-MiniLM-V3',
      precision: parserPrecision,
      featureFlagEnabled: MODEL_CONFIG.ENABLE_MINILM_V3,
      onnxWeightsPresent: parserOnnxPresent,
      tokenizerPresent: parserTokenizerPresent,
      remoteBridgeReady: remoteParserReady,
      modelFile: parserFileKey,
      modelBytes: parserActualBytes,
      expectedBytes: parserExpectedBytes,
      sha256: parserManifestFiles[parserFileKey]?.sha256 || 'Not recorded locally',
      inputNames: parserState?.inputNames || ['input_ids', 'attention_mask'],
      outputNames: parserState?.outputNames || ['logits'],
      labelsCount: parserState?.labels ? Object.keys(parserState.labels).length : 27,
      error: parserLastError || (!parserOnnxPresent
        ? (remoteParserReady
            ? 'Local ONNX not bundled; Remote Kaggle FastAPI Parser Bridge ready.'
            : remoteDiag.authErrorDetail || `ONNX binary not downloaded at models/resume-parser-v3/${parserFileKey} (Native Self Engine fallback active).`)
        : null)
    },
    semanticV1: {
      status: embedderStatus,
      repoId: 'sanaullah7964/AuraATS-Semantic-MiniLM-V1',
      repoUrl: 'https://huggingface.co/sanaullah7964/AuraATS-Semantic-MiniLM-V1',
      precision: embedderPrecision,
      featureFlagEnabled: MODEL_CONFIG.ENABLE_SEMANTIC_MINILM_V1,
      onnxWeightsPresent: embedderOnnxPresent,
      tokenizerPresent: embedderTokenizerPresent,
      remoteBridgeReady: remoteSemanticReady,
      modelFile: embedderFileKey,
      modelBytes: embedderActualBytes,
      expectedBytes: embedderExpectedBytes,
      sha256: embedderManifestFiles[embedderFileKey]?.sha256 || 'See Hugging Face repo (SHA not bundled locally)',
      inputNames: embedderState?.inputNames || ['input_ids', 'attention_mask', 'token_type_ids'],
      outputNames: embedderState?.outputNames || ['sentence_embedding'],
      outputDimensions: 384,
      error: embedderLastError || (!embedderOnnxPresent
        ? (remoteSemanticReady
            ? 'Local ONNX not bundled; Remote Kaggle FastAPI Embedder Bridge ready.'
            : remoteDiag.authErrorDetail || `ONNX binary not downloaded at models/semantic-minilm-v1/${embedderFileKey} (Deterministic harmonic vector fallback active).`)
        : null)
    },
    remoteInference: remoteDiag,
  };
}
