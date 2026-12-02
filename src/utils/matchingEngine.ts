import {
  Job,
  ParsedResume,
  StudentProfile,
  SkillGapAnalysis,
  GapAreaDiagnostic,
  BridgeActionItem,
  Education,
  WorkExperience,
  Project,
  Certification,
} from '../types';
import { isSkillMatch, extractCanonicalSkillsFromText } from './skillNormalizer';
import { calculateCosineSimilarity, areVectorsCompatible } from './clientEmbedding';

export interface CalibratedMatchBreakdown {
  overallScore: number;
  keywordScore: number;
  semanticScore: number;
  experienceScore: number;
  matchedRequiredSkills: string[];
  missingRequiredSkills: string[];
  matchedNiceSkills: string[];
  missingNiceSkills: string[];
  vectorSpaceStatus: 'compatible_neural' | 'compatible_hash' | 'vector_space_mismatch' | 'no_vectors';
}

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'are', 'was', 'were', 'will', 'have', 'has',
  'had', 'your', 'you', 'our', 'their', 'they', 'into', 'about', 'using', 'work', 'working', 'team',
  'role', 'job', 'position', 'candidate', 'must', 'should', 'able', 'good', 'strong', 'experience',
  'years', 'year', 'knowledge', 'skills', 'skill', 'ability', 'including', 'such', 'across', 'within',
  'also', 'both', 'more', 'most', 'very', 'well', 'high', 'level', 'full', 'time', 'part', 'based',
]);

