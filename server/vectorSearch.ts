import mongoose from 'mongoose';
import {
  JobModel,
  CandidateModel,
  UserModel,
  AuditLogModel,
  ensureMongoConnected,
  isMongoConnected,
  ATLAS_CANDIDATE_VECTOR_INDEX_SPEC,
  ATLAS_JOB_VECTOR_INDEX_SPEC,
} from './db';
import { generateSemanticMiniLMEmbedding } from './ml/embeddingAdapter';
import { generateDeterministic384Vector } from '../src/utils/clientEmbedding';

export interface UnifiedEmbeddingResult {
  embedding: number[];
  vectorEmbedding: number[];
  skillsEmbedding: number[];
  vectorModel: string;
  embeddingModelVersion: string;
  vectorDimensions: number;
  isNeural: boolean;
}

export interface AtlasSearchIndexInfo {
  collection: 'candidates' | 'jobs';
  name: string;
  exists: boolean;
  status: string;
  queryable: boolean;
  type?: string;
  latestDefinition?: any;
  error?: string;
}

export function isValid384Vector(vec: any): vec is number[] {
  if (!Array.isArray(vec) || vec.length !== 384) return false;
  let hasNonZero = false;
  for (let i = 0; i < vec.length; i++) {
    const val = vec[i];
    if (typeof val !== 'number' || !Number.isFinite(val)) return false;
    if (val !== 0) hasNonZero = true;
  }
  return hasNonZero;
}

export function isNeuralModelName(model?: string): boolean {
  const m = String(model || '').toLowerCase();
  return (
    m.includes('xenova/') ||
    m.includes('minilm') ||
    m.includes('sentence-transformers/') ||
    m.includes('semantic-minilm')
  );
}

export function computeCosineSimilaritySafe(vecA: number[], vecB: number[]): number {
  if (!Array.isArray(vecA) || !Array.isArray(vecB) || vecA.length === 0 || vecA.length !== vecB.length) {
    return 0;
  }
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < vecA.length; i++) {
    const a = Number(vecA[i]) || 0;
    const b = Number(vecB[i]) || 0;
    dot += a * b;
    normA += a * a;
    normB += b * b;
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  if (denom <= 1e-12) return 0;
  const raw = dot / denom;
  return Math.max(0, Math.min(1, Number(raw.toFixed(4))));
}

export function buildJobVectorText(job: any): string {
  const skills = Array.isArray(job?.requiredSkills) ? job.requiredSkills : [];
  const mustHave = Array.isArray(job?.mustHaveSkills) ? job.mustHaveSkills : [];
  const niceToHave = Array.isArray(job?.niceToHaveSkills) ? job.niceToHaveSkills : [];
  const parts = [
    job?.title || '',
    job?.designation || '',
    job?.department || '',
    job?.experienceLevel || '',
    job?.locationType || '',
    job?.location || '',
    skills.length ? `Required Skills: ${skills.join(', ')}` : '',
    mustHave.length ? `Must Have: ${mustHave.join(', ')}` : '',
    niceToHave.length ? `Nice To Have: ${niceToHave.join(', ')}` : '',
    job?.shortSummary || job?.description || '',
  ].filter(Boolean);
  return parts.join('. ').trim() || String(job?.id || 'Software Engineering Role');
}

export function buildJobSkillsText(job: any): string {
  const combined = Array.from(
    new Set([
      ...(Array.isArray(job?.requiredSkills) ? job.requiredSkills : []),
      ...(Array.isArray(job?.mustHaveSkills) ? job.mustHaveSkills : []),
      ...(Array.isArray(job?.niceToHaveSkills) ? job.niceToHaveSkills : []),
    ].map((s) => String(s || '').trim()).filter(Boolean))
  );
  return combined.length > 0 ? combined.join(', ') : `${job?.title || ''} ${job?.department || ''}`.trim();
}

export function buildCandidateVectorText(cand: any): string {
  const prof = cand?.studentProfile || {};
  const resume = cand?.parsedResume || cand?.resume || prof?.resume || {};
  const skills = Array.from(
    new Set([
      ...(Array.isArray(cand?.skills) ? cand.skills : []),
      ...(Array.isArray(prof?.skills) ? prof.skills : []),
      ...(Array.isArray(cand?.extractedSkillsCategorized?.technical) ? cand.extractedSkillsCategorized.technical : []),
      ...(Array.isArray(cand?.extractedSkillsCategorized?.tools) ? cand.extractedSkillsCategorized.tools : []),
      ...(Array.isArray(resume?.extractedSkills?.technical) ? resume.extractedSkills.technical : []),
      ...(Array.isArray(resume?.extractedSkills?.tools) ? resume.extractedSkills.tools : []),
    ].map((s) => String(s || '').trim()).filter(Boolean))
  );

  const workArr = Array.isArray(prof?.workHistory) && prof.workHistory.length > 0
    ? prof.workHistory
    : Array.isArray(resume?.workExperience) ? resume.workExperience : (Array.isArray(cand?.workHistory) ? cand.workHistory : []);
  const workStr = workArr
    .map((w: any) => `${w?.role || ''} ${w?.company || ''} ${w?.description || ''} ${(Array.isArray(w?.highlights) ? w.highlights.join(' ') : '')}`)
    .join(' ');

  const eduArr = Array.isArray(prof?.education) && prof.education.length > 0
    ? prof.education
    : Array.isArray(resume?.education) ? resume.education : (Array.isArray(cand?.education) ? cand.education : []);
  const eduStr = eduArr
    .map((e: any) => `${e?.degree || ''} ${e?.fieldOfStudy || ''} ${e?.institution || ''}`)
    .join(' ');

  const projArr = Array.isArray(prof?.projects) ? prof.projects : (Array.isArray(resume?.projects) ? resume.projects : []);
  const projStr = projArr
    .map((p: any) => `${p?.title || ''} ${p?.description || ''} ${(Array.isArray(p?.technologies) ? p.technologies.join(' ') : '')}`)
    .join(' ');

  const rawSnippet = typeof resume?.rawText === 'string' ? resume.rawText.slice(0, 1400) : '';

  const parts = [
    cand?.fullName || cand?.name || '',
    cand?.headline || cand?.title || prof?.headline || prof?.desiredRole || '',
    cand?.location || prof?.location || '',
    prof?.bio || cand?.bio || '',
    resume?.summary || '',
    skills.length ? `Skills: ${skills.join(', ')}` : '',
    workStr,
    projStr,
    eduStr,
    rawSnippet,
  ].filter(Boolean);

  return parts.join('. ').trim() || String(cand?.email || cand?.id || 'Candidate Profile');
}

export function buildCandidateSkillsText(cand: any): string {
  const prof = cand?.studentProfile || {};
  const resume = cand?.parsedResume || cand?.resume || prof?.resume || {};
  const combined = Array.from(
    new Set([
      ...(Array.isArray(cand?.skills) ? cand.skills : []),
      ...(Array.isArray(prof?.skills) ? prof.skills : []),
      ...(Array.isArray(cand?.extractedSkillsCategorized?.technical) ? cand.extractedSkillsCategorized.technical : []),
      ...(Array.isArray(cand?.extractedSkillsCategorized?.tools) ? cand.extractedSkillsCategorized.tools : []),
      ...(Array.isArray(resume?.extractedSkills?.technical) ? resume.extractedSkills.technical : []),
      ...(Array.isArray(resume?.extractedSkills?.tools) ? resume.extractedSkills.tools : []),
      ...(Array.isArray(resume?.extractedSkills?.certifications) ? resume.extractedSkills.certifications : []),
    ].map((s) => String(s || '').trim()).filter(Boolean))
  );
  return combined.length > 0
    ? combined.join(', ')
    : `${cand?.title || cand?.headline || prof?.headline || 'Software Engineering'}`;
}

