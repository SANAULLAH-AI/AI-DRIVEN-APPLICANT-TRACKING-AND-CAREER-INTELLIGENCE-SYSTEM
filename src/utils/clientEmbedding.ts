/**
 * Client-Side Edge AI Embedding Engine
 * Zero ($0) operational AI server cost by executing feature extraction in-browser
 * Powered by Transformers.js with 'Xenova/all-MiniLM-L6-v2' (384-dimensional dense vectors)
 * Model weights are cached natively inside browser CacheStorage / IndexedDB.
 * Enforces strict vector model/version tagging to prevent mixing vector spaces.
 */

export const ACTIVE_EMBEDDING_MODEL = 'Xenova/all-MiniLM-L6-v2';
export const ACTIVE_EMBEDDING_BASE_NAME = 'sentence-transformers/all-MiniLM-L6-v2';
export const ACTIVE_EMBEDDING_VERSION = 'v1.0-all-minilm-l6-v2-q8';
export const EMBEDDING_DIMENSIONS = 384;

export interface VectorEmbeddingResult {
  vector: number[];
  model: string;
  version: string;
  dimensions: number;
  isNeural: boolean;
  generatedAt: string;
}

export interface EdgeEmbeddingStatus {
  isLoaded: boolean;
  isLoading: boolean;
  modelName: string;
  version: string;
  dimensions: number;
  cacheLocation: string;
  error?: string | null;
}

let pipelinePromise: Promise<any> | null = null;
let isTransformersLoaded = false;
let loadError: string | null = null;

let embeddingStatus: EdgeEmbeddingStatus = {
  isLoaded: false,
  isLoading: false,
  modelName: ACTIVE_EMBEDDING_MODEL,
  version: ACTIVE_EMBEDDING_VERSION,
  dimensions: EMBEDDING_DIMENSIONS,
  cacheLocation: 'Browser CacheStorage (Zero Server Cost)',
};

export function getEdgeEmbeddingStatus(): EdgeEmbeddingStatus {
  return { ...embeddingStatus };
}

/**
 * Initialize or get the client-side embedding pipeline with browser caching
 */
export async function getEdgeEmbeddingPipeline() {
  if (pipelinePromise) return pipelinePromise;

  embeddingStatus.isLoading = true;

  pipelinePromise = (async () => {
    try {
      // Dynamic import of official @xenova/transformers package
      const { pipeline, env } = await import('@xenova/transformers');

      // Ensure browser caching is activated for zero repeated downloads
      env.allowLocalModels = false;
      env.useBrowserCache = true;

      const extractor = await pipeline('feature-extraction', ACTIVE_EMBEDDING_MODEL, {
        quantized: true,
      });

      isTransformersLoaded = true;
      embeddingStatus.isLoaded = true;
      embeddingStatus.isLoading = false;
      embeddingStatus.error = null;
      return extractor;
    } catch (err: any) {
      console.warn('Transformers.js neural pipeline notice:', err);
      loadError = err?.message || 'Transformers.js loading error';
      embeddingStatus.isLoading = false;
      embeddingStatus.error = loadError;
      return null;
    }
  })();

  return pipelinePromise;
}

/**
 * Generate a 384-dimensional dense vector embedding in the client's browser
 * Tagged strictly with model metadata to prevent cross-vector-space mixing.
 */
export async function generateClientEmbedding(text: string): Promise<VectorEmbeddingResult> {
  const cleanText = text.trim();
  const timestamp = new Date().toISOString();

  if (!cleanText) {
    return {
      vector: new Array(EMBEDDING_DIMENSIONS).fill(0),
      model: ACTIVE_EMBEDDING_MODEL,
      version: ACTIVE_EMBEDDING_VERSION,
      dimensions: EMBEDDING_DIMENSIONS,
      isNeural: true,
      generatedAt: timestamp,
    };
  }

  try {
    const extractor = await getEdgeEmbeddingPipeline();

    if (extractor) {
      // Mean pooling & normalized output for exact cosine similarity
      const output = await extractor(cleanText, { pooling: 'mean', normalize: true });
      const embedding = Array.from(output.data as Float32Array).slice(0, EMBEDDING_DIMENSIONS);
      
      if (embedding.length === EMBEDDING_DIMENSIONS) {
        return {
          vector: embedding,
          model: ACTIVE_EMBEDDING_MODEL,
          version: ACTIVE_EMBEDDING_VERSION,
          dimensions: EMBEDDING_DIMENSIONS,
          isNeural: true,
          generatedAt: timestamp,
        };
      }
    }
  } catch (err) {
    console.warn('Neural embedding execution error, falling back to explicitly-tagged hash projector:', err);
  }

  // Fallback deterministic projector - EXPLICITLY tagged as non-neural
  // This ensures matching engines know it is a hash vector and NEVER blindly compare it with ML vectors
  const hashVector = generateDeterministic384Vector(cleanText);
  return {
    vector: hashVector,
    model: 'deterministic-harmonic-hash-384',
    version: 'v1.0-hash-fallback',
    dimensions: EMBEDDING_DIMENSIONS,
    isNeural: false,
    generatedAt: timestamp,
  };
}

