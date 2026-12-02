import { getRemoteMlEnvConfig } from './modelConfig';
import {
  ExtractedBioSpan,
  ModelPrecision,
  RemoteApiAuditEntry,
  RemoteApiOutcome,
  RemoteEndpointSpec,
  RemoteMlHealthStatus,
} from './types';
import { AuditLogModel, isMongoConnected } from '../db';

export const REMOTE_ENDPOINTS_SPEC: RemoteEndpointSpec[] = [
  {
    method: 'GET',
    path: '/health',
    summary: 'Inspect Kaggle FastAPI runtime readiness, loaded Parser V3 & Semantic V1 models, and fp32/int8 availability.',
    authRequired: false,
    requestSchema: 'None',
    responseSummary: '{ status, parser_loaded, semantic_loaded, parser_versions, semantic_versions }',
  },
  {
    method: 'POST',
    path: '/v1/parse-resume',
    summary: 'Run AuraATS-Resume-Parser-MiniLM-V3 NER/entity extraction directly (1..100,000 chars).',
    authRequired: true,
    requestSchema: '{ text: string, model_version: "fp32" | "int8" }',
    responseSummary: 'BIO entities / structured skills, contact, experience & education fields',
  },
  {
    method: 'POST',
    path: '/v1/embed',
    summary: 'Generate 384-d L2-normalized semantic embeddings using AuraATS-Semantic-MiniLM-V1.',
    authRequired: true,
    requestSchema: '{ text: string, model_version: "fp32" | "int8" }',
    responseSummary: '384-dimensional float vector (fp32 / int8)',
  },
  {
    method: 'POST',
    path: '/v1/match',
    summary: 'Compute direct Resume-to-JD semantic fit alignment using AuraATS-Semantic-MiniLM-V1.',
    authRequired: true,
    requestSchema: '{ resume_text: string, job_description: string, model_version: "fp32" | "int8" }',
    responseSummary: 'Semantic similarity / fit score & diagnostic label',
  },
];

export interface RemoteParseResponse {
  ok: boolean;
  statusCode: number | null;
  latencyMs: number;
  modelVersion: ModelPrecision;
  spans: ExtractedBioSpan[];
  skills: string[];
  certifications: string[];
  fullName?: string;
  email?: string;
  phone?: string;
  summary?: string;
  workExperience: any[];
  education: any[];
  rawPayloadSummary?: string;
  error?: string;
}

export interface RemoteEmbedResponse {
  ok: boolean;
  statusCode: number | null;
  latencyMs: number;
  modelVersion: ModelPrecision;
  embedding: number[];
  error?: string;
}

export interface RemoteMatchResponse {
  ok: boolean;
  statusCode: number | null;
  latencyMs: number;
  modelVersion: ModelPrecision;
  similarityScore: number; // 0..1
  matchPercentage: number; // 0..100
  fitLabel?: string;
  rawData?: any;
  error?: string;
}

const MAX_AUDIT_ENTRIES = 60;
const recentAuditBuffer: RemoteApiAuditEntry[] = [];

let lastConfigFingerprint = '';
let cooldownUntilMs = 0;
let cooldownReason: string | null = null;

let reachable: boolean = false;
let inferenceAuthorized: boolean | null = null;
let authErrorDetail: string | null = null;
let lastHealthCheckAt: string | null = null;
let lastHealthLatencyMs: number | null = null;
let lastServiceHealth: RemoteMlHealthStatus['serviceHealth'] = null;

let totalCalls = 0;
let successfulInferenceCalls = 0;
let authErrors = 0;
let fallbackTriggers = 0;
let latencySumMs = 0;
let parseCalls = 0;
let embedCalls = 0;
let matchCalls = 0;
let healthCalls = 0;

let lastDbAuditActionAt = 0;

function syncFingerprintWithEnv() {
  const cfg = getRemoteMlEnvConfig();
  const fp = `${cfg.baseUrl}|${cfg.maskedApiKey}|${cfg.enabled}`;
  if (fp !== lastConfigFingerprint) {
    lastConfigFingerprint = fp;
    // Reset cooldown & auth flags automatically whenever user updates .env
    cooldownUntilMs = 0;
    cooldownReason = null;
    inferenceAuthorized = null;
    authErrorDetail = null;
  }
  return cfg;
}