export function buildStudentProfileVectorText(user: any): string {
  const prof = user?.studentProfile || {};
  return buildCandidateVectorText({
    id: user?.id,
    fullName: user?.name,
    email: user?.email,
    headline: prof?.headline || prof?.desiredRole || 'Student Candidate',
    location: prof?.location || '',
    skills: prof?.skills || [],
    studentProfile: prof,
    parsedResume: prof?.resume || null,
  });
}

export function buildStudentSkillsText(user: any): string {
  const prof = user?.studentProfile || {};
  return buildCandidateSkillsText({
    title: prof?.headline || prof?.desiredRole || '',
    skills: prof?.skills || [],
    studentProfile: prof,
    parsedResume: prof?.resume || null,
  });
}

/**
 * Generates or preserves a complete 384-dimensional vector embedding pair (`embedding` + `skillsEmbedding`)
 * Attempts server local ONNX model first, and automatically falls back to deterministic harmonic 384-d vectors
 * so MongoDB Atlas ALWAYS has valid 384-d embeddings stored as a Single Source of Truth.
 */
export async function generateUnifiedEmbeddingPair(opts: {
  fullText: string;
  skillsText?: string;
  existingEmbedding?: any;
  existingSkillsEmbedding?: any;
  existingModel?: string;
  forceRegenerate?: boolean;
}): Promise<UnifiedEmbeddingResult> {
  const cleanText = (opts.fullText || '').trim() || 'AuraATS Profile';
  const cleanSkillsText = (opts.skillsText || '').trim() || cleanText;

  let embedding: number[] = [];
  let vectorModel = opts.existingModel || '';
  let isNeural = isNeuralModelName(vectorModel);

  const hasExistingDocVec = !opts.forceRegenerate && isValid384Vector(opts.existingEmbedding);

  if (hasExistingDocVec) {
    embedding = opts.existingEmbedding;
    if (!vectorModel) {
      vectorModel = 'Xenova/all-MiniLM-L6-v2';
      isNeural = true;
    }
  } else {
    const serverRes = await generateSemanticMiniLMEmbedding(cleanText);
    if (isValid384Vector(serverRes.embedding)) {
      embedding = serverRes.embedding;
      vectorModel = serverRes.model;
      isNeural = serverRes.isNeural;
    } else {
      embedding = generateDeterministic384Vector(cleanText);
      vectorModel = 'deterministic-harmonic-hash-384';
      isNeural = false;
    }
  }

  let skillsEmbedding: number[] = [];
  if (!opts.forceRegenerate && isValid384Vector(opts.existingSkillsEmbedding)) {
    skillsEmbedding = opts.existingSkillsEmbedding;
  } else {
    const skillsRes = await generateSemanticMiniLMEmbedding(cleanSkillsText);
    if (isValid384Vector(skillsRes.embedding)) {
      skillsEmbedding = skillsRes.embedding;
    } else {
      skillsEmbedding = generateDeterministic384Vector(cleanSkillsText);
    }
  }

  const embeddingModelVersion = isNeural
    ? (vectorModel.includes('AuraATS') ? 'v1.0-semantic-minilm-384d' : 'v1.0-minilm-l6-quantized')
    : 'v1.0-hash-fallback';

  return {
    embedding,
    vectorEmbedding: embedding,
    skillsEmbedding,
    vectorModel,
    embeddingModelVersion,
    vectorDimensions: 384,
    isNeural,
  };
}

/**
 * Inspect live MongoDB Atlas Vector Search indexes on `candidates` and `jobs`
 */
export async function listAtlasSearchIndexes(): Promise<{
  supported: boolean;
  candidatesIndex: AtlasSearchIndexInfo;
  jobsIndex: AtlasSearchIndexInfo;
}> {
  const defaultCand: AtlasSearchIndexInfo = {
    collection: 'candidates',
    name: ATLAS_CANDIDATE_VECTOR_INDEX_SPEC.name,
    exists: false,
    status: isMongoConnected() ? 'NOT_CREATED' : 'DISCONNECTED',
    queryable: false,
  };
  const defaultJob: AtlasSearchIndexInfo = {
    collection: 'jobs',
    name: ATLAS_JOB_VECTOR_INDEX_SPEC.name,
    exists: false,
    status: isMongoConnected() ? 'NOT_CREATED' : 'DISCONNECTED',
    queryable: false,
  };

  if (!isMongoConnected() || !mongoose.connection.db) {
    return { supported: false, candidatesIndex: defaultCand, jobsIndex: defaultJob };
  }

  let supported = true;

  const inspectCollection = async (
    colName: 'candidates' | 'jobs',
    targetIndexName: string,
    fallbackInfo: AtlasSearchIndexInfo
  ): Promise<AtlasSearchIndexInfo> => {
    try {
      const col = mongoose.connection.db!.collection(colName);
      if (typeof (col as any).listSearchIndexes !== 'function') {
        supported = false;
        return { ...fallbackInfo, status: 'UNSUPPORTED' };
      }
      const list = await (col as any).listSearchIndexes().toArray();
      const found = Array.isArray(list) ? list.find((idx: any) => idx?.name === targetIndexName) : null;
      if (!found) {
        return { ...fallbackInfo, exists: false, status: 'NOT_CREATED', queryable: false };
      }
      return {
        collection: colName,
        name: found.name,
        exists: true,
        status: found.status || (found.queryable ? 'READY' : 'BUILDING'),
        queryable: Boolean(found.queryable),
        type: found.type || 'vectorSearch',
        latestDefinition: found.latestDefinition || found.definition,
      };
    } catch (err: any) {
      return {
        ...fallbackInfo,
        status: 'FALLBACK_MODE',
        error: err?.message || 'Search index inspection unavailable',
      };
    }
  };

  const [candidatesIndex, jobsIndex] = await Promise.all([
    inspectCollection('candidates', ATLAS_CANDIDATE_VECTOR_INDEX_SPEC.name, defaultCand),
    inspectCollection('jobs', ATLAS_JOB_VECTOR_INDEX_SPEC.name, defaultJob),
  ]);

  return { supported, candidatesIndex, jobsIndex };
}

/**
 * Programmatically creates or verifies MongoDB Atlas Vector Search indexes
 * (`candidate_vector_index` on `candidates`, `job_vector_index` on `jobs`).
 */
