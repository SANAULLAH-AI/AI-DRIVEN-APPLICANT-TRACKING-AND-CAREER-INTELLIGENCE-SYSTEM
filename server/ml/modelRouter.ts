import express from 'express';
import { parseWithMiniLMV3 } from './parserAdapter';
import { generateSemanticMiniLMEmbedding } from './embeddingAdapter';
import { getModelHealthReport } from './modelRegistry';
import { MODEL_CONFIG } from './modelConfig';
import { ModelPrecision } from './types';
import { calculateCosineSimilarity } from '../../src/utils/clientEmbedding';

export const modelRouter = express.Router();

// GET /api/ml/health - Complete model health and benchmark metrics
modelRouter.get('/health', (req, res) => {
  try {
    const report = getModelHealthReport();
    res.json({
      success: true,
      service: 'AuraATS ML Inference Engine',
      environment: 'Offline Local Server Runtime',
      models: report,
      config: {
        enableMiniLMV3: MODEL_CONFIG.ENABLE_MINILM_V3,
        enableSemanticV1: MODEL_CONFIG.ENABLE_SEMANTIC_MINILM_V1,
        parserPrecision: MODEL_CONFIG.PARSER_PRECISION,
        embedderPrecision: MODEL_CONFIG.EMBEDDER_PRECISION,
        shadowEvaluationEnabled: MODEL_CONFIG.SHADOW_EVALUATION_ENABLED
      }
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/ml/parse-v3 - Resume extraction using MiniLM V3 Token Classifier
modelRouter.post('/parse-v3', async (req, res) => {
  const { rawText, fileName = 'resume.pdf', precision, forceSandbox = false } = req.body;

  if (!rawText || typeof rawText !== 'string') {
    return res.status(400).json({ error: 'rawText string is required in request body.' });
  }

  // Security: Payload size boundary
  if (rawText.length > MODEL_CONFIG.MAX_RESUME_TEXT_CHARS) {
    return res.status(413).json({
      error: `Payload too large. Maximum supported characters is ${MODEL_CONFIG.MAX_RESUME_TEXT_CHARS}.`
    });
  }

  const startTime = Date.now();
  try {
    const result = await parseWithMiniLMV3(rawText, fileName, precision as ModelPrecision, forceSandbox);
    
    // Privacy: Zero PII logging. Only log safe metadata
    console.log(`[ML API /parse-v3] Processed doc: length=${rawText.length}, engineUsed=${result.engineUsed}, isFallback=${result.isFallback}, totalMs=${Date.now() - startTime}`);

    res.json({
      success: true,
      ...result
    });
  } catch (err: any) {
    console.error(`[ML API /parse-v3] Unexpected error:`, err?.message || err);
    res.status(500).json({
      success: false,
      error: err?.message || 'Internal ML Parser Error'
    });
  }
});

// POST /api/ml/embed-v1 - Dense 384-dimensional semantic embedding
modelRouter.post('/embed-v1', async (req, res) => {
  const { text, precision, forceSandbox = false } = req.body;

  if (text === undefined || typeof text !== 'string') {
    return res.status(400).json({ error: 'text string is required in request body.' });
  }

  if (text.length > MODEL_CONFIG.MAX_EMBEDDING_TEXT_CHARS) {
    return res.status(413).json({
      error: `Text too large for embedding. Maximum supported characters is ${MODEL_CONFIG.MAX_EMBEDDING_TEXT_CHARS}.`
    });
  }

  try {
    const result = await generateSemanticMiniLMEmbedding(text, precision as ModelPrecision, forceSandbox);
    res.json({
      success: true,
      ...result
    });
  } catch (err: any) {
    res.status(500).json({
      success: false,
      error: err?.message || 'Internal ML Embedding Error'
    });
  }
});

// POST /api/ml/shadow-evaluate - Parallel diagnostic comparison for ATS matching
modelRouter.post('/shadow-evaluate', async (req, res) => {
  const { jobDescription, candidateResumeText, jobId = 'job_eval', candidateId = 'cand_eval' } = req.body;

  if (!jobDescription || !candidateResumeText) {
    return res.status(400).json({ error: 'jobDescription and candidateResumeText are required.' });
  }

  try {
    // Generate custom neural embeddings in shadow mode (forceSandbox=true for diagnostics)
    const [jobEmbed, candEmbed] = await Promise.all([
      generateSemanticMiniLMEmbedding(jobDescription, 'fp32', true),
      generateSemanticMiniLMEmbedding(candidateResumeText, 'fp32', true)
    ]);

    const shadowCosine = calculateCosineSimilarity(
      candEmbed.embedding,
      jobEmbed.embedding,
      { model: candEmbed.model, isNeural: candEmbed.isNeural },
      { model: jobEmbed.model, isNeural: jobEmbed.isNeural }
    );

    const shadowCosinePercent = Math.round(shadowCosine * 100);

    res.json({
      success: true,
      jobId,
      candidateId,
      shadowCosinePercent,
      shadowModel: candEmbed.model,
      shadowVersion: candEmbed.version,
      shadowDimensions: candEmbed.dimensions,
      atsThresholdSatisfied: shadowCosinePercent >= 80,
      evaluatedAt: new Date().toISOString()
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/ml/admin/precision - Toggle precision or sandbox override
modelRouter.post('/admin/precision', (req, res) => {
  const { parserPrecision, embedderPrecision, enableMiniLMV3, enableSemanticV1 } = req.body;

  if (parserPrecision && (parserPrecision === 'fp32' || parserPrecision === 'int8')) {
    MODEL_CONFIG.PARSER_PRECISION = parserPrecision;
  }
  if (embedderPrecision && (embedderPrecision === 'fp32' || embedderPrecision === 'int8')) {
    MODEL_CONFIG.EMBEDDER_PRECISION = embedderPrecision;
  }
  if (typeof enableMiniLMV3 === 'boolean') {
    MODEL_CONFIG.ENABLE_MINILM_V3 = enableMiniLMV3;
  }
  if (typeof enableSemanticV1 === 'boolean') {
    MODEL_CONFIG.ENABLE_SEMANTIC_MINILM_V1 = enableSemanticV1;
  }

  res.json({
    success: true,
    message: 'ML precision and sandbox flags updated successfully.',
    currentConfig: {
      enableMiniLMV3: MODEL_CONFIG.ENABLE_MINILM_V3,
      enableSemanticV1: MODEL_CONFIG.ENABLE_SEMANTIC_MINILM_V1,
      parserPrecision: MODEL_CONFIG.PARSER_PRECISION,
      embedderPrecision: MODEL_CONFIG.EMBEDDER_PRECISION
    }
  });
});