function tokenizeMeaningful(text: string): string[] {
  return (text || '')
    .toLowerCase()
    .replace(/[^a-z0-9#+.]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !STOP_WORDS.has(w));
}

/**
 * Multi-field textual & bigram semantic similarity fallback when compatible 384-d neural embeddings
 * are unavailable on either job or candidate profile. Never clones keywordMatchScore.
 */
function computeContextualSimilarity(jobText: string, candidateText: string): number {
  const jobTokens = tokenizeMeaningful(jobText);
  const candTokens = tokenizeMeaningful(candidateText);
  if (jobTokens.length === 0 || candTokens.length === 0) return 0;

  const jobTf = new Map<string, number>();
  const candTf = new Map<string, number>();

  for (const t of jobTokens) jobTf.set(t, (jobTf.get(t) || 0) + 1);
  for (const t of candTokens) candTf.set(t, (candTf.get(t) || 0) + 1);

  // Add 2-word phrase bigrams for multi-word domain terms (e.g. "machine learning", "rest api")
  for (let i = 0; i < jobTokens.length - 1; i++) {
    const bg = `${jobTokens[i]}_${jobTokens[i + 1]}`;
    jobTf.set(bg, (jobTf.get(bg) || 0) + 1.4);
  }
  for (let i = 0; i < candTokens.length - 1; i++) {
    const bg = `${candTokens[i]}_${candTokens[i + 1]}`;
    candTf.set(bg, (candTf.get(bg) || 0) + 1.4);
  }

  let dot = 0;
  let normA = 0;
  let normB = 0;

  for (const [term, wA] of jobTf.entries()) {
    normA += wA * wA;
    const wB = candTf.get(term);
    if (wB) dot += wA * wB;
  }
  for (const wB of candTf.values()) {
    normB += wB * wB;
  }

  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  if (denom === 0) return 0;

  // Rescale TF cosine similarity (typical 0.15-0.65 range) cleanly into 0-100
  const rawCos = dot / denom;
  return Math.min(98, Math.max(0, Math.round(rawCos * 145)));
}

const DEGREE_RANK_LABELS: Record<number, string> = {
  0: 'Any / Self-Taught',
  1: 'High School / Diploma',
  1.5: 'Associate Degree',
  2: "Bachelor's",
  3: "Master's",
  4: 'PhD / Doctorate',
};

function parseDegreeRank(text: string): number {
  const lower = (text || '').toLowerCase();
  if (!lower.trim()) return 0;
  if (/(ph\.?d|doctorate|doctoral)/i.test(lower)) return 4;
  if (/(master|m\.?s\.?\b|msc\b|mba\b|m\.?tech|m\.?eng|mphil)/i.test(lower)) return 3;
  if (/(bachelor|b\.?s\.?\b|bsc\b|bscs|bsse|bsit|b\.?tech|b\.?eng|undergraduate|\bbs\b|\bbe\b)/i.test(lower)) return 2;
  if (/(associate|a\.?s\.?\b|hnd)/i.test(lower)) return 1.5;
  if (/(high school|diploma|fsc|ics|intermediate|a-level|o-level|matric|ged)/i.test(lower)) return 1;
  return 0;
}

function inferRequiredEducation(job: Job): { rank: number; label: string; explicit: boolean } {
  if (job.minEducation) {
    if (job.minEducation === 'Any Degree / Self-Taught') {
      return { rank: 0, label: 'Any Degree / Self-Taught', explicit: true };
    }
    const r = parseDegreeRank(job.minEducation);
    return { rank: r, label: job.minEducation, explicit: true };
  }

  const prose = `${job.shortSummary || ''} ${job.description || ''} ${job.detailedDescription || ''}`;
  if (/(ph\.?d|doctorate)/i.test(prose)) return { rank: 4, label: 'PhD', explicit: false };
  if (/(master'?s|m\.?s\.?\s+degree|msc\s+in)/i.test(prose)) return { rank: 3, label: "Master's", explicit: false };
  if (/(bachelor'?s|b\.?s\.?\s+(in|degree)|bs\/ms|cs\s+degree|degree in computer)/i.test(prose)) {
    return { rank: 2, label: "Bachelor's", explicit: false };
  }
  return { rank: 0, label: 'Any Degree / Self-Taught', explicit: false };
}

function isTechnicalJobDomain(job: Job): boolean {
  const txt = `${job.title} ${job.department} ${(job.requiredSkills || []).join(' ')} ${job.shortSummary || ''}`.toLowerCase();
  return /(software|engineer|developer|frontend|backend|full.?stack|data|ai|ml|machine learning|cloud|devops|cyber|mobile|qa|tech|product|react|python|node)/i.test(
    txt
  );
}

function isTechnicalFieldOfStudy(field: string): boolean {
  return /(computer|software|information|engineering|data|math|statistics|physics|artificial intelligence|cyber|electronics|technology|cs\b|it\b|se\b)/i.test(
    (field || '').toLowerCase()
  );
}

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function textMentionsSkill(haystack: string, skill: string): boolean {
  if (!haystack || !skill) return false;
  const escaped = escapeRegex(skill.toLowerCase().trim());
  const rx = new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, 'i');
  return rx.test(haystack);
}

/**
 * Calculates calibrated, holistic Skill Gap Analysis & Hybrid ATS match score
 * evaluating the FULL Student Profile + Resume against the FULL Job Posting
 * (skills, shortSummary, description, detailedDescription, education, experience, seniority, projects, certifications, role & location).
 */
export function calculateInstantSkillGap(
  resume: ParsedResume | null,
  job: Job,
  studentProfile?: StudentProfile | null
): SkillGapAnalysis {
  const hasResume = !!(resume && (resume.extractedSkills?.technical?.length || resume.rawText));
  const hasProfile = !!(
    studentProfile &&
    (studentProfile.skills?.length ||
      studentProfile.headline ||
      studentProfile.bio ||
      studentProfile.workHistory?.length ||
      studentProfile.education?.length ||
      studentProfile.projects?.length ||
      studentProfile.certifications?.length)
  );

  let matchingDataSource: 'hybrid' | 'profile_verified' | 'resume_document' = 'hybrid';
  if (hasResume && hasProfile) {
    matchingDataSource = 'hybrid';
  } else if (!hasResume && hasProfile) {
    matchingDataSource = 'profile_verified';
  } else {
    matchingDataSource = 'resume_document';
  }

  // =========================================================
  // 1. AGGREGATE FULL STUDENT PROFILE + RESUME EVIDENCE
  // =========================================================
  const profileSkills = (studentProfile?.skills || []).map((s) => s.trim()).filter(Boolean);
  const resumeTech = (resume?.extractedSkills?.technical || []).map((s) => s.trim()).filter(Boolean);
  const resumeTools = (resume?.extractedSkills?.tools || []).map((s) => s.trim()).filter(Boolean);
  const resumeSoft = (resume?.extractedSkills?.soft || []).map((s) => s.trim()).filter(Boolean);
  const resumeCertSkills = (resume?.extractedSkills?.certifications || []).map((s) => s.trim()).filter(Boolean);

  const workHistory: WorkExperience[] = [
    ...(studentProfile?.workHistory || []),
    ...((resume?.workExperience || []).filter(
      (rw) =>
        !(studentProfile?.workHistory || []).some(
          (pw) => pw.role?.toLowerCase() === rw.role?.toLowerCase() && pw.company?.toLowerCase() === rw.company?.toLowerCase()
        )
    )),
  ];

  const projects: Project[] = [
    ...(studentProfile?.projects || []),
    ...(resume?.projects || []),
  ];

  const certifications: Certification[] = [
    ...(studentProfile?.certifications || []),
    ...(resume?.certifications || []),
  ];

  const educations: Education[] = [
    ...(studentProfile?.education || []),
    ...(resume?.education || []),
  ];

  const projectTexts = projects.map((p) => `${p.title || ''} ${p.description || ''} ${(p.technologies || []).join(' ')}`).join(' ');
  const workTexts = workHistory
    .map((w) => `${w.role || ''} ${w.company || ''} ${w.description || ''} ${(w.highlights || []).join(' ')}`)
    .join(' ');
  const certTexts = [...certifications.map((c) => `${c.name || ''} ${c.issuer || ''}`), ...resumeCertSkills].join(' ');
  const eduTexts = educations.map((e) => `${e.degree || ''} ${e.fieldOfStudy || ''} ${e.institution || ''} ${e.activities || ''}`).join(' ');

  const rawResumeText = (resume?.rawText || '').toLowerCase();
  const rawProfileText = [
    studentProfile?.headline || '',
    studentProfile?.desiredRole || '',
    studentProfile?.bio || '',
    resume?.summary || '',
    workTexts,
    projectTexts,
    certTexts,
    eduTexts,
  ]
    .join(' ')
    .toLowerCase();

  const fullCandidateText = [
    rawProfileText,
    rawResumeText,
    profileSkills.join(' '),
    resumeTech.join(' '),
    resumeTools.join(' '),
    resumeSoft.join(' '),
  ]
    .filter(Boolean)
    .join(' ');

  // Extract canonical skills from prose + structured project tech stacks
  const projectTechSkills = projects.flatMap((p) => p.technologies || []).map((s) => s.trim()).filter(Boolean);
  const proseExtractedCandidateSkills = extractCanonicalSkillsFromText(fullCandidateText);

  const allCandidateSkills = Array.from(
    new Set([
      ...profileSkills,
      ...resumeTech,
      ...resumeTools,
      ...resumeSoft,
      ...projectTechSkills,
      ...proseExtractedCandidateSkills,
    ])
  );

  // =========================================================
  // 2. AGGREGATE FULL JOB REQUIREMENTS (TAGS + FULL PROSE)
  // =========================================================
  const explicitRequired = (job.requiredSkills || []).map((s) => s.trim()).filter(Boolean);
  const explicitNice = (job.niceToHaveSkills || []).map((s) => s.trim()).filter(Boolean);

  const fullJobText = [
    job.title || '',
    job.designation || '',
    job.department || '',
    job.shortSummary || '',
    job.description || '',
    job.detailedDescription || '',
    explicitRequired.join(' '),
    explicitNice.join(' '),
  ]
    .filter(Boolean)
    .join(' ');

  // Skills discovered inside shortSummary / description / detailedDescription not already listed in required/nice tags
  const proseJobSkills = extractCanonicalSkillsFromText(
    `${job.title || ''} ${job.shortSummary || ''} ${job.description || ''} ${job.detailedDescription || ''}`
  );
  const extractedJobSkillsFromDescription = proseJobSkills.filter(
    (ps) =>
      !explicitRequired.some((rs) => isSkillMatch(rs, ps)) &&
      !explicitNice.some((ns) => isSkillMatch(ns, ps))
  );

  // Match explicit Required Skills
  const matchedRequiredSkills: string[] = [];
  const missingRequiredSkills: string[] = [];
  explicitRequired.forEach((reqSkill) => {
    const directSkillMatch = allCandidateSkills.some((candSkill) => isSkillMatch(candSkill, reqSkill));
    const textMatch = textMentionsSkill(fullCandidateText, reqSkill);
    if (directSkillMatch || textMatch) {
      matchedRequiredSkills.push(reqSkill);
    } else {
      missingRequiredSkills.push(reqSkill);
    }
  });

  // Match explicit Nice-to-Have Skills
  const matchedNiceSkills: string[] = [];
  const missingNiceSkills: string[] = [];
  explicitNice.forEach((niceSkill) => {
    const directMatch = allCandidateSkills.some((candSkill) => isSkillMatch(candSkill, niceSkill));
    const textMatch = textMentionsSkill(fullCandidateText, niceSkill);
    if (directMatch || textMatch) {
      matchedNiceSkills.push(niceSkill);
    } else {
      missingNiceSkills.push(niceSkill);
    }
  });

  // Match implicit requirements extracted from Job Description prose
  const matchedImplicitSkills: string[] = [];
  const missingImplicitSkills: string[] = [];
  extractedJobSkillsFromDescription.forEach((impSkill) => {
    const directMatch = allCandidateSkills.some((candSkill) => isSkillMatch(candSkill, impSkill));
    const textMatch = textMentionsSkill(fullCandidateText, impSkill);
    if (directMatch || textMatch) {
      matchedImplicitSkills.push(impSkill);
    } else {
      missingImplicitSkills.push(impSkill);
    }
  });

  // Weighted keyword score across explicit required + implicit JD-extracted skills
  const weights = job.skillWeights || {};
  let totalWeight = 0;
  let earnedWeight = 0;
  explicitRequired.forEach((sk) => {
    const w = weights[sk] || 1.0;
    totalWeight += w;
    if (matchedRequiredSkills.includes(sk)) earnedWeight += w;
  });

  const explicitRatio =
    totalWeight > 0
      ? earnedWeight / totalWeight
      : explicitRequired.length > 0
      ? matchedRequiredSkills.length / explicitRequired.length
      : 1;

  const implicitRatio =
    extractedJobSkillsFromDescription.length > 0
      ? matchedImplicitSkills.length / extractedJobSkillsFromDescription.length
      : explicitRatio;

  const niceRatio = explicitNice.length > 0 ? matchedNiceSkills.length / explicitNice.length : 0;

  // 80% explicit required skills + 20% description-extracted skills + up to +5 nice-to-have bonus
  const combinedSkillRatio =
    extractedJobSkillsFromDescription.length > 0
      ? explicitRatio * 0.8 + implicitRatio * 0.2
      : explicitRatio;

  const keywordMatchScore = Math.min(100, Math.round(combinedSkillRatio * 100));
  const skillsScore = Math.min(100, Math.round(combinedSkillRatio * 95 + niceRatio * 5));

  // =========================================================
  // 3. SEMANTIC VECTOR / CONTEXTUAL SIMILARITY (25% WEIGHT)
  // =========================================================
  let vectorSimilarityScore = 0;
  let hasValidNeuralVector = false;

  const jobVector = (job as any).vectorEmbedding || (job as any).embedding;
  const candidateVector = resume?.vectorEmbedding || studentProfile?.vectorEmbedding;

  if (jobVector && candidateVector && Array.isArray(jobVector) && Array.isArray(candidateVector)) {
    const jobModelStr = (job as any).vectorModel || '';
    const candModelStr = resume?.vectorModel || studentProfile?.vectorModel || '';

    const isNeuralTag = (m: string) => {
      const lower = m.toLowerCase();
      return lower.includes('xenova/') || lower.includes('minilm') || lower.includes('sentence-transformers/');
    };

    const jobIsNeural = isNeuralTag(jobModelStr);
    const candIsNeural = isNeuralTag(candModelStr);

    const jobMeta = {
      model: jobModelStr,
      dimensions: jobVector.length,
      isNeural: jobIsNeural,
    };
    const candMeta = {
      model: candModelStr,
      dimensions: candidateVector.length,
      isNeural: candIsNeural,
    };

    if (jobIsNeural && candIsNeural && areVectorsCompatible(jobMeta, candMeta)) {
      const cos = calculateCosineSimilarity(candidateVector, jobVector, jobMeta, candMeta);
      // MiniLM cosine similarity on genuine matches usually ranges 0.35 - 0.85 -> calibrate smoothly
      vectorSimilarityScore = Math.min(100, Math.round(cos * 125));
      hasValidNeuralVector = cos > 0;
    }
  }

  const contextualScore = computeContextualSimilarity(fullJobText, fullCandidateText);

  const semanticMatchScore = hasValidNeuralVector
    ? Math.min(100, Math.round(vectorSimilarityScore * 0.7 + contextualScore * 0.3))
    : Math.min(100, Math.round(contextualScore * 0.85 + niceRatio * 15));

  // =========================================================
  // 4. EXPERIENCE & SENIORITY ALIGNMENT (20% WEIGHT)
  // =========================================================
  const hasExplicitYears = typeof studentProfile?.experienceYears === 'number' && !Number.isNaN(studentProfile.experienceYears);
  const derivedWorkYears = workHistory.length > 0 ? Math.min(10, workHistory.length * 1.5) : 0;
  const candidateYears = hasExplicitYears
    ? Math.max(studentProfile!.experienceYears, derivedWorkYears > 0 && studentProfile!.experienceYears === 0 ? 0 : studentProfile!.experienceYears)
    : derivedWorkYears;
  const requiredYears = Number(job.minExperienceYears ?? 0);

  let yearsScore = 100;
  if (requiredYears > 0 && candidateYears < requiredYears) {
    const deficit = requiredYears - candidateYears;
    yearsScore = Math.max(15, Math.round(100 - deficit * 24));
  } else if (requiredYears > 0) {
    yearsScore = Math.min(100, Math.round(92 + Math.min(8, (candidateYears - requiredYears) * 3)));
  }

  // Seniority & level alignment
  const requiredLevel = job.experienceLevel || (requiredYears >= 5 ? 'Senior' : requiredYears >= 2 ? 'Mid-level' : 'Entry-level');
  const candidateHeadline = studentProfile?.headline || studentProfile?.desiredRole || workHistory[0]?.role || '';
  const candSeniorityText = `${candidateHeadline} ${workHistory.map((w) => w.role).join(' ')}`.toLowerCase();

  let seniorityBonusPenalty = 0;
  if (requiredLevel === 'Senior' || requiredLevel === 'Lead') {
    if (/(senior|lead|principal|staff|architect|manager)/i.test(candSeniorityText)) {
      seniorityBonusPenalty = 6;
    } else if (/(intern|fresher|student|junior|entry)/i.test(candSeniorityText) && candidateYears < 3) {
      seniorityBonusPenalty = -15;
    }
  }

  const experienceScore = Math.min(100, Math.max(10, yearsScore + seniorityBonusPenalty));
  const isExpMet = candidateYears >= requiredYears;
  const expGapDetail = isExpMet
    ? requiredYears === 0
      ? `Entry-level / ${requiredLevel} role; ${candidateYears} yr(s) and ${workHistory.length} role(s) on profile.`
      : `Meets ${requiredYears}+ yrs (${requiredLevel}) requirement with ${candidateYears} yr(s) experience.`
    : `Short by ${Math.max(0.5, Number((requiredYears - candidateYears).toFixed(1)))} yr(s): Job requires ${requiredYears}+ yrs (${requiredLevel}), profile shows ${candidateYears} yr(s).`;

  // =========================================================
  // 5. EDUCATION & FIELD ALIGNMENT (PART OF 15% WEIGHT)
  // =========================================================
  const reqEdu = inferRequiredEducation(job);
  let bestCandRank = 0;
  let bestDegreeText = '';
  let bestFieldText = '';

  educations.forEach((edu) => {
    const r = parseDegreeRank(`${edu.degree || ''} ${edu.fieldOfStudy || ''}`);
    if (r >= bestCandRank) {
      bestCandRank = r;
      bestDegreeText = edu.degree || DEGREE_RANK_LABELS[r] || '';
      bestFieldText = edu.fieldOfStudy || '';
    }
  });

  if (bestCandRank === 0 && (rawResumeText || rawProfileText)) {
    const inferredRank = parseDegreeRank(`${rawResumeText} ${studentProfile?.headline || ''} ${studentProfile?.bio || ''}`);
    if (inferredRank > 0) {
      bestCandRank = inferredRank;
      bestDegreeText = DEGREE_RANK_LABELS[inferredRank] || 'Degree Detected';
    }
  }

  const techDomain = isTechnicalJobDomain(job);
  const fieldRelevant =
    !techDomain ||
    isTechnicalFieldOfStudy(bestFieldText) ||
    educations.some((e) => isTechnicalFieldOfStudy(`${e.degree} ${e.fieldOfStudy}`));

  let educationScore = 100;
  let isEduMet = true;
  let eduGapDetail = '';

  if (reqEdu.rank === 0) {
    educationScore = bestCandRank > 0 ? 100 : 85;
    eduGapDetail =
      bestCandRank > 0
        ? `Education requirement satisfied (${bestDegreeText}${bestFieldText ? ` in ${bestFieldText}` : ''}).`
        : 'No formal degree required by this posting.';
  } else if (bestCandRank === 0) {
    isEduMet = false;
    educationScore = 25;
    eduGapDetail = `Missing Education: Job requires ${reqEdu.label}, but no degree or academic record is listed on student profile/resume.`;
  } else if (bestCandRank >= reqEdu.rank) {
    isEduMet = true;
    educationScore = fieldRelevant ? 100 : 82;
    eduGapDetail = fieldRelevant
      ? `Meets ${reqEdu.label} requirement (${bestDegreeText}${bestFieldText ? ` in ${bestFieldText}` : ''}).`
      : `Degree level (${bestDegreeText}) meets ${reqEdu.label}, though field (${bestFieldText || 'General'}) differs from ${job.department || job.title}.`;
  } else {
    isEduMet = false;
    const tierDiff = reqEdu.rank - bestCandRank;
    educationScore = tierDiff <= 1 ? 52 : 30;
    eduGapDetail = `Education Gap: Job requires ${reqEdu.label}, while profile highest degree is ${bestDegreeText || DEGREE_RANK_LABELS[bestCandRank] || 'Below Requirement'}${bestFieldText ? ` (${bestFieldText})` : ''}.`;
  }

  // =========================================================
  // 6. PRACTICAL PROOF: PROJECTS, CERTIFICATIONS & WORK HIGHLIGHTS
  // =========================================================
  const allJobCheckSkills = Array.from(new Set([...explicitRequired, ...extractedJobSkillsFromDescription]));
  const relevantProjects = projects
    .filter((p) => {
      const pBlob = `${p.title || ''} ${p.description || ''} ${(p.technologies || []).join(' ')}`.toLowerCase();
      return allJobCheckSkills.some((sk) => textMentionsSkill(pBlob, sk) || (p.technologies || []).some((t) => isSkillMatch(t, sk)));
    })
    .map((p) => p.title)
    .filter(Boolean);

  const relevantCertifications = certifications
    .filter((c) => {
      const cBlob = `${c.name || ''} ${c.issuer || ''}`.toLowerCase();
      return (
        allJobCheckSkills.some((sk) => textMentionsSkill(cBlob, sk)) ||
        textMentionsSkill(cBlob, job.department || '') ||
        textMentionsSkill(cBlob, job.title || '')
      );
    })
    .map((c) => c.name)
    .filter(Boolean);

  const workHighlightsMatched = workHistory.filter((w) => {
    const wBlob = `${w.role || ''} ${w.description || ''} ${(w.highlights || []).join(' ')}`.toLowerCase();
    return allJobCheckSkills.some((sk) => textMentionsSkill(wBlob, sk));
  }).length;

  let practicalProofScore = 40;
  if (relevantProjects.length > 0 || relevantCertifications.length > 0 || workHighlightsMatched > 0) {
    practicalProofScore = Math.min(
      100,
      45 + relevantProjects.length * 20 + relevantCertifications.length * 18 + workHighlightsMatched * 15
    );
  } else if (projects.length > 0 || workHistory.length > 0 || certifications.length > 0) {
    practicalProofScore = 55; // Has portfolio entries, just not directly matching this job stack
  } else {
    practicalProofScore = 25;
  }

  const proofParts: string[] = [];
  if (relevantProjects.length > 0) proofParts.push(`${relevantProjects.length} matching project(s)`);
  if (relevantCertifications.length > 0) proofParts.push(`${relevantCertifications.length} relevant certification(s)`);
  if (workHighlightsMatched > 0) proofParts.push(`${workHighlightsMatched} verified work role(s)`);

  const practicalGapDetail =
    proofParts.length > 0
      ? `Hands-on proof backed by ${proofParts.join(', ')}.`
      : projects.length === 0 && certifications.length === 0 && workHistory.length === 0
      ? 'No projects, certifications, or work highlights added to substantiate listed skills.'
      : `Listed projects/work do not explicitly demonstrate this job's core stack (${allJobCheckSkills.slice(0, 3).join(', ')}).`;

  const eduAndProofScore = Math.round(educationScore * 0.6 + practicalProofScore * 0.4);

  // =========================================================
  // 7. ROLE, LOCATION & PROFILE HEALTH (5% WEIGHT)
  // =========================================================
  const jobLoc = (job.location || '').toLowerCase();
  const candLoc = (studentProfile?.location || '').toLowerCase();
  let locationStatus: 'Matched' | 'Remote Compatible' | 'Mismatch' | 'Unspecified' = 'Unspecified';
  let locationScore = 85;

  if (job.locationType === 'Remote') {
    locationStatus = 'Remote Compatible';
    locationScore = 100;
  } else if (!candLoc || candLoc === 'not specified') {
    locationStatus = 'Unspecified';
    locationScore = 75;
  } else {
    const jobCityTokens = jobLoc.split(/[,\s/]+/).filter((t) => t.length > 2);
    const matchesLoc = jobCityTokens.some((tok) => candLoc.includes(tok)) || candLoc.includes(jobLoc);
    if (matchesLoc) {
      locationStatus = 'Matched';
      locationScore = 100;
    } else {
      locationStatus = 'Mismatch';
      locationScore = job.locationType === 'Hybrid' ? 60 : 40;
    }
  }

  const jobRoleTokens = tokenizeMeaningful(`${job.title} ${job.designation || ''} ${job.department || ''}`);
  const candRoleTokens = tokenizeMeaningful(`${studentProfile?.headline || ''} ${studentProfile?.desiredRole || ''}`);
  const roleOverlap = jobRoleTokens.filter((t) => candRoleTokens.includes(t)).length;
  const roleStatus: 'Strong' | 'Partial' | 'Gap' =
    roleOverlap >= 2 ? 'Strong' : roleOverlap === 1 ? 'Partial' : candRoleTokens.length === 0 ? 'Partial' : 'Gap';
  const roleScore = roleStatus === 'Strong' ? 100 : roleStatus === 'Partial' ? 75 : 50;

  const roleLocationScore = Math.round(locationScore * 0.5 + roleScore * 0.5);
  const roleLocDetail =
    locationStatus === 'Mismatch'
      ? `Location difference: Role is ${job.locationType} in ${job.location}, while profile lists ${studentProfile?.location}. Role title alignment: ${roleStatus}.`
      : locationStatus === 'Remote Compatible'
      ? `Remote-compatible role (${job.location}). Role alignment: ${roleStatus}.`
      : locationStatus === 'Matched'
      ? `Location matches (${job.location}). Role alignment: ${roleStatus}.`
      : `Candidate location not specified for ${job.locationType} (${job.location}) role. Role alignment: ${roleStatus}.`;

  const healthBase = resume?.atsHealthScore || (hasProfile ? 86 : 65);
  const final5PctScore = Math.round(roleLocationScore * 0.6 + healthBase * 0.4);

  // =========================================================
  // 8. CALIBRATED OPTION-1 OVERALL SCORE & GUARDRAILS
  // =========================================================
  // 35% Skills (tags + JD prose) + 25% Semantic + 20% Experience + 15% Education & Proof + 5% Role/Location & Health
  const rawOverall =
    skillsScore * 0.35 +
    semanticMatchScore * 0.25 +
    experienceScore * 0.20 +
    eduAndProofScore * 0.15 +
    final5PctScore * 0.05;

  let cappedScore = Math.round(rawOverall);
  let qualificationCapReason: string | null = null;

  if (!isEduMet && reqEdu.rank >= 2) {
    if (cappedScore > 74) {
      cappedScore = 74;
    }
    qualificationCapReason = `Score capped below 80% because minimum education requirement (${reqEdu.label}) is not met.`;
  }

  if (requiredYears >= 2 && (requiredYears - candidateYears >= 2 || (candidateYears === 0 && requiredYears >= 3))) {
    if (cappedScore > 76) {
      cappedScore = 76;
    }
    qualificationCapReason =
      qualificationCapReason ||
      `Score capped below 80% due to experience gap (${candidateYears} yrs vs ${requiredYears}+ yrs required).`;
  }

  if (
    explicitRequired.length > 0 &&
    missingRequiredSkills.length >= Math.max(2, Math.ceil(explicitRequired.length * 0.5))
  ) {
    if (cappedScore > 75) {
      cappedScore = 75;
    }
    qualificationCapReason =
      qualificationCapReason ||
      `Score capped below 80% because ${missingRequiredSkills.length} of ${explicitRequired.length} core required skills are missing.`;
  }

  const overallMatchScore = Math.min(99, Math.max(8, cappedScore));

  // =========================================================
  // 9. MULTI-AREA GAP DIAGNOSTICS & EXPLAINABLE FEEDBACK
  // =========================================================
  const gapSummaryList: GapAreaDiagnostic[] = [
    {
      area: 'Skills',
      status:
        missingRequiredSkills.length === 0 && missingImplicitSkills.length === 0
          ? 'Met'
          : missingRequiredSkills.length === 0
          ? 'Partial'
          : 'Gap',
      score: skillsScore,
      title: 'Core & Job-Description Skills',
      detail:
        missingRequiredSkills.length === 0 && missingImplicitSkills.length === 0
          ? `All ${matchedRequiredSkills.length} required skills${matchedImplicitSkills.length > 0 ? ` and ${matchedImplicitSkills.length} description-extracted competencies` : ''} matched.`
          : [
              missingRequiredSkills.length > 0 ? `Missing required tags: ${missingRequiredSkills.join(', ')}.` : '',
              missingImplicitSkills.length > 0 ? `Missing from JD text: ${missingImplicitSkills.join(', ')}.` : '',
            ]
              .filter(Boolean)
              .join(' '),
    },
    {
      area: 'Experience',
      status: isExpMet && seniorityBonusPenalty >= 0 ? 'Met' : candidateYears > 0 ? 'Partial' : 'Gap',
      score: experienceScore,
      title: 'Experience & Seniority Level',
      detail: expGapDetail,
    },
    {
      area: 'Education',
      status: isEduMet ? (fieldRelevant ? 'Met' : 'Partial') : 'Gap',
      score: educationScore,
      title: 'Education & Degree Relevance',
      detail: eduGapDetail,
    },
    {
      area: 'Practical Proof',
      status: practicalProofScore >= 75 ? 'Met' : practicalProofScore >= 50 ? 'Partial' : 'Gap',
      score: practicalProofScore,
      title: 'Projects, Certifications & Work Proof',
      detail: practicalGapDetail,
    },
    {
      area: 'Role & Location',
      status: locationStatus === 'Mismatch' || roleStatus === 'Gap' ? 'Partial' : 'Met',
      score: roleLocationScore,
      title: 'Role Headline & Location Fit',
      detail: roleLocDetail,
    },
  ];

  const totalGapsCount = gapSummaryList.filter((g) => g.status === 'Gap').length;
  const severity: 'Low' | 'Moderate' | 'High' =
    missingRequiredSkills.length === 0 && totalGapsCount === 0
      ? 'Low'
      : missingRequiredSkills.length <= 2 && totalGapsCount <= 1
      ? 'Moderate'
      : 'High';

  const gapHighlights = gapSummaryList
    .filter((g) => g.status !== 'Met')
    .map((g) => `${g.area}: ${g.detail}`)
    .slice(0, 3);

  const aiFeedback =
    gapHighlights.length === 0
      ? `Strong Hybrid Fit (${overallMatchScore}%): Satisfies ${matchedRequiredSkills.length}/${explicitRequired.length} required skills, ${candidateYears} yr(s) experience, ${bestDegreeText || 'education'}, and practical project/work proof for ${job.title}.`
      : `Hybrid Evaluation (${overallMatchScore}% Fit): Key gaps identified — ${gapHighlights.join(' | ')}`;

  // Build holistic Bridge Action Plan (missing required skills + top missing implicit JD skills + non-skill profile gaps)
  const bridgeActionPlan: BridgeActionItem[] = [
    ...missingRequiredSkills.map((skill, idx) => ({
      missingSkill: skill,
      importance: (idx === 0 ? 'Critical' : 'Recommended') as 'Critical' | 'Recommended',
      learningAction: `Build a hands-on project module or certification demonstrating ${skill} in production scenarios`,
      estimatedHours: 12 + idx * 6,
    })),
    ...missingImplicitSkills.slice(0, 3).map((skill, idx) => ({
      missingSkill: `${skill} (From Job Description)`,
      importance: 'Recommended' as const,
      learningAction: `Job description mentions ${skill}; add measurable project or work experience using ${skill}`,
      estimatedHours: 8 + idx * 4,
    })),
  ];

  if (!isEduMet && reqEdu.rank >= 2) {
    bridgeActionPlan.push({
      missingSkill: `Education: ${reqEdu.label}`,
      importance: 'Critical',
      learningAction: eduGapDetail,
      estimatedHours: 0,
    });
  }

  if (!isExpMet) {
    bridgeActionPlan.push({
      missingSkill: `Experience: ${requiredYears}+ Years (${requiredLevel})`,
      importance: 'Recommended',
      learningAction: `Document freelance/open-source/internship roles in Work History or complete real-world capstone projects`,
      estimatedHours: 20,
    });
  }

  if (practicalProofScore < 60 && missingRequiredSkills.length === 0) {
    bridgeActionPlan.push({
      missingSkill: 'Portfolio & Certification Proof',
      importance: 'Bonus',
      learningAction: `Add concrete Projects or Certifications using ${explicitRequired.slice(0, 3).join(', ')} so recruiters can verify practical application`,
      estimatedHours: 10,
    });
  }

  return {
    jobId: job.id,
    candidateId: resume?.id || 'student_profile',
    overallMatchScore,
    keywordMatchScore,
    semanticMatchScore,
    matchedRequiredSkills,
    missingRequiredSkills,
    matchedNiceSkills,
    missingNiceSkills,
    extractedJobSkillsFromDescription,
    matchedImplicitSkills,
    missingImplicitSkills,
    experienceMatch: {
      requiredYears,
      candidateYears: Number(candidateYears.toFixed(1)),
      isMet: isExpMet,
      score: experienceScore,
      requiredLevel,
      candidateHeadline: candidateHeadline || 'Not Specified',
      gapDetail: expGapDetail,
    },
    educationMatch: {
      requiredLevel: reqEdu.label,
      candidateHighestDegree: bestDegreeText || 'None Listed',
      candidateField: bestFieldText || 'Not Specified',
      score: educationScore,
      isMet: isEduMet,
      fieldRelevant,
      gapDetail: eduGapDetail,
    },
    practicalProofMatch: {
      score: practicalProofScore,
      relevantProjects,
      relevantCertifications,
      workHighlightsMatched,
      gapDetail: practicalGapDetail,
    },
    roleAndLocationMatch: {
      score: roleLocationScore,
      locationStatus,
      roleStatus,
      gapDetail: roleLocDetail,
    },
    dimensionScores: {
      skillsScore,
      semanticScore: semanticMatchScore,
      experienceScore,
      educationScore,
      practicalProofScore,
      roleLocationScore,
    },
    gapSummaryList,
    qualificationCapReason,
    skillGapSeverity: severity,
    matchingDataSource,
    aiFeedback,
    bridgeActionPlan,
  };
}

/**
 * Calculates candidate match score for recruiter candidate evaluation list.
 */
export function calculateCandidateMatchScore(candidate: any, job: Job): number {
  if (!candidate || !job) return 50;

  const resume = candidate.resume || candidate.parsedResume || null;
  const profile: StudentProfile | null = candidate.studentProfile || {
    headline: candidate.title || candidate.role || candidate.headline || '',
    phone: candidate.phone || '',
    location: candidate.location || '',
    bio: candidate.bio || '',
    experienceYears: Number(candidate.totalExperienceYears ?? candidate.experienceYears ?? 0),
    desiredRole: candidate.title || candidate.headline || '',
    skills: candidate.skills || [],
    education: candidate.education || [],
    workHistory: candidate.workExperience || candidate.workHistory || [],
    projects: candidate.projects || [],
    certifications: candidate.certifications || [],
    resume: resume,
    vectorEmbedding: candidate.vectorEmbedding,
    vectorModel: candidate.vectorModel,
  };

  const analysis = calculateInstantSkillGap(resume, job, profile);
  return analysis.overallMatchScore;
}