export async function ensureAtlasVectorIndexes(): Promise<{
  success: boolean;
  created: string[];
  alreadyExists: string[];
  errors: string[];
  indexes: {
    candidatesIndex: AtlasSearchIndexInfo;
    jobsIndex: AtlasSearchIndexInfo;
  };
}> {
  await ensureMongoConnected();
  const created: string[] = [];
  const alreadyExists: string[] = [];
  const errors: string[] = [];

  if (!isMongoConnected() || !mongoose.connection.db) {
    const current = await listAtlasSearchIndexes();
    return {
      success: false,
      created,
      alreadyExists,
      errors: ['MongoDB Atlas is not connected.'],
      indexes: { candidatesIndex: current.candidatesIndex, jobsIndex: current.jobsIndex },
    };
  }

  const ensureOne = async (colName: 'candidates' | 'jobs', spec: any) => {
    try {
      const col = mongoose.connection.db!.collection(colName);
      const existingList = await (col as any).listSearchIndexes().toArray().catch(() => []);
      const found = Array.isArray(existingList) ? existingList.find((idx: any) => idx?.name === spec.name) : null;
      if (found) {
        alreadyExists.push(`${colName}.${spec.name}`);
        return;
      }
      await (col as any).createSearchIndex(spec);
      created.push(`${colName}.${spec.name}`);
    } catch (err: any) {
      const msg = err?.message || String(err);
      if (msg.toLowerCase().includes('already defined') || msg.toLowerCase().includes('duplicate')) {
        alreadyExists.push(`${colName}.${spec.name}`);
      } else {
        errors.push(`${colName}.${spec.name}: ${msg}`);
      }
    }
  };

  await Promise.all([
    ensureOne('candidates', ATLAS_CANDIDATE_VECTOR_INDEX_SPEC),
    ensureOne('jobs', ATLAS_JOB_VECTOR_INDEX_SPEC),
  ]);

  const current = await listAtlasSearchIndexes();

  if (created.length > 0 && isMongoConnected()) {
    await (AuditLogModel as any).create({
      id: 'log_vec_idx_' + Date.now(),
      action: 'Provisioned Atlas Vector Search Indexes',
      category: 'Vector Search',
      userEmail: 'system@auraats.com',
      details: `Created indexes: ${created.join(', ')}`,
      status: errors.length > 0 ? 'Warning' : 'Success',
    }).catch(() => {});
  }

  return {
    success: errors.length === 0,
    created,
    alreadyExists,
    errors,
    indexes: {
      candidatesIndex: current.candidatesIndex,
      jobsIndex: current.jobsIndex,
    },
  };
}

/**
 * Scans MongoDB Atlas `jobs`, `candidates`, and student `users` collections and generates/persists
 * missing 384-d `embedding`, `vectorEmbedding`, and `skillsEmbedding` vectors so MongoDB Atlas is
 * always 100% vector-complete (Single Source of Truth).
 */
