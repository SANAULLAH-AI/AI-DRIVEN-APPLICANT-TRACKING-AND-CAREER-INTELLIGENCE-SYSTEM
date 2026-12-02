import express from 'express';
import { parseWithMiniLMV3 } from './parserAdapter';
import { generateSemanticMiniLMEmbedding } from './embeddingAdapter';
import { getModelHealthReport } from './modelRegistry';
import { MODEL_CONFIG } from './modelConfig';
import { ModelPrecision } from './types';
import { calculateCosineSimilarity } from '../../src/utils/clientEmbedding';
import {
  checkRemoteMlHealth,
  callRemoteMatch,
  getRemoteMlAuditEntries,
  getRemoteMlDiagnostics,
} from './remoteAuraClient';
import { AuditLogModel, isMongoConnected } from '../db';

export const modelRouter = express.Router();

// GET /api/ml/health - Complete model health, local ONNX state, and Remote FastAPI bridge telemetry
modelRouter.get('/health', async (req, res) => {
  try {
    const refreshRemote = req.query.refreshRemote === 'true';
    const currentRemote = getRemoteMlDiagnostics();
    if (refreshRemote || (!currentRemote.lastHealthCheckAt && currentRemote.enabled && currentRemote.hasUrl)) {
      await checkRemoteMlHealth({ logToAudit: refreshRemote });
    }

    const report = getModelHealthReport();
    res.json({
      success: true,
      service: 'AuraATS ML Inference Engine',
      environment: 'Local ONNX + Remote Kaggle FastAPI Bridge + Native Fallback',
      models: report,
      remoteInference: report.remoteInference,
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

// POST /api/ml/remote-health-check - Force live /health probe on Remote FastAPI Bridge
modelRouter.post('/remote-health-check', async (_req, res) => {
  try {
    const remoteInference = await checkRemoteMlHealth({ logToAudit: true });
    const report = getModelHealthReport();
    res.json({
      success: true,
      remoteInference,
      models: report,
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err?.message || 'Remote health probe failed' });
  }
});

// GET /api/ml/remote-audit - Live Remote FastAPI API call audit entries + MongoDB ML audit history
modelRouter.get('/remote-audit', async (_req, res) => {
  try {
    const remoteInference = getRemoteMlDiagnostics();
    const recentCalls = getRemoteMlAuditEntries(60);
    let persistedMlLogs: any[] = [];
    if (isMongoConnected()) {
      persistedMlLogs = await (AuditLogModel as any)
        .find({ category: 'Remote ML API' })
        .sort({ createdAt: -1 })
        .limit(30)
        .lean()
        .catch(() => []);
    }

    res.json({
      success: true,
      remoteInference,
      recentCalls,
      persistedMlLogs,
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err?.message || 'Failed to read remote ML audit logs' });
  }
});

// POST /api/ml/parse-v3 - Resume extraction using MiniLM V3 (Local ONNX -> Remote FastAPI -> Native NLP)
modelRouter.post('/parse-v3', async (req, res) => {
  const { rawText, fileName = 'resume.pdf', precision, forceSandbox = false } = req.body;

  if (!rawText || typeof rawText !== 'string') {
    return res.status(400).json({ error: 'rawText string is required in request body.' });
  }

  if (rawText.length > MODEL_CONFIG.MAX_RESUME_TEXT_CHARS) {
    return res.status(413).json({
      error: `Payload too large. Maximum supported characters is ${MODEL_CONFIG.MAX_RESUME_TEXT_CHARS}.`
    });
  }

  const startTime = Date.now();
  try {
    const result = await parseWithMiniLMV3(rawText, fileName, precision as ModelPrecision, forceSandbox);

    console.log(
      `[ML API /parse-v3] Processed doc: length=${rawText.length}, engineUsed=${result.engineUsed}, source=${result.executionSource}, isFallback=${result.isFallback}, totalMs=${Date.now() - startTime}`
    );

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

// POST /api/ml/remote-match - Execute Remote FastAPI /v1/match alongside cosine comparison
modelRouter.post('/remote-match', async (req, res) => {
  const { jobDescription, candidateResumeText, precision, forceSandbox = true } = req.body;

  if (!jobDescription || !candidateResumeText) {
    return res.status(400).json({ error: 'jobDescription and candidateResumeText are required.' });
  }

  try {
    const [remoteMatch, jobEmbed, candEmbed] = await Promise.all([
      callRemoteMatch(String(candidateResumeText), String(jobDescription), {
        modelVersion: (precision === 'int8' ? 'int8' : MODEL_CONFIG.EMBEDDER_PRECISION) as ModelPrecision,
        bypassCooldown: Boolean(forceSandbox),
        logToAudit: Boolean(forceSandbox),
      }),
      generateSemanticMiniLMEmbedding(String(jobDescription), precision as ModelPrecision, Boolean(forceSandbox)),
      generateSemanticMiniLMEmbedding(String(candidateResumeText), precision as ModelPrecision, Boolean(forceSandbox)),
    ]);

    const localCosine = calculateCosineSimilarity(
      candEmbed.embedding,
      jobEmbed.embedding,
      { model: candEmbed.model, isNeural: candEmbed.isNeural },
      { model: jobEmbed.model, isNeural: jobEmbed.isNeural }
    );
    const localCosinePct = Math.round(localCosine * 100);
    const directMatchPct = remoteMatch.ok
      ? remoteMatch.matchPercentage
      : localCosinePct;

    res.json({
      success: true,
      remoteMatch,
      localEmbedComparison: {
        cosinePercent: localCosinePct,
        model: candEmbed.model,
        executionSource: candEmbed.executionSource,
        isNeural: candEmbed.isNeural,
      },
      directMatchPct,
      evaluatedAt: new Date().toISOString(),
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err?.message || 'Remote match error' });
  }
});

// POST /api/ml/shadow-evaluate - Parallel diagnostic comparison for ATS matching (includes Remote /v1/match)
modelRouter.post('/shadow-evaluate', async (req, res) => {
  const { jobDescription, candidateResumeText, jobId = 'job_eval', candidateId = 'cand_eval', forceSandbox = true } = req.body;

  if (!jobDescription || !candidateResumeText) {
    return res.status(400).json({ error: 'jobDescription and candidateResumeText are required.' });
  }

  try {
    const [jobEmbed, candEmbed, remoteMatch] = await Promise.all([
      generateSemanticMiniLMEmbedding(jobDescription, MODEL_CONFIG.EMBEDDER_PRECISION, Boolean(forceSandbox)),
      generateSemanticMiniLMEmbedding(candidateResumeText, MODEL_CONFIG.EMBEDDER_PRECISION, Boolean(forceSandbox)),
      callRemoteMatch(String(candidateResumeText), String(jobDescription), {
        modelVersion: MODEL_CONFIG.EMBEDDER_PRECISION,
        bypassCooldown: Boolean(forceSandbox),
        logToAudit: Boolean(forceSandbox),
      }),
    ]);

    const shadowCosine = calculateCosineSimilarity(
      candEmbed.embedding,
      jobEmbed.embedding,
      { model: candEmbed.model, isNeural: candEmbed.isNeural },
      { model: jobEmbed.model, isNeural: jobEmbed.isNeural }
    );

    const shadowCosinePercent = Math.round(shadowCosine * 100);
    const directScorePercent = remoteMatch.ok
      ? remoteMatch.matchPercentage
      : shadowCosinePercent;

    res.json({
      success: true,
      jobId,
      candidateId,
      shadowCosinePercent,
      shadowModel: candEmbed.model,
      shadowVersion: candEmbed.version,
      shadowExecutionSource: candEmbed.executionSource,
      shadowDimensions: candEmbed.dimensions,
      remoteMatch,
      directScorePercent,
      atsThresholdSatisfied: directScorePercent >= 80,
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
