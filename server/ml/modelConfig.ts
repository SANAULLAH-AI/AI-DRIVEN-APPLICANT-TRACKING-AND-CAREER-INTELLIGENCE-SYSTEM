import path from 'path';
import fs from 'fs';
import dotenv from 'dotenv';
import { ModelPrecision } from './types';

dotenv.config();

export interface RemoteMlEnvConfig {
  enabled: boolean;
  baseUrl: string;
  apiKey: string;
  modelVersion: ModelPrecision;
  timeoutMs: number;
  hasUrl: boolean;
  hasApiKey: boolean;
  maskedApiKey: string;
}

function readLatestDotEnv(): Record<string, string> {
  try {
    const envPath = path.resolve(process.cwd(), '.env');
    if (fs.existsSync(envPath)) {
      return dotenv.parse(fs.readFileSync(envPath, 'utf-8'));
    }
  } catch {
    // ignore read error
  }
  return {};
}

export function maskSecretKey(key: string): string {
  const trimmed = (key || '').trim();
  if (!trimmed) return '';
  if (trimmed.length <= 8) return '****';
  return `${trimmed.slice(0, 4)}...${trimmed.slice(-4)}`;
}

export function normalizeBaseUrl(raw: string): string {
  const trimmed = (raw || '').trim().replace(/\/+$/, '');
  if (!trimmed) return '';
  if (trimmed.includes('your-tunnel-url') || trimmed.includes('your_')) return '';
  if (!/^https?:\/\//i.test(trimmed)) return '';
  return trimmed;
}

/**
 * Reads Remote Kaggle FastAPI ML Bridge configuration dynamically from .env / process.env
 * so updates to .env take effect immediately without rebuilding.
 */
export function getRemoteMlEnvConfig(): RemoteMlEnvConfig {
  const fileEnv = readLatestDotEnv();

  const rawEnabled = fileEnv.AURAATS_REMOTE_ML_ENABLED ?? process.env.AURAATS_REMOTE_ML_ENABLED ?? 'true';
  const rawUrl = fileEnv.AURAATS_REMOTE_ML_URL ?? process.env.AURAATS_REMOTE_ML_URL ?? '';
  const rawKey = fileEnv.AURAATS_REMOTE_ML_API_KEY ?? process.env.AURAATS_REMOTE_ML_API_KEY ?? '';
  const rawVer = fileEnv.AURAATS_REMOTE_ML_MODEL_VERSION ?? process.env.AURAATS_REMOTE_ML_MODEL_VERSION ?? 'fp32';
  const rawTimeout = fileEnv.AURAATS_REMOTE_ML_TIMEOUT_MS ?? process.env.AURAATS_REMOTE_ML_TIMEOUT_MS ?? '8000';

  const baseUrl = normalizeBaseUrl(rawUrl);
  const apiKey = rawKey.trim().startsWith('your_') ? '' : rawKey.trim();
  const modelVersion: ModelPrecision = rawVer.trim().toLowerCase() === 'int8' ? 'int8' : 'fp32';
  const parsedTimeout = parseInt(String(rawTimeout), 10);
  const timeoutMs = Number.isFinite(parsedTimeout) ? Math.max(2000, Math.min(30000, parsedTimeout)) : 8000;

  return {
    enabled: rawEnabled !== 'false',
    baseUrl,
    apiKey,
    modelVersion,
    timeoutMs,
    hasUrl: Boolean(baseUrl),
    hasApiKey: Boolean(apiKey),
    maskedApiKey: maskSecretKey(apiKey),
  };
}

export const MODEL_CONFIG = {
  // Feature flags enabled by default (falls back gracefully to Remote FastAPI / Native Edge if models missing)
  ENABLE_MINILM_V3: process.env.ENABLE_MINILM_V3 !== 'false',
  ENABLE_SEMANTIC_MINILM_V1: process.env.ENABLE_SEMANTIC_MINILM_V1 !== 'false',

  // Configurable model precision (defaults to verified FP32)
  PARSER_PRECISION: (process.env.MODEL_PRECISION_PARSER === 'int8' ? 'int8' : 'fp32') as ModelPrecision,
  EMBEDDER_PRECISION: (process.env.MODEL_PRECISION_EMBEDDER === 'int8' ? 'int8' : 'fp32') as ModelPrecision,

  // Model storage base paths (durable server filesystem, outside public/)
  BASE_MODELS_DIR: path.join(process.cwd(), 'models'),
  PARSER_DIR: path.join(process.cwd(), 'models', 'resume-parser-v3'),
  EMBEDDER_DIR: path.join(process.cwd(), 'models', 'semantic-minilm-v1'),

  // Max input limits for security and memory protection
  MAX_RESUME_TEXT_CHARS: 50_000,
  MAX_EMBEDDING_TEXT_CHARS: 10_000,
  SLIDING_WINDOW_TOKENS: 384,
  SLIDING_WINDOW_STRIDE: 64,

  // Version identifiers
  PARSER_VERSION: 'v3.0.0-minilm-l12-token-classification',
  EMBEDDER_VERSION: 'v1.0.0-semantic-minilm-384d',
  EMBEDDER_MODEL_NAME: 'sanaullah7964/AuraATS-Semantic-MiniLM-V1',

  // Shadow evaluation mode for matching
  SHADOW_EVALUATION_ENABLED: process.env.ENABLE_SHADOW_EVALUATION === 'true' || true,
};