export async function backfillMissingAtlasEmbeddings(options?: {
  forceRegenerate?: boolean;
  includePoolSync?: boolean;
}): Promise<{
  success: boolean;
  jobsUpdated: number;
  candidatesUpdated: number;
  studentsUpdated: number;
  studentsSyncedToPool: number;
  totalJobs: number;
  totalCandidates: number;
  totalStudents: number;
}> {
  await ensureMongoConnected();
  const force = Boolean(options?.forceRegenerate);
  const includePoolSync = options?.includePoolSync !== false;

  if (!isMongoConnected()) {
    return {
      success: false,
      jobsUpdated: 0,
      candidatesUpdated: 0,
      studentsUpdated: 0,
      studentsSyncedToPool: 0,
      totalJobs: 0,
      totalCandidates: 0,
      totalStudents: 0,
    };
  }

  let jobsUpdated = 0;
  let candidatesUpdated = 0;
  let studentsUpdated = 0;
  let studentsSyncedToPool = 0;

  const [jobs, candidates, students] = await Promise.all([
    (JobModel as any).find().lean().catch(() => []),
    (CandidateModel as any).find().lean().catch(() => []),
    (UserModel as any).find({ role: 'student' }).lean().catch(() => []),
  ]);

  // 1. Jobs backfill
  for (const job of jobs) {
    const existingEmb = isValid384Vector(job.embedding) ? job.embedding : job.vectorEmbedding;
    const needsUpdate = force || !isValid384Vector(job.embedding) || !isValid384Vector(job.vectorEmbedding) || !isValid384Vector(job.skillsEmbedding);
    if (!needsUpdate) continue;

    const pair = await generateUnifiedEmbeddingPair({
      fullText: buildJobVectorText(job),
      skillsText: buildJobSkillsText(job),
      existingEmbedding: existingEmb,
      existingSkillsEmbedding: job.skillsEmbedding,
      existingModel: job.vectorModel,
      forceRegenerate: force,
    });

    await (JobModel as any).updateOne(
      { _id: job._id },
      {
        $set: {
          embedding: pair.embedding,
          vectorEmbedding: pair.vectorEmbedding,
          skillsEmbedding: pair.skillsEmbedding,
          vectorModel: pair.vectorModel,
          embeddingModelVersion: pair.embeddingModelVersion,
          vectorDimensions: 384,
        },
      }
    );
    jobsUpdated++;
  }

  // 2. Candidates & Resumes backfill
  const poolCandidateIds = new Set<string>();
  const poolCandidateEmails = new Set<string>();

  for (const cand of candidates) {
    if (!cand.appliedJobId) {
      if (cand.id) poolCandidateIds.add(String(cand.id));
      if (cand.email && !String(cand.email).endsWith('@auraats.internal')) {
        poolCandidateEmails.add(String(cand.email).toLowerCase());
      }
    }

    const existingEmb =
      isValid384Vector(cand.embedding) ? cand.embedding :
      isValid384Vector(cand.vectorEmbedding) ? cand.vectorEmbedding :
      isValid384Vector(cand.parsedResume?.vectorEmbedding) ? cand.parsedResume.vectorEmbedding :
      isValid384Vector(cand.resume?.vectorEmbedding) ? cand.resume.vectorEmbedding :
      isValid384Vector(cand.studentProfile?.vectorEmbedding) ? cand.studentProfile.vectorEmbedding :
      undefined;

    const existingModel =
      cand.vectorModel ||
      cand.parsedResume?.vectorModel ||
      cand.resume?.vectorModel ||
      cand.studentProfile?.vectorModel;

    const needsUpdate = force || !isValid384Vector(cand.embedding) || !isValid384Vector(cand.vectorEmbedding) || !isValid384Vector(cand.skillsEmbedding);
    if (!needsUpdate) continue;

    const pair = await generateUnifiedEmbeddingPair({
      fullText: buildCandidateVectorText(cand),
      skillsText: buildCandidateSkillsText(cand),
      existingEmbedding: existingEmb,
      existingSkillsEmbedding: cand.skillsEmbedding,
      existingModel,
      forceRegenerate: force,
    });

    await (CandidateModel as any).updateOne(
      { _id: cand._id },
      {
        $set: {
          embedding: pair.embedding,
          vectorEmbedding: pair.vectorEmbedding,
          skillsEmbedding: pair.skillsEmbedding,
          vectorModel: pair.vectorModel,
          embeddingModelVersion: pair.embeddingModelVersion,
          vectorDimensions: 384,
        },
      }
    );
    candidatesUpdated++;
  }

  // 3. Student Users backfill + ensure pool Candidate doc exists
  for (const user of students) {
    const prof = user.studentProfile || {};
    const existingEmb =
      isValid384Vector(user.embedding) ? user.embedding :
      isValid384Vector(user.vectorEmbedding) ? user.vectorEmbedding :
      isValid384Vector(prof.vectorEmbedding) ? prof.vectorEmbedding :
      isValid384Vector(prof.resume?.vectorEmbedding) ? prof.resume.vectorEmbedding :
      undefined;

    const existingSkillsEmb =
      isValid384Vector(user.skillsEmbedding) ? user.skillsEmbedding :
      isValid384Vector(prof.skillsEmbedding) ? prof.skillsEmbedding :
      undefined;

    const existingModel = user.vectorModel || prof.vectorModel || prof.resume?.vectorModel;

    const needsUserVec =
      force ||
      !isValid384Vector(user.embedding) ||
      !isValid384Vector(user.skillsEmbedding) ||
      !isValid384Vector(prof.vectorEmbedding);

    let finalPair: UnifiedEmbeddingResult | null = null;

    if (needsUserVec) {
      finalPair = await generateUnifiedEmbeddingPair({
        fullText: buildStudentProfileVectorText(user),
        skillsText: buildStudentSkillsText(user),
        existingEmbedding: existingEmb,
        existingSkillsEmbedding: existingSkillsEmb,
        existingModel,
        forceRegenerate: force,
      });

      const updatedProfile = {
        ...prof,
        vectorEmbedding: finalPair.vectorEmbedding,
        skillsEmbedding: finalPair.skillsEmbedding,
        vectorModel: finalPair.vectorModel,
      };

      await (UserModel as any).updateOne(
        { _id: user._id },
        {
          $set: {
            embedding: finalPair.embedding,
            vectorEmbedding: finalPair.vectorEmbedding,
            skillsEmbedding: finalPair.skillsEmbedding,
            vectorModel: finalPair.vectorModel,
            embeddingModelVersion: finalPair.embeddingModelVersion,
            vectorDimensions: 384,
            studentProfile: updatedProfile,
          },
        }
      );
      studentsUpdated++;
    } else {
      finalPair = {
        embedding: existingEmb as number[],
        vectorEmbedding: existingEmb as number[],
        skillsEmbedding: existingSkillsEmb as number[],
        vectorModel: existingModel || 'Xenova/all-MiniLM-L6-v2',
        embeddingModelVersion: user.embeddingModelVersion || 'v1.0-minilm-l6-quantized',
        vectorDimensions: 384,
        isNeural: isNeuralModelName(existingModel),
      };
    }

    if (includePoolSync) {
      const cleanEmail = String(user.email || '').toLowerCase();
      const hasPoolRecord = poolCandidateIds.has(String(user.id)) || (cleanEmail && poolCandidateEmails.has(cleanEmail));
      const hasEnoughInfo = Boolean(
        prof.resume ||
        (Array.isArray(prof.skills) && prof.skills.length > 0) ||
        prof.headline ||
        prof.desiredRole ||
        user.name
      );

      if (!hasPoolRecord && hasEnoughInfo && finalPair) {
        const mergedSkills = Array.from(
          new Set([
            ...(Array.isArray(prof.skills) ? prof.skills : []),
            ...(prof.resume?.extractedSkills?.technical || []),
            ...(prof.resume?.extractedSkills?.tools || []),
          ])
        );
        await (CandidateModel as any).findOneAndUpdate(
          { id: user.id, $or: [{ appliedJobId: { $exists: false } }, { appliedJobId: null }, { appliedJobId: '' }] },
          {
            $set: {
              id: user.id,
              tenantId: user.tenantId || 'tenant_default',
              fullName: user.name || 'Student Candidate',
              name: user.name || 'Student Candidate',
              email: user.email,
              avatar: user.avatar,
              avatarUrl: user.avatar,
              title: prof.headline || prof.desiredRole || 'Student / Job Seeker',
              headline: prof.headline || prof.desiredRole || 'Student / Job Seeker',
              location: prof.location || '',
              workStatus: prof.workStatus || 'open_to_work',
              currentCompany: prof.currentCompany || '',
              totalExperienceYears: Number(prof.experienceYears) || 0,
              experienceYears: Number(prof.experienceYears) || 0,
              atsHealthScore: prof.resume?.atsHealthScore || (mergedSkills.length > 0 ? 82 : 70),
              skills: mergedSkills,
              studentProfile: {
                ...prof,
                vectorEmbedding: finalPair.vectorEmbedding,
                skillsEmbedding: finalPair.skillsEmbedding,
                vectorModel: finalPair.vectorModel,
              },
              parsedResume: prof.resume || undefined,
              resume: prof.resume || undefined,
              embedding: finalPair.embedding,
              vectorEmbedding: finalPair.vectorEmbedding,
              skillsEmbedding: finalPair.skillsEmbedding,
              vectorModel: finalPair.vectorModel,
              embeddingModelVersion: finalPair.embeddingModelVersion,
              vectorDimensions: 384,
            },
          },
          { upsert: true }
        ).catch(() => {});
        studentsSyncedToPool++;
      }
    }
  }

  return {
    success: true,
    jobsUpdated,
    candidatesUpdated,
    studentsUpdated,
    studentsSyncedToPool,
    totalJobs: jobs.length,
    totalCandidates: candidates.length,
    totalStudents: students.length,
  };
}