function isInCooldown(): boolean {
  syncFingerprintWithEnv();
  if (cooldownUntilMs > Date.now()) {
    return true;
  }
  if (cooldownUntilMs !== 0 && Date.now() >= cooldownUntilMs) {
    cooldownUntilMs = 0;
    cooldownReason = null;
  }
  return false;
}

function setCooldown(durationMs: number, reason: string) {
  cooldownUntilMs = Date.now() + durationMs;
  cooldownReason = reason;
}

async function persistAuditEventToMongo(params: {
  action: string;
  details: string;
  status: 'Success' | 'Warning' | 'Error';
  force?: boolean;
}) {
  try {
    if (!isMongoConnected()) return;
    const now = Date.now();
    // Throttle routine logs (allow immediate write for force=true or once every 30s)
    if (!params.force && now - lastDbAuditActionAt < 30_000) {
      return;
    }
    lastDbAuditActionAt = now;

    await (AuditLogModel as any).create({
      id: `log_rml_${now}_${Math.floor(Math.random() * 1000)}`,
      action: params.action,
      category: 'Remote ML API',
      userEmail: 'ml-bridge@auraats.com',
      details: params.details,
      status: params.status,
    }).catch(() => {});
  } catch {
    // non-fatal
  }
}

function recordAudit(entry: Omit<RemoteApiAuditEntry, 'id' | 'timestamp'>) {
  const item: RemoteApiAuditEntry = {
    id: `rml_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
    timestamp: new Date().toISOString(),
    ...entry,
  };
  recentAuditBuffer.unshift(item);
  if (recentAuditBuffer.length > MAX_AUDIT_ENTRIES) {
    recentAuditBuffer.length = MAX_AUDIT_ENTRIES;
  }

  totalCalls++;
  latencySumMs += Math.max(0, entry.latencyMs || 0);
  if (entry.endpoint === '/health') healthCalls++;
  else if (entry.endpoint === '/v1/parse-resume') parseCalls++;
  else if (entry.endpoint === '/v1/embed') embedCalls++;
  else if (entry.endpoint === '/v1/match') matchCalls++;

  if (entry.outcome === 'success') {
    successfulInferenceCalls++;
  } else if (entry.outcome === 'auth_error') {
    authErrors++;
    fallbackTriggers++;
  } else if (entry.fallbackTriggered) {
    fallbackTriggers++;
  }
}

async function fetchWithTimeout(url: string, init: RequestInit, timeoutMs: number): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

function extractSafeErrorDetail(statusCode: number, bodyText: string): string {
  try {
    const json = JSON.parse(bodyText);
    if (typeof json?.detail === 'string') return json.detail.slice(0, 180);
    if (typeof json?.error === 'string') return json.error.slice(0, 180);
    if (typeof json?.message === 'string') return json.message.slice(0, 180);
  } catch {
    // plain text fallback
  }
  const clean = (bodyText || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  return clean ? clean.slice(0, 180) : `HTTP ${statusCode}`;
}

/**
 * Checks GET /health on the configured Kaggle FastAPI tunnel.
 */
export async function checkRemoteMlHealth(options?: { logToAudit?: boolean }): Promise<RemoteMlHealthStatus> {
  const cfg = syncFingerprintWithEnv();
  if (!cfg.enabled || !cfg.hasUrl) {
    return getRemoteMlDiagnostics();
  }

  const healthUrl = `${cfg.baseUrl}/health`;
  const t0 = Date.now();
  try {
    const res = await fetchWithTimeout(healthUrl, { method: 'GET' }, Math.min(cfg.timeoutMs, 6000));
    const latencyMs = Date.now() - t0;
    const text = await res.text().catch(() => '');
    lastHealthCheckAt = new Date().toISOString();
    lastHealthLatencyMs = latencyMs;

    if (!res.ok) {
      reachable = false;
      lastServiceHealth = null;
      const detail = extractSafeErrorDetail(res.status, text);
      recordAudit({
        endpoint: '/health',
        method: 'GET',
        modelVersion: '-',
        statusCode: res.status,
        latencyMs,
        outcome: 'health_failed',
        fallbackTriggered: false,
        payloadChars: 0,
        detail,
      });
      if (options?.logToAudit) {
        await persistAuditEventToMongo({
          action: 'Remote ML Health Check Failed',
          details: `GET /health returned ${res.status}: ${detail}`,
          status: 'Warning',
          force: true,
        });
      }
      return getRemoteMlDiagnostics();
    }

    const data = JSON.parse(text || '{}');
    reachable = data?.status === 'ok' || res.status === 200;
    lastServiceHealth = {
      status: String(data?.status || 'ok'),
      parser_loaded: Boolean(data?.parser_loaded),
      semantic_loaded: Boolean(data?.semantic_loaded),
      parser_versions: Array.isArray(data?.parser_versions) ? data.parser_versions : ['fp32', 'int8'],
      semantic_versions: Array.isArray(data?.semantic_versions) ? data.semantic_versions : ['fp32', 'int8'],
    };

    recordAudit({
      endpoint: '/health',
      method: 'GET',
      modelVersion: cfg.modelVersion,
      statusCode: res.status,
      latencyMs,
      outcome: 'health_ok',
      fallbackTriggered: false,
      payloadChars: 0,
      detail: `parser_loaded=${lastServiceHealth.parser_loaded}, semantic_loaded=${lastServiceHealth.semantic_loaded}`,
    });

    if (options?.logToAudit) {
      await persistAuditEventToMongo({
        action: 'Remote FastAPI Health Verified',
        details: `GET /health (${latencyMs}ms): parser=${lastServiceHealth.parser_loaded}, semantic=${lastServiceHealth.semantic_loaded}`,
        status: 'Success',
        force: true,
      });
    }
  } catch (err: any) {
    const latencyMs = Date.now() - t0;
    reachable = false;
    lastHealthCheckAt = new Date().toISOString();
    lastHealthLatencyMs = latencyMs;
    lastServiceHealth = null;
    const isTimeout = err?.name === 'AbortError';
    const detail = isTimeout ? `Request timed out (${cfg.timeoutMs}ms)` : String(err?.message || 'Tunnel unreachable').slice(0, 160);
    recordAudit({
      endpoint: '/health',
      method: 'GET',
      modelVersion: '-',
      statusCode: null,
      latencyMs,
      outcome: isTimeout ? 'timeout' : 'health_failed',
      fallbackTriggered: false,
      payloadChars: 0,
      detail,
    });
  }

  return getRemoteMlDiagnostics();
}

function normalizeRemoteSpans(data: any): ExtractedBioSpan[] {
  const candidates =
    (Array.isArray(data?.entities) && data.entities) ||
    (Array.isArray(data?.spans) && data.spans) ||
    (Array.isArray(data?.predictions) && data.predictions) ||
    (Array.isArray(data?.result?.entities) && data.result.entities) ||
    [];

  const spans: ExtractedBioSpan[] = [];
  for (const item of candidates) {
    if (!item || typeof item !== 'object') continue;
    const text = String(item.text || item.word || item.value || item.entity || '').trim();
    if (!text) continue;
    const rawType = String(item.entityType || item.label || item.entity_group || item.type || 'SKILL')
      .replace(/^[BI]-/i, '')
      .toUpperCase();
    spans.push({
      entityType: rawType,
      text,
      startOffset: Number(item.startOffset ?? item.start ?? 0) || 0,
      endOffset: Number(item.endOffset ?? item.end ?? text.length) || text.length,
      confidenceScore: Math.max(0, Math.min(1, Number(item.confidenceScore ?? item.score ?? item.confidence ?? 0.9) || 0.9)),
    });
  }
  return spans;
}

/**
 * Calls POST /v1/parse-resume on the Kaggle FastAPI service with circuit-breaker fallback protection.
 */
export async function callRemoteParseResume(
  text: string,
  options?: { modelVersion?: ModelPrecision; bypassCooldown?: boolean; logToAudit?: boolean }
): Promise<RemoteParseResponse> {
  const cfg = syncFingerprintWithEnv();
  const modelVersion = options?.modelVersion || cfg.modelVersion;
  const payloadText = (text || '').trim().slice(0, 100_000);

  if (!cfg.enabled || !cfg.hasUrl || !cfg.hasApiKey) {
    return {
      ok: false,
      statusCode: null,
      latencyMs: 0,
      modelVersion,
      spans: [],
      skills: [],
      certifications: [],
      workExperience: [],
      education: [],
      error: !cfg.hasUrl ? 'AURAATS_REMOTE_ML_URL not configured in .env' : !cfg.hasApiKey ? 'AURAATS_REMOTE_ML_API_KEY missing in .env' : 'Remote ML disabled',
    };
  }

  if (!options?.bypassCooldown && isInCooldown()) {
    return {
      ok: false,
      statusCode: null,
      latencyMs: 0,
      modelVersion,
      spans: [],
      skills: [],
      certifications: [],
      workExperience: [],
      education: [],
      error: cooldownReason || 'Remote FastAPI cooldown active; using local fallback.',
    };
  }

  const endpointUrl = `${cfg.baseUrl}/v1/parse-resume`;
  const t0 = Date.now();

  try {
    const res = await fetchWithTimeout(
      endpointUrl,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${cfg.apiKey}`,
        },
        body: JSON.stringify({
          text: payloadText,
          model_version: modelVersion,
        }),
      },
      cfg.timeoutMs
    );

    const latencyMs = Date.now() - t0;
    const rawBody = await res.text().catch(() => '');

    if (res.status === 401 || res.status === 403) {
      const detail = extractSafeErrorDetail(res.status, rawBody);
      inferenceAuthorized = false;
      authErrorDetail = `HTTP ${res.status}: ${detail} — Update AURAATS_REMOTE_ML_API_KEY in .env`;
      reachable = true;
      setCooldown(180_000, authErrorDetail);
      recordAudit({
        endpoint: '/v1/parse-resume',
        method: 'POST',
        modelVersion,
        statusCode: res.status,
        latencyMs,
        outcome: 'auth_error',
        fallbackTriggered: true,
        payloadChars: payloadText.length,
        detail: authErrorDetail,
      });
      await persistAuditEventToMongo({
        action: 'Remote FastAPI Auth Fallback (/v1/parse-resume)',
        details: `HTTP ${res.status} (${detail}). Falling back cleanly to Native NLP / LLM pipeline.`,
        status: 'Warning',
        force: options?.logToAudit,
      });
      return {
        ok: false,
        statusCode: res.status,
        latencyMs,
        modelVersion,
        spans: [],
        skills: [],
        certifications: [],
        workExperience: [],
        education: [],
        error: authErrorDetail,
      };
    }

    if (!res.ok) {
      const detail = extractSafeErrorDetail(res.status, rawBody);
      if (res.status >= 500) setCooldown(45_000, `Remote 5xx: ${detail}`);
      recordAudit({
        endpoint: '/v1/parse-resume',
        method: 'POST',
        modelVersion,
        statusCode: res.status,
        latencyMs,
        outcome: 'http_error',
        fallbackTriggered: true,
        payloadChars: payloadText.length,
        detail,
      });
      return {
        ok: false,
        statusCode: res.status,
        latencyMs,
        modelVersion,
        spans: [],
        skills: [],
        certifications: [],
        workExperience: [],
        education: [],
        error: detail,
      };
    }

    const data = JSON.parse(rawBody || '{}');
    reachable = true;
    inferenceAuthorized = true;
    authErrorDetail = null;
    cooldownUntilMs = 0;
    cooldownReason = null;

    const spans = normalizeRemoteSpans(data);
    const parsedObj = data?.parsed || data?.data || data;

    const spanSkills = spans
      .filter((s) => s.entityType.includes('SKILL'))
      .map((s) => s.text);
    const directSkills: string[] = Array.isArray(parsedObj?.skills)
      ? parsedObj.skills
      : Array.isArray(parsedObj?.extractedSkills?.technical)
      ? parsedObj.extractedSkills.technical
      : [];
    const skills = Array.from(new Set([...directSkills, ...spanSkills].map((s) => String(s || '').trim()).filter(Boolean)));

    const spanCerts = spans.filter((s) => s.entityType.includes('CERT')).map((s) => s.text);
    const directCerts: string[] = Array.isArray(parsedObj?.certifications) ? parsedObj.certifications : [];
    const certifications = Array.from(new Set([...directCerts, ...spanCerts].map((s) => String(s || '').trim()).filter(Boolean)));

    const nameSpan = spans.find((s) => s.entityType === 'NAME')?.text;
    const emailSpan = spans.find((s) => s.entityType === 'EMAIL')?.text;
    const phoneSpan = spans.find((s) => s.entityType === 'PHONE')?.text;

    recordAudit({
      endpoint: '/v1/parse-resume',
      method: 'POST',
      modelVersion,
      statusCode: res.status,
      latencyMs,
      outcome: 'success',
      fallbackTriggered: false,
      payloadChars: payloadText.length,
      detail: `Extracted ${spans.length} spans, ${skills.length} skills via Remote MiniLM-V3 (${modelVersion})`,
    });

    await persistAuditEventToMongo({
      action: 'Remote FastAPI Resume Parse',
      details: `POST /v1/parse-resume (${modelVersion}, ${latencyMs}ms): ${spans.length} entities, ${skills.length} skills`,
      status: 'Success',
      force: options?.logToAudit,
    });

    return {
      ok: true,
      statusCode: res.status,
      latencyMs,
      modelVersion,
      spans,
      skills,
      certifications,
      fullName: parsedObj?.fullName || parsedObj?.full_name || parsedObj?.name || nameSpan,
      email: parsedObj?.email || emailSpan,
      phone: parsedObj?.phone || phoneSpan,
      summary: parsedObj?.summary,
      workExperience: Array.isArray(parsedObj?.workExperience || parsedObj?.work_experience || parsedObj?.experience)
        ? (parsedObj.workExperience || parsedObj.work_experience || parsedObj.experience)
        : [],
      education: Array.isArray(parsedObj?.education) ? parsedObj.education : [],
      rawPayloadSummary: `spans=${spans.length}, skills=${skills.length}`,
    };
  } catch (err: any) {
    const latencyMs = Date.now() - t0;
    const isTimeout = err?.name === 'AbortError';
    const detail = isTimeout ? `Timed out after ${cfg.timeoutMs}ms` : String(err?.message || 'Network failure').slice(0, 160);
    setCooldown(45_000, detail);
    recordAudit({
      endpoint: '/v1/parse-resume',
      method: 'POST',
      modelVersion,
      statusCode: null,
      latencyMs,
      outcome: isTimeout ? 'timeout' : 'network_error',
      fallbackTriggered: true,
      payloadChars: payloadText.length,
      detail,
    });
    return {
      ok: false,
      statusCode: null,
      latencyMs,
      modelVersion,
      spans: [],
      skills: [],
      certifications: [],
      workExperience: [],
      education: [],
      error: detail,
    };
  }
}