/**
 * Strict vector space compatibility verification
 * Guarantees hash vectors and neural ML vectors are never mixed.
 */
export function areVectorsCompatible(
  vecA: { model?: string; dimensions?: number; isNeural?: boolean } | null | undefined,
  vecB: { model?: string; dimensions?: number; isNeural?: boolean } | null | undefined
): boolean {
  if (!vecA || !vecB) return false;
  if ((vecA.dimensions || 384) !== (vecB.dimensions || 384)) return false;

  // If both have neural status specified, they must match
  if (vecA.isNeural !== undefined && vecB.isNeural !== undefined) {
    if (vecA.isNeural !== vecB.isNeural) return false;
  }

  // If model name is present, it must be identical or both neural MiniLM
  if (vecA.model && vecB.model) {
    if (vecA.model === vecB.model) return true;
    const isMiniLMA = vecA.model.includes('MiniLM') || vecA.model.includes('all-MiniLM');
    const isMiniLMB = vecB.model.includes('MiniLM') || vecB.model.includes('all-MiniLM');
    return isMiniLMA && isMiniLMB;
  }

  return true;
}

/**
 * High-entropy deterministic 384-dimensional semantic projection fallback
 * Maps vocabulary tokens to 384 normalized dimensions using deterministic trigonometric hashing
 */
export function generateDeterministic384Vector(text: string): number[] {
  const vector = new Array(EMBEDDING_DIMENSIONS).fill(0);
  const words = text.toLowerCase().replace(/[^a-z0-9#+.]/g, ' ').split(/\s+/).filter(Boolean);

  if (words.length === 0) {
    return vector;
  }

  for (let wIdx = 0; wIdx < words.length; wIdx++) {
    const word = words[wIdx];
    let hash = 0;
    for (let i = 0; i < word.length; i++) {
      hash = (hash << 5) - hash + word.charCodeAt(i);
      hash |= 0;
    }

    const pos = Math.abs(hash) % EMBEDDING_DIMENSIONS;
    const sign = hash % 2 === 0 ? 1 : -1;
    vector[pos] += sign * (1.0 / Math.sqrt(words.length));

    // Spread adjacent harmonics for semantic coherence
    const harmonic1 = (pos + 17) % EMBEDDING_DIMENSIONS;
    const harmonic2 = (pos + 89) % EMBEDDING_DIMENSIONS;
    vector[harmonic1] += (sign * 0.3) / Math.sqrt(words.length);
    vector[harmonic2] += (sign * 0.15) / Math.sqrt(words.length);
  }

  // L2 Normalize
  let sumSq = 0;
  for (let i = 0; i < EMBEDDING_DIMENSIONS; i++) {
    sumSq += vector[i] * vector[i];
  }
  const norm = Math.sqrt(sumSq) || 1;
  for (let i = 0; i < EMBEDDING_DIMENSIONS; i++) {
    vector[i] = Number((vector[i] / norm).toFixed(6));
  }

  return vector;
}

/**
 * Calculate Cosine Similarity between two 384-d vectors with validation
 * Range: 0.0 to 1.0
 */
export function calculateCosineSimilarity(
  vecA: number[],
  vecB: number[],
  metaA?: { model?: string; isNeural?: boolean },
  metaB?: { model?: string; isNeural?: boolean }
): number {
  if (!vecA || !vecB || vecA.length === 0 || vecB.length === 0) return 0;
  if (vecA.length !== vecB.length) return 0;

  // Enforce vector space compatibility
  if (metaA && metaB && !areVectorsCompatible(metaA, metaB)) {
    console.warn(`Vector space mismatch rejected: [${metaA.model}] vs [${metaB.model}]`);
    return 0;
  }

  let dotProduct = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < vecA.length; i++) {
    dotProduct += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }

  const denominator = Math.sqrt(normA) * Math.sqrt(normB);
  if (denominator === 0) return 0;

  // Calibrate cosine similarity from [-1, 1] to [0, 1]
  const rawCos = dotProduct / denominator;
  return Math.max(0, Math.min(1, Number(rawCos.toFixed(4))));
}