function tokenizeKeywords(text: string): string[] {
  return Array.from(
    new Set(
      String(text || '')
        .toLowerCase()
        .replace(/[^a-z0-9#+.]/g, ' ')
        .split(/\s+/)
        .filter((t) => t.length > 1)
    )
  );
}

/**
 * Executes native MongoDB Atlas `$vectorSearch` on `candidates` (`candidate_vector_index`)
 * with automatic space-aware mathematical cosine fallback if Atlas Search index is building or unavailable.
 */
export async function searchCandidatesWithAtlasVector(params: {
  queryText: string;
  queryVector?: number[];
  queryModel?: string;
  limit?: number;
  filter?: Record<string, any> | null;
  vectorPath?: 'embedding' | 'skillsEmbedding';
  fallbackPool?: any[];
}): Promise<{
  success: boolean;
  source: string;
  atlas_connected: boolean;
  atlas_index_active: boolean;
  indexName: string;
  vectorPath: string;
  queryModel: string;
  query_vector_preview: number[];
  pipeline: any[];
  count: number;
  total_candidates: number;
  candidates: any[];
  results: any[];
}> {
  await ensureMongoConnected();
  const resolvedQuery = (params.queryText || '').trim() || 'Senior Full-Stack Software Engineer';
  const resolvedLimit = Math.max(1, Math.min(50, Number(params.limit) || 10));
  const vectorPath = params.vectorPath === 'skillsEmbedding' ? 'skillsEmbedding' : 'embedding';

  const hasClientQueryVec = isValid384Vector(params.queryVector);
  const queryPair = await generateUnifiedEmbeddingPair({
    fullText: resolvedQuery,
    skillsText: resolvedQuery,
    existingEmbedding: hasClientQueryVec ? params.queryVector : undefined,
    existingModel: hasClientQueryVec ? (params.queryModel || 'Xenova/all-MiniLM-L6-v2') : undefined,
  });

  const activeQueryVec = vectorPath === 'skillsEmbedding' && !hasClientQueryVec
    ? queryPair.skillsEmbedding
    : queryPair.embedding;

  // Also compute hash projection vector for space-safe comparison with hash-fallback records
  const queryHashVec = generateDeterministic384Vector(resolvedQuery);

  // Sanitize optional Atlas pre-filter (strip empty/zero-unhelpful predicates cleanly)
  let cleanFilter: Record<string, any> | undefined = undefined;
  if (params.filter && typeof params.filter === 'object') {
    const candidateFilter: Record<string, any> = {};
    if (params.filter.totalExperienceYears?.$gte > 0) {
      candidateFilter.totalExperienceYears = { $gte: Number(params.filter.totalExperienceYears.$gte) };
    } else if (typeof params.filter.totalExperienceYears === 'number' && params.filter.totalExperienceYears > 0) {
      candidateFilter.totalExperienceYears = { $gte: params.filter.totalExperienceYears };
    }
    if (params.filter.workStatus) {
      candidateFilter.workStatus = params.filter.workStatus;
    }
    if (params.filter.status) {
      candidateFilter.status = params.filter.status;
    }
    if (Object.keys(candidateFilter).length > 0) {
      cleanFilter = candidateFilter;
    }
  }

  const pipeline: any[] = [
    {
      $vectorSearch: {
        index: ATLAS_CANDIDATE_VECTOR_INDEX_SPEC.name,
        path: vectorPath,
        queryVector: activeQueryVec,
        numCandidates: Math.max(resolvedLimit * 10, 60),
        limit: resolvedLimit,
        ...(cleanFilter ? { filter: cleanFilter } : {}),
      },
    },
    {
      $project: {
        _id: 0,
        id: 1,
        fullName: 1,
        name: 1,
        title: 1,
        headline: 1,
        email: 1,
        skills: 1,
        atsHealthScore: 1,
        totalExperienceYears: 1,
        experienceYears: 1,
        workStatus: 1,
        vectorModel: 1,
        embeddingModelVersion: 1,
        vectorScore: { $meta: 'vectorSearchScore' },
      },
    },
  ];

  const redactedPipeline = [
    {
      $vectorSearch: {
        ...pipeline[0].$vectorSearch,
        queryVector: `[...384 floats: ${activeQueryVec.slice(0, 4).map((n) => n.toFixed(4)).join(', ')}...]`,
      },
    },
    pipeline[1],
  ];

  const mongoConnected = isMongoConnected();
  let atlasIndexActive = false;
  let source = 'mongodb_atlas_cosine_fallback';
  let atlasResults: any[] = [];

  if (mongoConnected) {
    try {
      const idxStatus = await listAtlasSearchIndexes();
      atlasIndexActive = idxStatus.candidatesIndex.queryable;

      if (atlasIndexActive) {
        const docs = await (CandidateModel as any).collection.aggregate(pipeline).toArray();
        if (Array.isArray(docs) && docs.length > 0) {
          atlasResults = docs.map((d: any) => ({
            id: d.id,
            fullName: d.fullName || d.name || 'Candidate',
            title: d.title || d.headline || 'Software Engineer',
            email: d.email || '',
            skills: Array.isArray(d.skills) ? d.skills : [],
            atsHealthScore: d.atsHealthScore || 82,
            totalExperienceYears: d.totalExperienceYears ?? d.experienceYears ?? 0,
            workStatus: d.workStatus || 'open_to_work',
            vectorModel: d.vectorModel || 'sentence-transformers/all-MiniLM-L6-v2',
            vectorScore: Number((d.vectorScore || 0).toFixed(4)),
            score: Number((d.vectorScore || 0).toFixed(4)),
          }));
          source = 'mongodb_atlas_vectorSearch';
        }
      }
    } catch {
      atlasIndexActive = false;
    }
  }

  // Deduplicated fallback / space-safe hybrid scorer across all live Atlas candidate records
  let poolDocs: any[] = Array.isArray(params.fallbackPool) ? params.fallbackPool : [];
  if (mongoConnected && poolDocs.length === 0) {
    poolDocs = await (CandidateModel as any).find().lean().catch(() => []);
  }

  const deduped = new Map<string, any>();
  for (const c of poolDocs) {
    if (!c || (!c.id && !c.email && !c.fullName && !c.name)) continue;
    const minExp = cleanFilter?.totalExperienceYears?.$gte ?? 0;
    const candExp = Number(c.totalExperienceYears ?? c.experienceYears ?? c.studentProfile?.experienceYears ?? 0);
    if (minExp > 0 && candExp < minExp) continue;
    if (cleanFilter?.workStatus && (c.workStatus || c.studentProfile?.workStatus || 'open_to_work') !== cleanFilter.workStatus) {
      continue;
    }

    const key = c.email && !String(c.email).endsWith('@auraats.internal')
      ? `email:${String(c.email).toLowerCase()}`
      : `id:${c.id || String(c._id)}`;

    if (!deduped.has(key)) {
      deduped.set(key, c);
    }
  }

  if (atlasResults.length > 0) {
    return {
      success: true,
      source,
      atlas_connected: mongoConnected,
      atlas_index_active: atlasIndexActive,
      indexName: ATLAS_CANDIDATE_VECTOR_INDEX_SPEC.name,
      vectorPath,
      queryModel: queryPair.vectorModel,
      query_vector_preview: activeQueryVec.slice(0, 8),
      pipeline: redactedPipeline,
      count: atlasResults.length,
      total_candidates: deduped.size || atlasResults.length,
      candidates: atlasResults,
      results: atlasResults,
    };
  }

  const queryTokens = new Set(tokenizeKeywords(resolvedQuery));
  const ranked = Array.from(deduped.values())
    .map((c) => {
      const skills: string[] = Array.from(
        new Set([
          ...(Array.isArray(c.skills) ? c.skills : []),
          ...(Array.isArray(c.studentProfile?.skills) ? c.studentProfile.skills : []),
          ...(Array.isArray(c.parsedResume?.extractedSkills?.technical) ? c.parsedResume.extractedSkills.technical : []),
        ])
      );

      const storedVec = vectorPath === 'skillsEmbedding'
        ? (isValid384Vector(c.skillsEmbedding) ? c.skillsEmbedding : undefined)
        : (isValid384Vector(c.embedding) ? c.embedding : isValid384Vector(c.vectorEmbedding) ? c.vectorEmbedding : undefined);

      const candNeural = isNeuralModelName(c.vectorModel);
      const sameSpace = Boolean(storedVec && (queryPair.isNeural === candNeural));

      let docCos = 0;
      if (sameSpace && storedVec) {
        docCos = computeCosineSimilaritySafe(activeQueryVec, storedVec);
      } else {
        // Use matching deterministic projection of stored text so scores are accurate and never corrupted by mixed spaces
        const fallbackDocVec = generateDeterministic384Vector(
          vectorPath === 'skillsEmbedding' ? buildCandidateSkillsText(c) : buildCandidateVectorText(c)
        );
        docCos = computeCosineSimilaritySafe(queryHashVec, fallbackDocVec);
      }

      const skillOverlap = skills.filter((s) =>
        queryTokens.has(s.toLowerCase()) ||
        s.toLowerCase().split(/\s+/).some((tok) => queryTokens.has(tok))
      ).length;
      const lexicalScore = queryTokens.size > 0
        ? Math.min(1, skillOverlap / Math.max(1, Math.min(5, queryTokens.size)))
        : 0;

      const combined = Number((docCos * 0.65 + lexicalScore * 0.35).toFixed(4));

      return {
        id: c.id || String(c._id || ''),
        fullName: c.fullName || c.name || 'Candidate',
        title: c.title || c.headline || c.studentProfile?.headline || 'Software Engineer',
        email: c.email || '',
        skills,
        atsHealthScore: c.atsHealthScore || c.parsedResume?.atsHealthScore || 82,
        totalExperienceYears: Number(c.totalExperienceYears ?? c.experienceYears ?? c.studentProfile?.experienceYears ?? 0),
        workStatus: c.workStatus || c.studentProfile?.workStatus || 'open_to_work',
        vectorModel: c.vectorModel || 'deterministic-harmonic-hash-384',
        hasStoredEmbedding: isValid384Vector(c.embedding || c.vectorEmbedding),
        hasStoredSkillsEmbedding: isValid384Vector(c.skillsEmbedding),
        vectorScore: docCos,
        lexicalScore: Number(lexicalScore.toFixed(4)),
        score: combined,
      };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, resolvedLimit);

  return {
    success: true,
    source: mongoConnected ? 'mongodb_atlas_cosine_fallback' : 'in_memory_cosine_fallback',
    atlas_connected: mongoConnected,
    atlas_index_active: atlasIndexActive,
    indexName: ATLAS_CANDIDATE_VECTOR_INDEX_SPEC.name,
    vectorPath,
    queryModel: queryPair.vectorModel,
    query_vector_preview: activeQueryVec.slice(0, 8),
    pipeline: redactedPipeline,
    count: ranked.length,
    total_candidates: deduped.size,
    candidates: ranked,
    results: ranked,
  };
}

/**
 * Executes native MongoDB Atlas `$vectorSearch` on `jobs` (`job_vector_index`)
 * allowing Students or Queries to semantically discover matching Jobs.
 */
export async function searchJobsWithAtlasVector(params: {
  queryText?: string;
  candidateId?: string;
  queryVector?: number[];
  queryModel?: string;
  limit?: number;
  filter?: Record<string, any> | null;
  vectorPath?: 'embedding' | 'skillsEmbedding';
  fallbackJobs?: any[];
}): Promise<{
  success: boolean;
  source: string;
  atlas_connected: boolean;
  atlas_index_active: boolean;
  indexName: string;
  vectorPath: string;
  queryTextUsed: string;
  queryModel: string;
  query_vector_preview: number[];
  pipeline: any[];
  count: number;
  total_jobs: number;
  jobs: any[];
}> {
  await ensureMongoConnected();
  const mongoConnected = isMongoConnected();
  const resolvedLimit = Math.max(1, Math.min(50, Number(params.limit) || 10));
  const vectorPath = params.vectorPath === 'skillsEmbedding' ? 'skillsEmbedding' : 'embedding';

  let resolvedQuery = (params.queryText || '').trim();
  let suppliedVec = isValid384Vector(params.queryVector) ? params.queryVector : undefined;
  let suppliedModel = params.queryModel;

  // If candidateId is supplied, hydrate query from their stored MongoDB Atlas profile/resume
  if (params.candidateId && mongoConnected) {
    const [cand, user] = await Promise.all([
      (CandidateModel as any).findOne({ id: params.candidateId }).lean().catch(() => null),
      (UserModel as any).findOne({ id: params.candidateId }).lean().catch(() => null),
    ]);
    const targetObj = cand || (user ? { ...user, studentProfile: user.studentProfile } : null);
    if (targetObj) {
      if (!resolvedQuery) {
        resolvedQuery = vectorPath === 'skillsEmbedding'
          ? buildCandidateSkillsText(targetObj)
          : buildCandidateVectorText(targetObj);
      }
      if (!suppliedVec) {
        const candidateVec = vectorPath === 'skillsEmbedding'
          ? targetObj.skillsEmbedding
          : (targetObj.embedding || targetObj.vectorEmbedding);
        if (isValid384Vector(candidateVec)) {
          suppliedVec = candidateVec;
          suppliedModel = targetObj.vectorModel;
        }
      }
    }
  }

  if (!resolvedQuery) {
    resolvedQuery = 'Full-Stack React TypeScript Node.js MongoDB Engineer';
  }

  const queryPair = await generateUnifiedEmbeddingPair({
    fullText: resolvedQuery,
    skillsText: resolvedQuery,
    existingEmbedding: suppliedVec,
    existingModel: suppliedModel,
  });

  const activeQueryVec = vectorPath === 'skillsEmbedding' && !suppliedVec
    ? queryPair.skillsEmbedding
    : queryPair.embedding;
  const queryHashVec = generateDeterministic384Vector(resolvedQuery);

  let cleanFilter: Record<string, any> | undefined = undefined;
  if (params.filter && typeof params.filter === 'object') {
    const jf: Record<string, any> = {};
    if (params.filter.status) jf.status = params.filter.status;
    if (params.filter.experienceLevel) jf.experienceLevel = params.filter.experienceLevel;
    if (params.filter.locationType) jf.locationType = params.filter.locationType;
    if (Object.keys(jf).length > 0) cleanFilter = jf;
  }

  const pipeline: any[] = [
    {
      $vectorSearch: {
        index: ATLAS_JOB_VECTOR_INDEX_SPEC.name,
        path: vectorPath,
        queryVector: activeQueryVec,
        numCandidates: Math.max(resolvedLimit * 10, 40),
        limit: resolvedLimit,
        ...(cleanFilter ? { filter: cleanFilter } : {}),
      },
    },
    {
      $project: {
        _id: 0,
        id: 1,
        title: 1,
        companyName: 1,
        department: 1,
        location: 1,
        locationType: 1,
        experienceLevel: 1,
        minExperienceYears: 1,
        requiredSkills: 1,
        status: 1,
        vectorModel: 1,
        vectorScore: { $meta: 'vectorSearchScore' },
      },
    },
  ];

  const redactedPipeline = [
    {
      $vectorSearch: {
        ...pipeline[0].$vectorSearch,
        queryVector: `[...384 floats: ${activeQueryVec.slice(0, 4).map((n) => n.toFixed(4)).join(', ')}...]`,
      },
    },
    pipeline[1],
  ];

  let atlasIndexActive = false;
  let jobsList: any[] = Array.isArray(params.fallbackJobs) ? params.fallbackJobs : [];
  if (mongoConnected && jobsList.length === 0) {
    jobsList = await (JobModel as any).find().lean().catch(() => []);
  }

  if (mongoConnected) {
    try {
      const idxStatus = await listAtlasSearchIndexes();
      atlasIndexActive = idxStatus.jobsIndex.queryable;
      if (atlasIndexActive) {
        const docs = await (JobModel as any).collection.aggregate(pipeline).toArray();
        if (Array.isArray(docs) && docs.length > 0) {
          return {
            success: true,
            source: 'mongodb_atlas_vectorSearch',
            atlas_connected: true,
            atlas_index_active: true,
            indexName: ATLAS_JOB_VECTOR_INDEX_SPEC.name,
            vectorPath,
            queryTextUsed: resolvedQuery.slice(0, 220),
            queryModel: queryPair.vectorModel,
            query_vector_preview: activeQueryVec.slice(0, 8),
            pipeline: redactedPipeline,
            count: docs.length,
            total_jobs: jobsList.length || docs.length,
            jobs: docs.map((d: any) => ({
              ...d,
              vectorScore: Number((d.vectorScore || 0).toFixed(4)),
              score: Number((d.vectorScore || 0).toFixed(4)),
            })),
          };
        }
      }
    } catch {
      atlasIndexActive = false;
    }
  }

  const queryTokens = new Set(tokenizeKeywords(resolvedQuery));
  const filteredJobs = jobsList.filter((j) => {
    if (!j) return false;
    if (cleanFilter?.status && j.status !== cleanFilter.status) return false;
    if (cleanFilter?.experienceLevel && j.experienceLevel !== cleanFilter.experienceLevel) return false;
    if (cleanFilter?.locationType && j.locationType !== cleanFilter.locationType) return false;
    return true;
  });

  const ranked = filteredJobs
    .map((j) => {
      const reqSkills: string[] = Array.isArray(j.requiredSkills) ? j.requiredSkills : [];
      const storedVec = vectorPath === 'skillsEmbedding'
        ? (isValid384Vector(j.skillsEmbedding) ? j.skillsEmbedding : undefined)
        : (isValid384Vector(j.embedding) ? j.embedding : isValid384Vector(j.vectorEmbedding) ? j.vectorEmbedding : undefined);

      const jobNeural = isNeuralModelName(j.vectorModel);
      const sameSpace = Boolean(storedVec && queryPair.isNeural === jobNeural);

      let vecCos = 0;
      if (sameSpace && storedVec) {
        vecCos = computeCosineSimilaritySafe(activeQueryVec, storedVec);
      } else {
        const proj = generateDeterministic384Vector(
          vectorPath === 'skillsEmbedding' ? buildJobSkillsText(j) : buildJobVectorText(j)
        );
        vecCos = computeCosineSimilaritySafe(queryHashVec, proj);
      }

      const overlap = reqSkills.filter((s) =>
        queryTokens.has(s.toLowerCase()) ||
        s.toLowerCase().split(/\s+/).some((tok) => queryTokens.has(tok))
      ).length;
      const lexicalScore = reqSkills.length > 0 ? Math.min(1, overlap / reqSkills.length) : 0;
      const combined = Number((vecCos * 0.6 + lexicalScore * 0.4).toFixed(4));

      return {
        id: j.id,
        title: j.title,
        companyName: j.companyName,
        department: j.department,
        location: j.location,
        locationType: j.locationType,
        experienceLevel: j.experienceLevel,
        minExperienceYears: j.minExperienceYears,
        requiredSkills: reqSkills,
        status: j.status,
        vectorModel: j.vectorModel || 'deterministic-harmonic-hash-384',
        hasStoredEmbedding: isValid384Vector(j.embedding || j.vectorEmbedding),
        hasStoredSkillsEmbedding: isValid384Vector(j.skillsEmbedding),
        vectorScore: vecCos,
        lexicalScore: Number(lexicalScore.toFixed(4)),
        score: combined,
      };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, resolvedLimit);

  return {
    success: true,
    source: mongoConnected ? 'mongodb_atlas_cosine_fallback' : 'in_memory_cosine_fallback',
    atlas_connected: mongoConnected,
    atlas_index_active: atlasIndexActive,
    indexName: ATLAS_JOB_VECTOR_INDEX_SPEC.name,
    vectorPath,
    queryTextUsed: resolvedQuery.slice(0, 220),
    queryModel: queryPair.vectorModel,
    query_vector_preview: activeQueryVec.slice(0, 8),
    pipeline: redactedPipeline,
    count: ranked.length,
    total_jobs: filteredJobs.length,
    jobs: ranked,
  };
}

/**
 * Compares a specific Job's stored Atlas vectors against a specific Candidate/Student's stored Atlas vectors
 */
export async function compareJobAndCandidateVectors(params: {
  jobId: string;
  candidateId: string;
}) {
  await ensureMongoConnected();
  if (!isMongoConnected()) {
    throw new Error('MongoDB Atlas is currently disconnected.');
  }

  const [job, cand, user] = await Promise.all([
    (JobModel as any).findOne({ id: params.jobId }).lean().catch(() => null),
    (CandidateModel as any).findOne({ id: params.candidateId }).lean().catch(() => null),
    (UserModel as any).findOne({ id: params.candidateId }).lean().catch(() => null),
  ]);

  if (!job) throw new Error(`Job "${params.jobId}" not found in MongoDB Atlas.`);
  const candidateDoc = cand || (user ? {
    id: user.id,
    fullName: user.name,
    email: user.email,
    title: user.studentProfile?.headline || user.studentProfile?.desiredRole || 'Student',
    skills: user.studentProfile?.skills || [],
    studentProfile: user.studentProfile,
    parsedResume: user.studentProfile?.resume || null,
    embedding: user.embedding,
    skillsEmbedding: user.skillsEmbedding,
    vectorModel: user.vectorModel,
  } : null);

  if (!candidateDoc) {
    throw new Error(`Candidate/Student "${params.candidateId}" not found in MongoDB Atlas.`);
  }

  // Ensure both have persisted vectors
  const jobPair = await generateUnifiedEmbeddingPair({
    fullText: buildJobVectorText(job),
    skillsText: buildJobSkillsText(job),
    existingEmbedding: job.embedding || job.vectorEmbedding,
    existingSkillsEmbedding: job.skillsEmbedding,
    existingModel: job.vectorModel,
  });

  const candPair = await generateUnifiedEmbeddingPair({
    fullText: buildCandidateVectorText(candidateDoc),
    skillsText: buildCandidateSkillsText(candidateDoc),
    existingEmbedding: candidateDoc.embedding || candidateDoc.vectorEmbedding,
    existingSkillsEmbedding: candidateDoc.skillsEmbedding,
    existingModel: candidateDoc.vectorModel,
  });

  const sameDocSpace = jobPair.isNeural === candPair.isNeural;
  const docCosine = sameDocSpace
    ? computeCosineSimilaritySafe(jobPair.embedding, candPair.embedding)
    : computeCosineSimilaritySafe(
        generateDeterministic384Vector(buildJobVectorText(job)),
        generateDeterministic384Vector(buildCandidateVectorText(candidateDoc))
      );

  const skillsCosine = computeCosineSimilaritySafe(
    generateDeterministic384Vector(buildJobSkillsText(job)),
    generateDeterministic384Vector(buildCandidateSkillsText(candidateDoc))
  );

  const jobSkills = (Array.isArray(job.requiredSkills) ? job.requiredSkills : []).map((s: string) => s.toLowerCase());
  const candSkills = new Set(
    [
      ...(Array.isArray(candidateDoc.skills) ? candidateDoc.skills : []),
      ...(Array.isArray(candidateDoc.studentProfile?.skills) ? candidateDoc.studentProfile.skills : []),
    ].map((s: string) => String(s).toLowerCase())
  );
  const matchedSkills = jobSkills.filter((s: string) => candSkills.has(s));
  const skillOverlapRatio = jobSkills.length > 0 ? matchedSkills.length / jobSkills.length : 0;

  const semanticPercentage = Math.round((docCosine * 0.45 + skillsCosine * 0.3 + skillOverlapRatio * 0.25) * 100);

  return {
    success: true,
    job: {
      id: job.id,
      title: job.title,
      companyName: job.companyName,
      vectorModel: jobPair.vectorModel,
      dimensions: 384,
      embeddingPreview: jobPair.embedding.slice(0, 8),
      skillsEmbeddingPreview: jobPair.skillsEmbedding.slice(0, 8),
    },
    candidate: {
      id: candidateDoc.id,
      fullName: candidateDoc.fullName || candidateDoc.name,
      title: candidateDoc.title || candidateDoc.headline,
      vectorModel: candPair.vectorModel,
      dimensions: 384,
      embeddingPreview: candPair.embedding.slice(0, 8),
      skillsEmbeddingPreview: candPair.skillsEmbedding.slice(0, 8),
    },
    metrics: {
      vectorSpaceParity: sameDocSpace ? 'Aligned' : 'Cross-Model Calibrated',
      documentCosine: docCosine,
      skillsCosine: skillsCosine,
      lexicalSkillOverlap: Number(skillOverlapRatio.toFixed(4)),
      matchedSkillsCount: matchedSkills.length,
      requiredSkillsCount: jobSkills.length,
      combinedSemanticMatchPct: Math.min(100, semanticPercentage),
    },
  };
}

/**
 * Returns live MongoDB Atlas Vector Search coverage statistics, index statuses,
 * model distribution, and redacted sample 384-d vectors across Jobs, Candidates/Resumes, and Students.
 */
export async function getAtlasVectorHealthStats() {
  await ensureMongoConnected();
  const connected = isMongoConnected();

  if (!connected) {
    return {
      success: true,
      mongodbAtlasConnected: false,
      database: 'disconnected',
      indexes: {
        supported: false,
        candidatesIndex: { collection: 'candidates', name: ATLAS_CANDIDATE_VECTOR_INDEX_SPEC.name, exists: false, status: 'DISCONNECTED', queryable: false },
        jobsIndex: { collection: 'jobs', name: ATLAS_JOB_VECTOR_INDEX_SPEC.name, exists: false, status: 'DISCONNECTED', queryable: false },
      },
      coverage: {
        jobs: { total: 0, withEmbedding: 0, withSkillsEmbedding: 0, pct: 0 },
        candidates: { total: 0, withEmbedding: 0, withSkillsEmbedding: 0, pct: 0 },
        students: { total: 0, withEmbedding: 0, withSkillsEmbedding: 0, pct: 0 },
      },
      modelBreakdown: {},
      sampleVectors: { jobs: [], candidates: [], students: [] },
    };
  }

  const [jobs, candidates, students, indexInfo] = await Promise.all([
    (JobModel as any).find().lean().catch(() => []),
    (CandidateModel as any).find().lean().catch(() => []),
    (UserModel as any).find({ role: 'student' }).select('-password').lean().catch(() => []),
    listAtlasSearchIndexes(),
  ]);

  const modelBreakdown: Record<string, number> = {};
  const countModel = (m?: string) => {
    const key = (m || 'untagged').trim();
    modelBreakdown[key] = (modelBreakdown[key] || 0) + 1;
  };

  let jobsWithEmb = 0;
  let jobsWithSkillsEmb = 0;
  for (const j of jobs) {
    if (isValid384Vector(j.embedding || j.vectorEmbedding)) {
      jobsWithEmb++;
      countModel(j.vectorModel);
    }
    if (isValid384Vector(j.skillsEmbedding)) jobsWithSkillsEmb++;
  }

  let candsWithEmb = 0;
  let candsWithSkillsEmb = 0;
  for (const c of candidates) {
    if (isValid384Vector(c.embedding || c.vectorEmbedding)) {
      candsWithEmb++;
      countModel(c.vectorModel);
    }
    if (isValid384Vector(c.skillsEmbedding)) candsWithSkillsEmb++;
  }

  let studsWithEmb = 0;
  let studsWithSkillsEmb = 0;
  for (const u of students) {
    const emb = u.embedding || u.vectorEmbedding || u.studentProfile?.vectorEmbedding;
    const skEmb = u.skillsEmbedding || u.studentProfile?.skillsEmbedding;
    if (isValid384Vector(emb)) studsWithEmb++;
    if (isValid384Vector(skEmb)) studsWithSkillsEmb++;
  }

  const sampleJobs = jobs.slice(0, 4).map((j: any) => {
    const vec = j.embedding || j.vectorEmbedding;
    return {
      id: j.id,
      title: j.title,
      companyName: j.companyName,
      vectorModel: j.vectorModel || 'untagged',
      dimensions: Array.isArray(vec) ? vec.length : 0,
      hasSkillsEmbedding: isValid384Vector(j.skillsEmbedding),
      embeddingHead: Array.isArray(vec) ? vec.slice(0, 5).map((n: number) => Number(n.toFixed(4))) : [],
    };
  });

  const sampleCandidates = candidates.slice(0, 5).map((c: any) => {
    const vec = c.embedding || c.vectorEmbedding;
    return {
      id: c.id,
      fullName: c.fullName || c.name || 'Candidate',
      title: c.title || c.headline || 'Candidate',
      isApplicantEntry: Boolean(c.appliedJobId),
      vectorModel: c.vectorModel || 'untagged',
      dimensions: Array.isArray(vec) ? vec.length : 0,
      hasSkillsEmbedding: isValid384Vector(c.skillsEmbedding),
      embeddingHead: Array.isArray(vec) ? vec.slice(0, 5).map((n: number) => Number(n.toFixed(4))) : [],
    };
  });

  const sampleStudents = students.slice(0, 4).map((u: any) => {
    const vec = u.embedding || u.vectorEmbedding || u.studentProfile?.vectorEmbedding;
    return {
      id: u.id,
      name: u.name,
      email: u.email,
      vectorModel: u.vectorModel || u.studentProfile?.vectorModel || 'untagged',
      dimensions: Array.isArray(vec) ? vec.length : 0,
      hasSkillsEmbedding: isValid384Vector(u.skillsEmbedding || u.studentProfile?.skillsEmbedding),
      embeddingHead: Array.isArray(vec) ? vec.slice(0, 5).map((n: number) => Number(n.toFixed(4))) : [],
    };
  });

  return {
    success: true,
    mongodbAtlasConnected: true,
    database: mongoose.connection.name || 'ats_parsing_db',
    indexes: indexInfo,
    coverage: {
      jobs: {
        total: jobs.length,
        withEmbedding: jobsWithEmb,
        withSkillsEmbedding: jobsWithSkillsEmb,
        pct: jobs.length > 0 ? Math.round((jobsWithEmb / jobs.length) * 100) : 100,
      },
      candidates: {
        total: candidates.length,
        withEmbedding: candsWithEmb,
        withSkillsEmbedding: candsWithSkillsEmb,
        pct: candidates.length > 0 ? Math.round((candsWithEmb / candidates.length) * 100) : 100,
      },
      students: {
        total: students.length,
        withEmbedding: studsWithEmb,
        withSkillsEmbedding: studsWithSkillsEmb,
        pct: students.length > 0 ? Math.round((studsWithEmb / students.length) * 100) : 100,
      },
    },
    modelBreakdown,
    sampleVectors: {
      jobs: sampleJobs,
      candidates: sampleCandidates,
      students: sampleStudents,
    },
  };
}