/**
 * Calls POST /v1/embed on the Kaggle FastAPI service and returns a validated L2-normalized 384-d vector.
 */
export async function callRemoteEmbed(
  text: string,
  options?: { modelVersion?: ModelPrecision; bypassCooldown?: boolean; logToAudit?: boolean }
): Promise<RemoteEmbedResponse> {
  const cfg = syncFingerprintWithEnv();
  const modelVersion = options?.modelVersion || cfg.modelVersion;
  const payloadText = (text || '').trim().slice(0, 100_000);

  if (!cfg.enabled || !cfg.hasUrl || !cfg.hasApiKey) {
    return {
      ok: false,
      statusCode: null,
      latencyMs: 0,
      modelVersion,
      embedding: [],
      error: !cfg.hasUrl ? 'AURAATS_REMOTE_ML_URL not configured in .env' : !cfg.hasApiKey ? 'AURAATS_REMOTE_ML_API_KEY missing in .env' : 'Remote ML disabled',
    };
  }

  if (!options?.bypassCooldown && isInCooldown()) {
    return {
      ok: false,
      statusCode: null,
      latencyMs: 0,
      modelVersion,
      embedding: [],
      error: cooldownReason || 'Remote FastAPI cooldown active; using harmonic fallback.',
    };
  }

  const endpointUrl = `${cfg.baseUrl}/v1/embed`;
  const t0 = Date.now();

  try {
    const res = await fetchWithTimeout(
      endpointUrl,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${cfg.apiKey}`,
        },
        body: JSON.stringify({
          text: payloadText,
          model_version: modelVersion,
        }),
      },
      cfg.timeoutMs
    );

    const latencyMs = Date.now() - t0;
    const rawBody = await res.text().catch(() => '');

    if (res.status === 401 || res.status === 403) {
      const detail = extractSafeErrorDetail(res.status, rawBody);
      inferenceAuthorized = false;
      authErrorDetail = `HTTP ${res.status}: ${detail} — Update AURAATS_REMOTE_ML_API_KEY in .env`;
      reachable = true;
      setCooldown(180_000, authErrorDetail);
      recordAudit({
        endpoint: '/v1/embed',
        method: 'POST',
        modelVersion,
        statusCode: res.status,
        latencyMs,
        outcome: 'auth_error',
        fallbackTriggered: true,
        payloadChars: payloadText.length,
        detail: authErrorDetail,
      });
      await persistAuditEventToMongo({
        action: 'Remote FastAPI Auth Fallback (/v1/embed)',
        details: `HTTP ${res.status} (${detail}). Degraded cleanly to deterministic 384-d fallback.`,
        status: 'Warning',
        force: options?.logToAudit,
      });
      return {
        ok: false,
        statusCode: res.status,
        latencyMs,
        modelVersion,
        embedding: [],
        error: authErrorDetail,
      };
    }

    if (!res.ok) {
      const detail = extractSafeErrorDetail(res.status, rawBody);
      if (res.status >= 500) setCooldown(45_000, `Remote 5xx: ${detail}`);
      recordAudit({
        endpoint: '/v1/embed',
        method: 'POST',
        modelVersion,
        statusCode: res.status,
        latencyMs,
        outcome: 'http_error',
        fallbackTriggered: true,
        payloadChars: payloadText.length,
        detail,
      });
      return {
        ok: false,
        statusCode: res.status,
        latencyMs,
        modelVersion,
        embedding: [],
        error: detail,
      };
    }

    const data = JSON.parse(rawBody || '{}');
    const rawVec: any =
      (Array.isArray(data?.embedding) && data.embedding) ||
      (Array.isArray(data?.vector) && data.vector) ||
      (Array.isArray(data?.embeddings) && Array.isArray(data.embeddings[0]) && data.embeddings[0]) ||
      (Array.isArray(data?.data) && Array.isArray(data.data[0]?.embedding) && data.data[0].embedding) ||
      null;

    if (!Array.isArray(rawVec) || rawVec.length !== 384) {
      const detail = `Invalid remote vector dimensions: expected 384, received ${Array.isArray(rawVec) ? rawVec.length : 0}`;
      recordAudit({
        endpoint: '/v1/embed',
        method: 'POST',
        modelVersion,
        statusCode: res.status,
        latencyMs,
        outcome: 'http_error',
        fallbackTriggered: true,
        payloadChars: payloadText.length,
        detail,
      });
      return {
        ok: false,
        statusCode: res.status,
        latencyMs,
        modelVersion,
        embedding: [],
        error: detail,
      };
    }

    const floats = rawVec.map((v: any) => Number(v) || 0);
    const norm = Math.sqrt(floats.reduce((acc, v) => acc + v * v, 0));
    const normalized = norm > 1e-12 ? floats.map((v) => v / norm) : floats;

    reachable = true;
    inferenceAuthorized = true;
    authErrorDetail = null;
    cooldownUntilMs = 0;
    cooldownReason = null;

    recordAudit({
      endpoint: '/v1/embed',
      method: 'POST',
      modelVersion,
      statusCode: res.status,
      latencyMs,
      outcome: 'success',
      fallbackTriggered: false,
      payloadChars: payloadText.length,
      detail: `Generated 384-d L2 neural embedding (${modelVersion})`,
    });

    await persistAuditEventToMongo({
      action: 'Remote FastAPI 384-d Embedding',
      details: `POST /v1/embed (${modelVersion}, ${latencyMs}ms): 384-d neural vector generated`,
      status: 'Success',
      force: options?.logToAudit,
    });

    return {
      ok: true,
      statusCode: res.status,
      latencyMs,
      modelVersion,
      embedding: normalized,
    };
  } catch (err: any) {
    const latencyMs = Date.now() - t0;
    const isTimeout = err?.name === 'AbortError';
    const detail = isTimeout ? `Timed out after ${cfg.timeoutMs}ms` : String(err?.message || 'Network failure').slice(0, 160);
    setCooldown(45_000, detail);
    recordAudit({
      endpoint: '/v1/embed',
      method: 'POST',
      modelVersion,
      statusCode: null,
      latencyMs,
      outcome: isTimeout ? 'timeout' : 'network_error',
      fallbackTriggered: true,
      payloadChars: payloadText.length,
      detail,
    });
    return {
      ok: false,
      statusCode: null,
      latencyMs,
      modelVersion,
      embedding: [],
      error: detail,
    };
  }
}

/**
 * Calls POST /v1/match on the Kaggle FastAPI service for semantic Resume-to-JD alignment.
 */
export async function callRemoteMatch(
  resumeText: string,
  jobDescription: string,
  options?: { modelVersion?: ModelPrecision; bypassCooldown?: boolean; logToAudit?: boolean }
): Promise<RemoteMatchResponse> {
  const cfg = syncFingerprintWithEnv();
  const modelVersion = options?.modelVersion || cfg.modelVersion;
  const safeResume = (resumeText || '').trim().slice(0, 100_000);
  const safeJd = (jobDescription || '').trim().slice(0, 50_000);

  if (!cfg.enabled || !cfg.hasUrl || !cfg.hasApiKey) {
    return {
      ok: false,
      statusCode: null,
      latencyMs: 0,
      modelVersion,
      similarityScore: 0,
      matchPercentage: 0,
      error: !cfg.hasUrl ? 'AURAATS_REMOTE_ML_URL not configured in .env' : !cfg.hasApiKey ? 'AURAATS_REMOTE_ML_API_KEY missing in .env' : 'Remote ML disabled',
    };
  }

  if (!options?.bypassCooldown && isInCooldown()) {
    return {
      ok: false,
      statusCode: null,
      latencyMs: 0,
      modelVersion,
      similarityScore: 0,
      matchPercentage: 0,
      error: cooldownReason || 'Remote FastAPI cooldown active; using deterministic fallback.',
    };
  }

  const endpointUrl = `${cfg.baseUrl}/v1/match`;
  const t0 = Date.now();

  try {
    const res = await fetchWithTimeout(
      endpointUrl,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${cfg.apiKey}`,
        },
        body: JSON.stringify({
          resume_text: safeResume,
          job_description: safeJd,
          model_version: modelVersion,
        }),
      },
      cfg.timeoutMs
    );

    const latencyMs = Date.now() - t0;
    const rawBody = await res.text().catch(() => '');

    if (res.status === 401 || res.status === 403) {
      const detail = extractSafeErrorDetail(res.status, rawBody);
      inferenceAuthorized = false;
      authErrorDetail = `HTTP ${res.status}: ${detail} — Update AURAATS_REMOTE_ML_API_KEY in .env`;
      reachable = true;
      setCooldown(180_000, authErrorDetail);
      recordAudit({
        endpoint: '/v1/match',
        method: 'POST',
        modelVersion,
        statusCode: res.status,
        latencyMs,
        outcome: 'auth_error',
        fallbackTriggered: true,
        payloadChars: safeResume.length + safeJd.length,
        detail: authErrorDetail,
      });
      await persistAuditEventToMongo({
        action: 'Remote FastAPI Auth Fallback (/v1/match)',
        details: `HTTP ${res.status} (${detail}). Falling back to deterministic/LLM matcher.`,
        status: 'Warning',
        force: options?.logToAudit,
      });
      return {
        ok: false,
        statusCode: res.status,
        latencyMs,
        modelVersion,
        similarityScore: 0,
        matchPercentage: 0,
        error: authErrorDetail,
      };
    }

    if (!res.ok) {
      const detail = extractSafeErrorDetail(res.status, rawBody);
      if (res.status >= 500) setCooldown(45_000, `Remote 5xx: ${detail}`);
      recordAudit({
        endpoint: '/v1/match',
        method: 'POST',
        modelVersion,
        statusCode: res.status,
        latencyMs,
        outcome: 'http_error',
        fallbackTriggered: true,
        payloadChars: safeResume.length + safeJd.length,
        detail,
      });
      return {
        ok: false,
        statusCode: res.status,
        latencyMs,
        modelVersion,
        similarityScore: 0,
        matchPercentage: 0,
        error: detail,
      };
    }

    const data = JSON.parse(rawBody || '{}');
    reachable = true;
    inferenceAuthorized = true;
    authErrorDetail = null;
    cooldownUntilMs = 0;
    cooldownReason = null;

    const rawScore = Number(
      data?.similarity ??
      data?.cosine_similarity ??
      data?.score ??
      data?.match_score ??
      data?.matchScore ??
      data?.probability ??
      0
    );
    const similarityScore = rawScore > 1 ? Math.max(0, Math.min(1, rawScore / 100)) : Math.max(0, Math.min(1, rawScore));
    const matchPercentage = Math.round(similarityScore * 100);
    const fitLabel = data?.fit_label || data?.fit || data?.label || (matchPercentage >= 75 ? 'Strong Fit' : matchPercentage >= 45 ? 'Potential Fit' : 'Low Fit');

    recordAudit({
      endpoint: '/v1/match',
      method: 'POST',
      modelVersion,
      statusCode: res.status,
      latencyMs,
      outcome: 'success',
      fallbackTriggered: false,
      payloadChars: safeResume.length + safeJd.length,
      detail: `Semantic fit=${matchPercentage}% (${fitLabel}, cosine=${similarityScore.toFixed(4)})`,
    });

    await persistAuditEventToMongo({
      action: 'Remote FastAPI Semantic Match',
      details: `POST /v1/match (${modelVersion}, ${latencyMs}ms): fit=${matchPercentage}% (${fitLabel})`,
      status: 'Success',
      force: options?.logToAudit,
    });

    return {
      ok: true,
      statusCode: res.status,
      latencyMs,
      modelVersion,
      similarityScore: Number(similarityScore.toFixed(4)),
      matchPercentage,
      fitLabel,
      rawData: data,
    };
  } catch (err: any) {
    const latencyMs = Date.now() - t0;
    const isTimeout = err?.name === 'AbortError';
    const detail = isTimeout ? `Timed out after ${cfg.timeoutMs}ms` : String(err?.message || 'Network failure').slice(0, 160);
    setCooldown(45_000, detail);
    recordAudit({
      endpoint: '/v1/match',
      method: 'POST',
      modelVersion,
      statusCode: null,
      latencyMs,
      outcome: isTimeout ? 'timeout' : 'network_error',
      fallbackTriggered: true,
      payloadChars: safeResume.length + safeJd.length,
      detail,
    });
    return {
      ok: false,
      statusCode: null,
      latencyMs,
      modelVersion,
      similarityScore: 0,
      matchPercentage: 0,
      error: detail,
    };
  }
}

