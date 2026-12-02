import { ParsedResume } from '../../src/types';

export type ModelPrecision = 'fp32' | 'int8';

export type InferenceExecutionSource =
  | 'local-onnx'
  | 'remote-fastapi'
  | 'native-self-fallback'
  | 'deterministic-hash-fallback';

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
  remoteNetworkMs?: number;
}

export interface RemoteMetadata {
  remoteAttempted: boolean;
  remoteSucceeded: boolean;
  remoteLatencyMs?: number;
  remoteStatusCode?: number;
  remoteModelVersion?: ModelPrecision;
  spansDetected?: number;
  skillsExtracted?: number;
  notes?: string;
}

export interface ResumeParserV3Result {
  parsed: ParsedResume;
  rawSpans: ExtractedBioSpan[];
  engineUsed: 'minilm-v3' | 'self';
  requestedEngine: 'minilm-v3';
  isFallback: boolean;
  fallbackReason?: string;
  executionSource?: InferenceExecutionSource;
  remoteMetadata?: RemoteMetadata;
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
  executionSource?: InferenceExecutionSource;
  generatedAt: string;
}

export type RemoteApiOutcome =
  | 'success'
  | 'auth_error'
  | 'timeout'
  | 'network_error'
  | 'http_error'
  | 'health_ok'
  | 'health_failed'
  | 'cooldown_skipped';

export interface RemoteApiAuditEntry {
  id: string;
  timestamp: string;
  endpoint: '/health' | '/v1/parse-resume' | '/v1/embed' | '/v1/match';
  method: 'GET' | 'POST';
  modelVersion: string;
  statusCode: number | null;
  latencyMs: number;
  outcome: RemoteApiOutcome;
  fallbackTriggered: boolean;
  payloadChars: number;
  detail: string;
}

export interface RemoteEndpointSpec {
  method: 'GET' | 'POST';
  path: string;
  summary: string;
  authRequired: boolean;
  requestSchema: string;
  responseSummary: string;
}

export interface RemoteMlHealthStatus {
  enabled: boolean;
  configured: boolean;
  hasUrl: boolean;
  hasApiKey: boolean;
  maskedApiKey: string;
  baseUrl: string;
  docsUrl: string;
  healthUrl: string;
  preferredVersion: ModelPrecision;
  timeoutMs: number;
  reachable: boolean;
  inferenceAuthorized: boolean | null; // null = untested, true = authorized, false = 401/403
  authErrorDetail: string | null;
  lastHealthCheckAt: string | null;
  lastHealthLatencyMs: number | null;
  serviceHealth: {
    status: string;
    parser_loaded: boolean;
    semantic_loaded: boolean;
    parser_versions: string[];
    semantic_versions: string[];
  } | null;
  circuitBreaker: {
    active: boolean;
    reason: string | null;
    cooldownUntil: string | null;
    remainingSeconds: number;
  };
  metrics: {
    totalCalls: number;
    successfulInferenceCalls: number;
    authErrors: number;
    fallbackTriggers: number;
    avgLatencyMs: number;
    parseCalls: number;
    embedCalls: number;
    matchCalls: number;
    healthCalls: number;
  };
  endpointsSpec: RemoteEndpointSpec[];
  recentAudit: RemoteApiAuditEntry[];
}

export interface ModelHealthReport {
  parserV3: {
    status: 'ready' | 'standby' | 'remote_ready' | 'fallback_only' | 'disabled' | 'error';
    repoId: string;
    repoUrl: string;
    precision: ModelPrecision;
    featureFlagEnabled: boolean;
    onnxWeightsPresent: boolean;
    tokenizerPresent: boolean;
    remoteBridgeReady?: boolean;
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
    status: 'ready' | 'standby' | 'remote_ready' | 'fallback_only' | 'disabled' | 'error';
    repoId: string;
    repoUrl: string;
    precision: ModelPrecision;
    featureFlagEnabled: boolean;
    onnxWeightsPresent: boolean;
    tokenizerPresent: boolean;
    remoteBridgeReady?: boolean;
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
  remoteInference?: RemoteMlHealthStatus;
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
