import { ParsedResume } from '../../src/types';

export type ModelPrecision = 'fp32' | 'int8';

export interface ExtractedBioSpan {
  entityType: string; // 'NAME' | 'EMAIL' | 'PHONE' | 'LOCATION' | 'COMPANY' | 'TITLE' | 'DATE' | 'DEGREE' | 'INSTITUTION' | 'FIELD' | 'SKILL' | 'CERT' | 'LANGUAGE'
  text: string;
  startOffset: number;
  endOffset: number;
  confidenceScore: number; // raw logit softmax probability
}

export interface LatencyBreakdown {
  coldStartMs?: number;
  tokenizationMs: number;
  warmInferenceMs: number;
  postProcessingMs: number;
  fullDocumentMs: number;
}

export interface ResumeParserV3Result {
  parsed: ParsedResume;
  rawSpans: ExtractedBioSpan[];
  engineUsed: 'minilm-v3' | 'self';
  requestedEngine: 'minilm-v3';
  isFallback: boolean;
  fallbackReason?: string;
  precision: ModelPrecision;
  latency: LatencyBreakdown;
  modelVersion: string;
}

export interface SemanticEmbedderV1Result {
  embedding: number[];
  dimensions: number;
  isNeural: boolean;
  model: string;
  version: string;
  precision: ModelPrecision;
  latencyMs: number;
  isFallback: boolean;
  fallbackReason?: string;
  generatedAt: string;
}

export interface ModelHealthReport {
  parserV3: {
    status: 'ready' | 'standby' | 'fallback_only' | 'disabled' | 'error';
    repoId: string;
    repoUrl: string;
    precision: ModelPrecision;
    featureFlagEnabled: boolean;
    onnxWeightsPresent: boolean;
    tokenizerPresent: boolean;
    modelFile: string;
    modelBytes: number;
    expectedBytes: number;
    sha256: string;
    inputNames: string[];
    outputNames: string[];
    labelsCount: number;
    lastLatency?: LatencyBreakdown;
    error?: string | null;
  };
  semanticV1: {
    status: 'ready' | 'standby' | 'fallback_only' | 'disabled' | 'error';
    repoId: string;
    repoUrl: string;
    precision: ModelPrecision;
    featureFlagEnabled: boolean;
    onnxWeightsPresent: boolean;
    tokenizerPresent: boolean;
    modelFile: string;
    modelBytes: number;
    expectedBytes: number;
    sha256: string;
    inputNames: string[];
    outputNames: string[];
    outputDimensions: number;
    lastLatencyMs?: number;
    error?: string | null;
  };
}

export interface ShadowEvaluationResult {
  jobId: string;
  candidateId: string;
  productionScore: number;
  productionVectorModel: string;
  shadowCosineScore: number;
  shadowVectorModel: string;
  scoreDelta: number;
  atsThresholdSatisfied: boolean; // >= 80%
  shadowAtsThresholdSatisfied: boolean;
  evaluatedAt: string;
}