export function isRemoteMlAvailableFast(): boolean {
  const cfg = syncFingerprintWithEnv();
  return cfg.enabled && cfg.hasUrl && cfg.hasApiKey && !isInCooldown();
}

export function getRemoteMlAuditEntries(limit = 40): RemoteApiAuditEntry[] {
  return recentAuditBuffer.slice(0, Math.max(1, Math.min(MAX_AUDIT_ENTRIES, limit)));
}

export function getRemoteMlDiagnostics(): RemoteMlHealthStatus {
  const cfg = syncFingerprintWithEnv();
  const activeCooldown = cooldownUntilMs > Date.now();
  const remainingSeconds = activeCooldown ? Math.ceil((cooldownUntilMs - Date.now()) / 1000) : 0;

  return {
    enabled: cfg.enabled,
    configured: cfg.hasUrl && cfg.hasApiKey,
    hasUrl: cfg.hasUrl,
    hasApiKey: cfg.hasApiKey,
    maskedApiKey: cfg.maskedApiKey,
    baseUrl: cfg.baseUrl,
    docsUrl: cfg.baseUrl ? `${cfg.baseUrl}/docs` : '',
    healthUrl: cfg.baseUrl ? `${cfg.baseUrl}/health` : '',
    preferredVersion: cfg.modelVersion,
    timeoutMs: cfg.timeoutMs,
    reachable,
    inferenceAuthorized,
    authErrorDetail,
    lastHealthCheckAt,
    lastHealthLatencyMs,
    serviceHealth: lastServiceHealth,
    circuitBreaker: {
      active: activeCooldown,
      reason: activeCooldown ? cooldownReason : null,
      cooldownUntil: activeCooldown ? new Date(cooldownUntilMs).toISOString() : null,
      remainingSeconds,
    },
    metrics: {
      totalCalls,
      successfulInferenceCalls,
      authErrors,
      fallbackTriggers,
      avgLatencyMs: totalCalls > 0 ? Math.round(latencySumMs / totalCalls) : 0,
      parseCalls,
      embedCalls,
      matchCalls,
      healthCalls,
    },
    endpointsSpec: REMOTE_ENDPOINTS_SPEC,
    recentAudit: getRemoteMlAuditEntries(25),
  };
}
