import path from 'path';
import dotenv from 'dotenv';
import { ModelPrecision } from './types';

dotenv.config();

export const MODEL_CONFIG = {
  // Feature flags enabled by default (falls back gracefully to Native/Edge if models missing)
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
  SHADOW_EVALUATION_ENABLED: process.env.ENABLE_SHADOW_EVALUATION === 'true' || true, // Active for passive diagnostic comparisons
};
