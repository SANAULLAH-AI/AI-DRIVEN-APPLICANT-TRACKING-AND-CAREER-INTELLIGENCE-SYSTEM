/**
 * Bring-Your-Own-API-Key (BYOAK) & Personalized Career Mindmap/Roadmap Client
 * Zero ($0) platform server AI cost. Keys live strictly in browser LocalStorage.
 * Sends full student profile + 5-area Skill Gap Analysis directly to the student's chosen LLM provider.
 */

import {
  BYOAKConfig,
  BridgeActionItem,
  MindmapNode,
  LLMProviderId,
  SkillGapAnalysis,
} from '../types';

const STORAGE_KEY = 'edge_ai_byoak_config_v2';
const LEGACY_STORAGE_KEY = 'edge_ai_byoak_config_v1';

export function getBYOAKConfig(): BYOAKConfig {
  if (typeof window === 'undefined') {
    return { activeProvider: 'gemini' };
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        activeProvider: parsed.activeProvider || 'gemini',
        geminiApiKey: parsed.geminiApiKey || '',
        groqApiKey: parsed.groqApiKey || '',
        grokApiKey: parsed.grokApiKey || '',
        claudeApiKey: parsed.claudeApiKey || '',
        openaiApiKey: parsed.openaiApiKey || '',
        openRouterApiKey: parsed.openRouterApiKey || '',
      };
    }
  } catch (err) {
    console.error('Error reading BYOAK config from LocalStorage:', err);
  }
  return { activeProvider: 'gemini' };
}

export function saveBYOAKConfig(config: BYOAKConfig): void {
  if (typeof window === 'undefined') return;
  try {
    const sanitized: BYOAKConfig = {
      activeProvider: config.activeProvider || 'gemini',
      geminiApiKey: (config.geminiApiKey || '').trim(),
      groqApiKey: (config.groqApiKey || '').trim(),
      grokApiKey: (config.grokApiKey || '').trim(),
      claudeApiKey: (config.claudeApiKey || '').trim(),
      openaiApiKey: (config.openaiApiKey || '').trim(),
      openRouterApiKey: (config.openRouterApiKey || '').trim(),
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sanitized));
  } catch (err) {
    console.error('Error saving BYOAK config to LocalStorage:', err);
  }
}

export function clearBYOAKConfig(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(LEGACY_STORAGE_KEY);
  } catch (err) {
    console.error('Error clearing BYOAK config from LocalStorage:', err);
  }
}

export function getActiveKeyForProvider(config: BYOAKConfig, provider: LLMProviderId): string {
  switch (provider) {
    case 'gemini': return (config.geminiApiKey || '').trim();
    case 'grok': return (config.grokApiKey || '').trim();
    case 'claude': return (config.claudeApiKey || '').trim();
    case 'openai': return (config.openaiApiKey || '').trim();
    case 'groq': return (config.groqApiKey || '').trim();
    case 'openrouter': return (config.openRouterApiKey || '').trim();
    default: return '';
  }
}

export interface RoadmapRequest {
  // Target Job Context
  jobTitle: string;
  companyName: string;
  jobDesignation?: string;
  jobExperienceLevel?: string;
  jobMinExperienceYears?: number;
  jobMinEducation?: string;
  jobLocation?: string;
  jobLocationType?: string;
  field1TechnicalScope: string;
  jobDetailedDescription?: string;
  requiredSkills: string[];
  niceToHaveSkills?: string[];
  missingSkills: string[];

  // Student Full Profile Context
  candidateName?: string;
  candidateHeadline?: string;
  candidateDesiredRole?: string;
  candidateLocation?: string;
  candidateBio?: string;
  candidateSkills: string[];
  candidateExperienceYears: number;
  candidateWorkHistory?: Array<{
    role: string;
    company: string;
    duration?: string;
    highlights?: string[];
  }>;
  candidateEducation?: Array<{
    degree: string;
    fieldOfStudy: string;
    institution: string;
    endYear?: string;
  }>;
  candidateProjects?: Array<{
    title: string;
    description: string;
    technologies: string[];
  }>;
  candidateCertifications?: Array<{
    name: string;
    issuer: string;
  }>;
  candidateResumeSummary?: string;
  atsHealthScore?: number;

  // Full 5-Area Skill Gap Analysis
  gapAnalysis?: SkillGapAnalysis | null;
}

export interface NonSkillGapAction {
  area: string;
  status: string;
  gapDetail: string;
  remediationAction: string;
}

export interface PersonalizedRoadmapResult {
  providerUsed: string;
  usedModel?: string;
  isClientKeyUsed: boolean;
  apiError?: string;
  roadmapTitle: string;
  overviewSummary: string;
  targetRole: string;
  targetCompany: string;
  currentSkillsVerified: string[];
  missingSkillsToAcquire: {
    skill: string;
    priority: 'Critical' | 'High' | 'Medium';
    reason: string;
  }[];
  nonSkillGapsToAddress?: NonSkillGapAction[];
  mindmap: MindmapNode;
  steps: {
    phase: string;
    targetSkills: string[];
    actionItems: string[];
    resources: string[];
    estimatedWeeks: number;
    practicalProject: string;
  }[];
  actionPlan: BridgeActionItem[];
  atsUnlockChecklist?: string[];
  interviewStrategy?: string[];
  weeklyHoursRecommended: number;
  totalEstimatedWeeks: number;
}

function safeParseLLMJson(rawText: string): any {
  const trimmed = (rawText || '').trim();
  if (!trimmed) {
    throw new Error('Empty JSON response returned by provider');
  }
  const unfenced = trimmed
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();

  try {
    return JSON.parse(unfenced);
  } catch {
    const start = unfenced.indexOf('{');
    const end = unfenced.lastIndexOf('}');
    if (start !== -1 && end > start) {
      return JSON.parse(unfenced.slice(start, end + 1));
    }
    throw new Error('Provider returned invalid JSON format');
  }
}

async function extractHttpErrorMessage(response: Response, providerName: string): Promise<string> {
  const statusPrefix = `${providerName} HTTP ${response.status}`;
  try {
    const text = await response.text();
    if (!text) return `${statusPrefix} (${response.statusText || 'Request failed'})`;
    try {
      const parsed = JSON.parse(text);
      const msg = parsed?.error?.message || parsed?.message || parsed?.error;
      if (typeof msg === 'string' && msg.trim()) {
        return `${statusPrefix}: ${msg.trim().slice(0, 180)}`;
      }
    } catch {
      // Plain text error
    }
    return `${statusPrefix}: ${text.replace(/\s+/g, ' ').trim().slice(0, 180)}`;
  } catch {
    return `${statusPrefix} (${response.statusText || 'Request failed'})`;
  }
}

/**
 * Dispatches directly from the student's browser to their chosen AI provider endpoint
 * using their personal API key, sending full profile + 5-area skill gap analysis.
 * If the personal key call fails, returns a profile-aware fallback WITH explicit apiError surfaced.
 */
export async function generatePersonalizedRoadmapClient(
  request: RoadmapRequest
): Promise<PersonalizedRoadmapResult> {
  const config = getBYOAKConfig();
  const activeKey = getActiveKeyForProvider(config, config.activeProvider);

  if (activeKey) {
    try {
      switch (config.activeProvider) {
        case 'gemini':
          return await callGeminiDirectlyFromBrowser(activeKey, request);
        case 'grok':
          return await callGrokDirectlyFromBrowser(activeKey, request);
        case 'claude':
          return await callClaudeDirectlyFromBrowser(activeKey, request);
        case 'openai':
          return await callOpenAIDirectlyFromBrowser(activeKey, request);
        case 'groq':
          return await callGroqDirectlyFromBrowser(activeKey, request);
        case 'openrouter':
          return await callOpenRouterDirectlyFromBrowser(activeKey, request);
      }
    } catch (err: any) {
      const errMsg = String(err?.message || err || 'Provider request failed');
      console.warn(`Direct ${config.activeProvider} BYOAK call failed:`, errMsg);
      return generateLocalizedAgenticRoadmap(request, config.activeProvider, errMsg);
    }
  }

  return generateLocalizedAgenticRoadmap(request, config.activeProvider);
}

/**
 * Live connection test for BYOAK Settings UI so students can verify their API key works.
 */
export async function testBYOAKConnection(
  provider: LLMProviderId,
  rawKey: string
): Promise<{ ok: boolean; modelUsed?: string; message: string }> {
  const apiKey = (rawKey || '').trim();
  if (!apiKey) {
    return { ok: false, message: 'Please enter an API key first.' };
  }

  try {
    if (provider === 'gemini') {
      const models = ['gemini-4-hydrogen', 'gemini-3.1-flash-lite'];
      let lastErr = 'Gemini API check failed';
      for (const model of models) {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts: [{ text: 'Return JSON: {"ok":true}' }] }],
              generationConfig: {
                responseMimeType: 'application/json',
                thinkingConfig: { thinkingLevel: 'LOW' },
              },
            }),
          }
        );
        if (res.ok) {
          return { ok: true, modelUsed: model, message: `Verified live connection with Google Gemini (${model}).` };
        }
        lastErr = await extractHttpErrorMessage(res, 'Gemini');
        if (res.status !== 503 && res.status !== 429 && res.status !== 500) break;
      }
      return { ok: false, message: lastErr };
    }

    if (provider === 'openai') {
      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          max_tokens: 20,
          response_format: { type: 'json_object' },
          messages: [{ role: 'user', content: 'Return JSON {"ok":true}' }],
        }),
      });
      if (res.ok) return { ok: true, modelUsed: 'gpt-4o-mini', message: 'Verified live connection with OpenAI (gpt-4o-mini).' };
      return { ok: false, message: await extractHttpErrorMessage(res, 'OpenAI') };
    }

    if (provider === 'groq') {
      const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({
          model: 'llama-3.3-70b-versatile',
          max_tokens: 20,
          response_format: { type: 'json_object' },
          messages: [{ role: 'user', content: 'Return JSON {"ok":true}' }],
        }),
      });
      if (res.ok) return { ok: true, modelUsed: 'llama-3.3-70b-versatile', message: 'Verified live connection with Groq (llama-3.3-70b-versatile).' };
      return { ok: false, message: await extractHttpErrorMessage(res, 'Groq') };
    }

    if (provider === 'grok') {
      const res = await fetch('https://api.x.ai/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({
          model: 'grok-2-latest',
          max_tokens: 20,
          messages: [{ role: 'user', content: 'Reply with OK' }],
        }),
      });
      if (res.ok) return { ok: true, modelUsed: 'grok-2-latest', message: 'Verified live connection with xAI Grok (grok-2-latest).' };
      return { ok: false, message: await extractHttpErrorMessage(res, 'xAI Grok') };
    }

    if (provider === 'claude') {
      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true',
        },
        body: JSON.stringify({
          model: 'claude-3-5-haiku-latest',
          max_tokens: 20,
          messages: [{ role: 'user', content: 'Reply OK' }],
        }),
      });
      if (res.ok) return { ok: true, modelUsed: 'claude-3-5-haiku-latest', message: 'Verified live connection with Anthropic Claude.' };
      return { ok: false, message: await extractHttpErrorMessage(res, 'Claude') };
    }

    if (provider === 'openrouter') {
      const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
          'HTTP-Referer': typeof window !== 'undefined' ? window.location.origin : 'https://auraats.local',
          'X-Title': 'AuraATS Student BYOAK',
        },
        body: JSON.stringify({
          model: 'meta-llama/llama-3.3-70b-instruct',
          max_tokens: 20,
          messages: [{ role: 'user', content: 'Reply OK' }],
        }),
      });
      if (res.ok) return { ok: true, modelUsed: 'meta-llama/llama-3.3-70b-instruct', message: 'Verified live connection with OpenRouter.' };
      return { ok: false, message: await extractHttpErrorMessage(res, 'OpenRouter') };
    }

    return { ok: false, message: `Unsupported provider: ${provider}` };
  } catch (err: any) {
    return { ok: false, message: String(err?.message || err || 'Network error while testing key') };
  }
}

function buildSystemPrompt(req: RoadmapRequest): string {
  const ga = req.gapAnalysis;

  const candidateProfileDossier = {
    name: req.candidateName || 'Student Candidate',
    headline: req.candidateHeadline || 'Not specified',
    desiredRole: req.candidateDesiredRole || 'Not specified',
    location: req.candidateLocation || 'Not specified',
    experienceYears: req.candidateExperienceYears,
    atsHealthScore: req.atsHealthScore ?? null,
    bio: (req.candidateBio || '').slice(0, 600) || 'Not provided',
    resumeSummary: (req.candidateResumeSummary || '').slice(0, 500) || 'Not provided',
    verifiedSkills: req.candidateSkills,
    education: (req.candidateEducation || []).map((e) => ({
      degree: e.degree,
      field: e.fieldOfStudy,
      institution: e.institution,
      endYear: e.endYear,
    })),
    workHistory: (req.candidateWorkHistory || []).map((w) => ({
      role: w.role,
      company: w.company,
      duration: w.duration,
      highlights: (w.highlights || []).slice(0, 4),
    })),
    projects: (req.candidateProjects || []).map((p) => ({
      title: p.title,
      technologies: p.technologies,
      description: (p.description || '').slice(0, 220),
    })),
    certifications: (req.candidateCertifications || []).map((c) => `${c.name} (${c.issuer})`),
  };

  const targetJobDossier = {
    title: req.jobTitle,
    designation: req.jobDesignation || req.jobTitle,
    company: req.companyName,
    experienceLevel: req.jobExperienceLevel || 'Not specified',
    minExperienceYears: req.jobMinExperienceYears ?? null,
    minEducation: req.jobMinEducation || 'Not specified',
    location: req.jobLocation || 'Not specified',
    locationType: req.jobLocationType || 'Not specified',
    requiredSkills: req.requiredSkills,
    niceToHaveSkills: req.niceToHaveSkills || [],
    technicalScope: (req.field1TechnicalScope || '').slice(0, 900),
    detailedDescription: (req.jobDetailedDescription || '').slice(0, 900),
  };

  const fullGapDossier = ga
    ? {
        overallMatchScore: ga.overallMatchScore,
        keywordMatchScore: ga.keywordMatchScore,
        semanticMatchScore: ga.semanticMatchScore,
        skillGapSeverity: ga.skillGapSeverity,
        dimensionScores: ga.dimensionScores || null,
        matchedRequiredSkills: ga.matchedRequiredSkills,
        missingRequiredSkills: ga.missingRequiredSkills,
        matchedNiceSkills: ga.matchedNiceSkills,
        missingNiceSkills: ga.missingNiceSkills,
        matchedImplicitSkillsFromJD: ga.matchedImplicitSkills || [],
        missingImplicitSkillsFromJD: ga.missingImplicitSkills || [],
        experienceGap: ga.experienceMatch,
        educationGap: ga.educationMatch || null,
        practicalProofGap: ga.practicalProofMatch || null,
        roleAndLocationGap: ga.roleAndLocationMatch || null,
        qualificationCapReason: ga.qualificationCapReason || null,
        diagnosticSummary: ga.gapSummaryList || [],
        systemFeedback: ga.aiFeedback,
      }
    : {
        matchedRequiredSkills: req.requiredSkills.filter((s) =>
          req.candidateSkills.some((cs) => cs.toLowerCase() === s.toLowerCase())
        ),
        missingRequiredSkills: req.missingSkills,
        note: 'Detailed multi-area gap scores unavailable; synthesize from candidate profile vs target job.',
      };

  return `You are a Principal AI Career Architect and Technical Recruiter.
Create a deeply personalized, concrete Career Mindmap & Learning Roadmap tailored SPECIFICALLY to this individual student's background and exact multi-area skill gap report for the target role.

CRITICAL PERSONALIZATION RULES (DO NOT OUTPUT GENERIC TEMPLATES):
1. Reference the student's ACTUAL background by name in your overview, phases, and project ideas (e.g., reference their real projects, degree/field, prior work roles/highlights, certifications, and matched skills).
2. Address EVERY gap in the multi-area gap analysis — not just missing technical skills, but also Experience/Seniority gaps, Education/Degree alignment gaps, Practical Proof (portfolio/certification) gaps, JD-implicit requirements, and Role/Location mismatches if any exist.
3. Propose practical portfolio projects that extend or connect the student's existing stack/projects with the missing target job technologies.
4. Set realistic totalEstimatedWeeks (between 2 and 16) and weeklyHoursRecommended based on the student's actual overallMatchScore and gap severity — DO NOT default everything to 4 weeks / 10 hours.
5. Make atsUnlockChecklist and interviewStrategy explicitly tailored to ${req.companyName}'s ${req.jobTitle} stack and this student's qualificationCapReason / gaps.

CANDIDATE FULL PROFILE DOSSIER:
${JSON.stringify(candidateProfileDossier, null, 2)}

TARGET JOB SPECIFICATION:
${JSON.stringify(targetJobDossier, null, 2)}

MULTI-AREA SKILL GAP ANALYSIS:
${JSON.stringify(fullGapDossier, null, 2)}

Return ONLY a strict JSON object matching this exact schema:
{
  "roadmapTitle": "Personalized Roadmap for ${candidateProfileDossier.name}: ${req.jobTitle} at ${req.companyName}",
  "overviewSummary": "3-4 sentence personalized diagnostic referencing the candidate's current match score, real experience/education/projects, qualification cap reason if any, and exact plan to cross 80% & 90% ATS thresholds.",
  "targetRole": "${req.jobTitle}",
  "targetCompany": "${req.companyName}",
  "currentSkillsVerified": ["matched skills and existing strengths from candidate profile"],
  "missingSkillsToAcquire": [
    {
      "skill": "Missing required or JD-implicit skill",
      "priority": "Critical" | "High" | "Medium",
      "reason": "Specific reason tied to ${req.jobTitle} and this student's gap"
    }
  ],
  "nonSkillGapsToAddress": [
    {
      "area": "Experience" | "Education" | "Practical Proof" | "Role & Location",
      "status": "Gap" | "Partial" | "Met",
      "gapDetail": "Exact gap observed from the student's profile vs job requirement",
      "remediationAction": "Concrete action the student can take (e.g. deploy proof project, earn cert, clarify remote/relocation, reframe work highlights)"
    }
  ],
  "mindmap": {
    "id": "goal",
    "label": "${req.jobTitle} at ${req.companyName}",
    "type": "goal",
    "details": "Personalized goal summary with current match score vs >= 80% unlock target",
    "children": [
      {
        "id": "current-branch",
        "label": "Your Verified Baseline",
        "type": "current_skills",
        "badge": "Profile Verified",
        "children": [
          { "id": "cur-1", "label": "Specific matched skill/project/role", "type": "current_skills", "details": "How it transfers to ${req.jobTitle}" }
        ]
      },
      {
        "id": "gap-branch",
        "label": "Multi-Area Gaps to Bridge",
        "type": "missing_skills",
        "badge": "Priority Focus",
        "children": [
          { "id": "gap-1", "label": "Specific skill or experience/proof gap", "type": "missing_skills", "details": "Why it blocks >= 80% score" }
        ]
      },
      {
        "id": "phases-branch",
        "label": "Personalized Execution Phases",
        "type": "phase",
        "children": [
          { "id": "ph-1", "label": "Phase 1 title", "type": "phase", "details": "Timeline & target milestone" }
        ]
      },
      {
        "id": "milestone-branch",
        "label": "Job Unlock & Interview Readiness",
        "type": "milestone",
        "badge": ">= 80% ATS Target",
        "children": [
          { "id": "ms-1", "label": "ATS Compatibility Unlocked", "type": "milestone", "details": "Concrete threshold target" }
        ]
      }
    ]
  },
  "steps": [
    {
      "phase": "Phase 1: Specific Title Tailored to This Gap",
      "targetSkills": ["Specific skills/areas covered in Phase 1"],
      "actionItems": ["Concrete step referencing student's existing profile/projects", "Concrete verification/testing step"],
      "resources": ["Specific docs/courses/tools for these skills"],
      "estimatedWeeks": 2,
      "practicalProject": "Specific project idea combining student's existing stack with missing skills for ${req.companyName}"
    }
  ],
  "actionPlan": [
    {
      "missingSkill": "Skill or gap item",
      "importance": "Critical" | "Recommended" | "Bonus",
      "learningAction": "Specific hands-on deliverable tailored to this student",
      "estimatedHours": 16
    }
  ],
  "atsUnlockChecklist": [
    "3-4 personalized steps referencing exact missing keywords, project metrics, or experience/education proof needed to pass 80%"
  ],
  "interviewStrategy": [
    "3-4 personalized interview prep topics linking the student's real past projects/roles to ${req.companyName}'s ${req.jobTitle} architecture"
  ],
  "weeklyHoursRecommended": 12,
  "totalEstimatedWeeks": 6
}`;
}

async function callGeminiDirectlyFromBrowser(
  apiKey: string,
  req: RoadmapRequest
): Promise<PersonalizedRoadmapResult> {
  const prompt = buildSystemPrompt(req);
  const models = ['gemini-4-hydrogen', 'gemini-3.1-flash-lite'];
  let lastError = 'Gemini API request failed';

  for (let i = 0; i < models.length; i++) {
    const model = models[i];
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: 'application/json',
            thinkingConfig: { thinkingLevel: 'LOW' },
          },
        }),
      }
    );

    if (response.ok) {
      const data = await response.json();
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
      const parsed = safeParseLLMJson(text);
      return normalizeRoadmapResult(
        parsed,
        req,
        `Google Gemini (${model}) · Personal BYOAK`,
        true,
        model
      );
    }

    lastError = await extractHttpErrorMessage(response, `Google Gemini (${model})`);
    // Fail over to gemini-3.1-flash-lite only on transient server/demand/rate-limit errors
    const isTransient = response.status === 503 || response.status === 500 || response.status === 502 || response.status === 504 || response.status === 429;
    if (!isTransient) {
      throw new Error(lastError);
    }
  }

  throw new Error(lastError);
}

async function callGrokDirectlyFromBrowser(
  apiKey: string,
  req: RoadmapRequest
): Promise<PersonalizedRoadmapResult> {
  const prompt = buildSystemPrompt(req);
  const model = 'grok-2-latest';

  const response = await fetch('https://api.x.ai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: 'You are an expert ATS career architect. Return strictly valid JSON.' },
        { role: 'user', content: prompt },
      ],
      temperature: 0.3,
    }),
  });

  if (!response.ok) {
    throw new Error(await extractHttpErrorMessage(response, 'xAI Grok'));
  }

  const data = await response.json();
  const content = data.choices?.[0]?.message?.content || '';
  const parsed = safeParseLLMJson(content);

  return normalizeRoadmapResult(parsed, req, `xAI Grok (${model}) · Personal BYOAK`, true, model);
}

async function callClaudeDirectlyFromBrowser(
  apiKey: string,
  req: RoadmapRequest
): Promise<PersonalizedRoadmapResult> {
  const prompt = buildSystemPrompt(req);
  const models = ['claude-3-5-sonnet-latest', 'claude-3-5-haiku-latest'];
  let lastErr = 'Anthropic Claude request failed';

  for (const model of models) {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true',
      },
      body: JSON.stringify({
        model,
        max_tokens: 3500,
        messages: [{ role: 'user', content: prompt }],
      }),
    });

    if (response.ok) {
      const data = await response.json();
      const content = data.content?.[0]?.text || '';
      const parsed = safeParseLLMJson(content);
      return normalizeRoadmapResult(parsed, req, `Anthropic Claude (${model}) · Personal BYOAK`, true, model);
    }

    lastErr = await extractHttpErrorMessage(response, `Anthropic Claude (${model})`);
    if (response.status !== 404 && response.status !== 529 && response.status !== 503) {
      throw new Error(lastErr);
    }
  }

  throw new Error(lastErr);
}

async function callOpenAIDirectlyFromBrowser(
  apiKey: string,
  req: RoadmapRequest
): Promise<PersonalizedRoadmapResult> {
  const prompt = buildSystemPrompt(req);
  const model = 'gpt-4o-mini';

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: 'You are an expert ATS career architect. Return strictly valid JSON.' },
        { role: 'user', content: prompt },
      ],
      response_format: { type: 'json_object' },
      temperature: 0.3,
    }),
  });

  if (!response.ok) {
    throw new Error(await extractHttpErrorMessage(response, 'OpenAI'));
  }

  const data = await response.json();
  const content = data.choices?.[0]?.message?.content || '';
  const parsed = safeParseLLMJson(content);

  return normalizeRoadmapResult(parsed, req, `OpenAI (${model}) · Personal BYOAK`, true, model);
}

async function callGroqDirectlyFromBrowser(
  apiKey: string,
  req: RoadmapRequest
): Promise<PersonalizedRoadmapResult> {
  const prompt = buildSystemPrompt(req);
  const model = 'llama-3.3-70b-versatile';

  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: 'You are an expert ATS career architect. Return strictly valid JSON.' },
        { role: 'user', content: prompt },
      ],
      response_format: { type: 'json_object' },
      temperature: 0.3,
    }),
  });

  if (!response.ok) {
    throw new Error(await extractHttpErrorMessage(response, 'Groq'));
  }

  const data = await response.json();
  const content = safeParseLLMJson(data.choices?.[0]?.message?.content || '');

  return normalizeRoadmapResult(content, req, `Groq (${model}) · Personal BYOAK`, true, model);
}

async function callOpenRouterDirectlyFromBrowser(
  apiKey: string,
  req: RoadmapRequest
): Promise<PersonalizedRoadmapResult> {
  const prompt = buildSystemPrompt(req);
  const model = 'meta-llama/llama-3.3-70b-instruct';

  const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
      'HTTP-Referer': typeof window !== 'undefined' ? window.location.origin : 'https://auraats.local',
      'X-Title': 'AuraATS Student BYOAK',
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: 'You are an expert ATS career architect. Return strictly valid JSON.' },
        { role: 'user', content: prompt },
      ],
      temperature: 0.3,
    }),
  });

  if (!response.ok) {
    throw new Error(await extractHttpErrorMessage(response, 'OpenRouter'));
  }

  const data = await response.json();
  const content = safeParseLLMJson(data.choices?.[0]?.message?.content || '');

  return normalizeRoadmapResult(content, req, `OpenRouter (${model}) · Personal BYOAK`, true, model);
}

function deriveMatchedAndMissing(req: RoadmapRequest) {
  const ga = req.gapAnalysis;
  const matched =
    ga?.matchedRequiredSkills && ga.matchedRequiredSkills.length > 0
      ? Array.from(new Set([...ga.matchedRequiredSkills, ...(ga.matchedImplicitSkills || [])]))
      : req.requiredSkills.filter((s) =>
          req.candidateSkills.some((cs) => cs.toLowerCase() === s.toLowerCase())
        );

  const combinedMissing = ga
    ? Array.from(
        new Set([
          ...(ga.missingRequiredSkills || []),
          ...(ga.missingImplicitSkills || []),
          ...(ga.missingNiceSkills || []).slice(0, 2),
        ])
      )
    : req.missingSkills;

  const missing =
    combinedMissing.length > 0
      ? combinedMissing
      : ['Production Architecture & System Reliability'];

  return { matched, missing };
}

function buildProfileAwareNonSkillGaps(req: RoadmapRequest): NonSkillGapAction[] {
  const ga = req.gapAnalysis;
  if (!ga) return [];
  const items: NonSkillGapAction[] = [];

  if (ga.experienceMatch && !ga.experienceMatch.isMet) {
    items.push({
      area: 'Experience & Seniority',
      status: 'Gap',
      gapDetail:
        ga.experienceMatch.gapDetail ||
        `${ga.experienceMatch.candidateYears} yrs vs ${ga.experienceMatch.requiredYears}+ yrs required`,
      remediationAction:
        'Ship 1–2 production-grade projects with architecture metrics and highlight measurable impact in your Work History bullets.',
    });
  }

  if (ga.educationMatch && !ga.educationMatch.isMet) {
    items.push({
      area: 'Education & Degree',
      status: 'Gap',
      gapDetail:
        ga.educationMatch.gapDetail ||
        `Required: ${ga.educationMatch.requiredLevel}; Candidate: ${ga.educationMatch.candidateHighestDegree || 'Not listed'}`,
      remediationAction:
        'Ensure your exact degree level, institution, and CS/relevant coursework or accredited certifications are explicitly listed in Profile Education.',
    });
  }

  if (ga.practicalProofMatch && ga.practicalProofMatch.score < 70) {
    items.push({
      area: 'Practical Proof (Projects & Certs)',
      status: ga.practicalProofMatch.score >= 45 ? 'Partial' : 'Gap',
      gapDetail: ga.practicalProofMatch.gapDetail,
      remediationAction: `Add live repository links and quantifiable engineering results demonstrating ${req.missingSkills.slice(0, 2).join(' & ') || req.jobTitle} depth.`,
    });
  }

  if (ga.roleAndLocationMatch && ga.roleAndLocationMatch.score < 75) {
    items.push({
      area: 'Role & Location Alignment',
      status: ga.roleAndLocationMatch.score >= 50 ? 'Partial' : 'Gap',
      gapDetail: ga.roleAndLocationMatch.gapDetail,
      remediationAction:
        ga.roleAndLocationMatch.locationStatus === 'Mismatch'
          ? `Clarify relocation availability or remote flexibility for ${req.jobLocation || req.jobLocationType || 'this role'} in your profile/cover note.`
          : `Align your profile headline and desired role with "${req.jobTitle}".`,
    });
  }

  return items;
}

function normalizeRoadmapResult(
  parsed: any,
  req: RoadmapRequest,
  providerLabel: string,
  isClientKey: boolean,
  usedModel?: string,
  apiError?: string
): PersonalizedRoadmapResult {
  const { matched, missing } = deriveMatchedAndMissing(req);
  const nonSkillFallback = buildProfileAwareNonSkillGaps(req);

  const mindmap =
    parsed?.mindmap && parsed.mindmap.id
      ? parsed.mindmap
      : generateDefaultMindmap(req, matched, missing, nonSkillFallback);

  const normalizedSteps =
    Array.isArray(parsed?.steps) && parsed.steps.length > 0
      ? parsed.steps.map((st: any, idx: number) => ({
          phase: String(st?.phase || `Phase ${idx + 1}`),
          targetSkills: Array.isArray(st?.targetSkills) ? st.targetSkills.map(String) : [],
          actionItems: Array.isArray(st?.actionItems) ? st.actionItems.map(String) : [],
          resources: Array.isArray(st?.resources) ? st.resources.map(String) : [],
          estimatedWeeks: Math.max(1, Number(st?.estimatedWeeks) || 2),
          practicalProject: String(st?.practicalProject || ''),
        }))
      : generateDefaultSteps(missing, req, nonSkillFallback);

  const totalWeeksFromSteps = normalizedSteps.reduce(
    (sum: number, s: { estimatedWeeks: number }) => sum + (s.estimatedWeeks || 2),
    0
  );

  return {
    providerUsed: providerLabel,
    usedModel,
    isClientKeyUsed: isClientKey,
    apiError,
    roadmapTitle:
      parsed?.roadmapTitle ||
      `Career Mindmap & Roadmap${req.candidateName ? ` for ${req.candidateName}` : ''}: ${req.jobTitle}`,
    overviewSummary:
      parsed?.overviewSummary ||
      buildProfileAwareOverview(req, matched, missing, nonSkillFallback),
    targetRole: parsed?.targetRole || req.jobTitle,
    targetCompany: parsed?.targetCompany || req.companyName,
    currentSkillsVerified:
      Array.isArray(parsed?.currentSkillsVerified) && parsed.currentSkillsVerified.length > 0
        ? parsed.currentSkillsVerified
        : matched,
    missingSkillsToAcquire:
      Array.isArray(parsed?.missingSkillsToAcquire) && parsed.missingSkillsToAcquire.length > 0
        ? parsed.missingSkillsToAcquire
        : missing.map((sk, idx) => ({
            skill: sk,
            priority: idx < 2 ? 'Critical' : idx < 4 ? 'High' : 'Medium',
            reason: `Required for ${req.jobTitle} at ${req.companyName} (${req.gapAnalysis ? `current match ${req.gapAnalysis.overallMatchScore}%` : 'missing from profile'})`,
          })),
    nonSkillGapsToAddress:
      Array.isArray(parsed?.nonSkillGapsToAddress) && parsed.nonSkillGapsToAddress.length > 0
        ? parsed.nonSkillGapsToAddress
        : nonSkillFallback,
    mindmap,
    steps: normalizedSteps,
    actionPlan:
      Array.isArray(parsed?.actionPlan) && parsed.actionPlan.length > 0
        ? parsed.actionPlan
        : generateDefaultActionPlan(missing, req),
    atsUnlockChecklist:
      Array.isArray(parsed?.atsUnlockChecklist) && parsed.atsUnlockChecklist.length > 0
        ? parsed.atsUnlockChecklist
        : buildProfileAwareAtsChecklist(req, missing, nonSkillFallback),
    interviewStrategy:
      Array.isArray(parsed?.interviewStrategy) && parsed.interviewStrategy.length > 0
        ? parsed.interviewStrategy
        : buildProfileAwareInterviewStrategy(req, matched, missing),
    weeklyHoursRecommended: Math.max(4, Number(parsed?.weeklyHoursRecommended) || (missing.length > 3 ? 12 : 8)),
    totalEstimatedWeeks: Math.max(2, Number(parsed?.totalEstimatedWeeks) || totalWeeksFromSteps || 4),
  };
}

function buildProfileAwareOverview(
  req: RoadmapRequest,
  matched: string[],
  missing: string[],
  nonSkillGaps: NonSkillGapAction[]
): string {
  const name = req.candidateName || 'Candidate';
  const scoreText = req.gapAnalysis ? `at ${req.gapAnalysis.overallMatchScore}% overall match` : 'for this role';
  const projectRef = req.candidateProjects?.[0]?.title
    ? ` Building on your existing "${req.candidateProjects[0].title}" work`
    : req.candidateWorkHistory?.[0]?.role
    ? ` Leveraging your ${req.candidateWorkHistory[0].role} experience`
    : '';
  const nonSkillNote =
    nonSkillGaps.length > 0
      ? ` Also resolves ${nonSkillGaps.map((g) => g.area).join(' & ')} alignment gaps.`
      : '';
  return `Personalized acceleration blueprint for ${name} targeting ${req.jobTitle} at ${req.companyName} (${scoreText}). You already bring ${matched.slice(0, 4).join(', ') || 'foundational engineering skills'}.${projectRef}, focus next on bridging ${missing.slice(0, 4).join(', ')} to clear the 80% ATS application gate.${nonSkillNote}`;
}

function buildProfileAwareAtsChecklist(
  req: RoadmapRequest,
  missing: string[],
  nonSkillGaps: NonSkillGapAction[]
): string[] {
  const items: string[] = [];
  if (req.gapAnalysis?.qualificationCapReason) {
    items.push(`Resolve active qualification cap: ${req.gapAnalysis.qualificationCapReason}`);
  }
  if (missing.length > 0) {
    items.push(`Ship hands-on proof & add verified keywords for: ${missing.slice(0, 4).join(', ')}.`);
  }
  if (nonSkillGaps.length > 0) {
    nonSkillGaps.slice(0, 2).forEach((g) => items.push(`${g.area}: ${g.remediationAction}`));
  }
  const baseProject = req.candidateProjects?.[0]?.title;
  if (baseProject) {
    items.push(`Update "${baseProject}" project highlights with measurable metrics aligned to ${req.jobTitle} and re-run ATS audit.`);
  } else {
    items.push(`Add 1–2 deployed portfolio projects with GitHub/live links to push Practical Proof & overall score above 80%.`);
  }
  return items;
}

function buildProfileAwareInterviewStrategy(
  req: RoadmapRequest,
  matched: string[],
  missing: string[]
): string[] {
  const items: string[] = [];
  const pastRole = req.candidateWorkHistory?.[0];
  const pastProj = req.candidateProjects?.[0];
  if (pastRole) {
    items.push(`Connect your ${pastRole.role} work at ${pastRole.company} directly to ${req.companyName}'s ${req.jobTitle} architecture.`);
  }
  if (pastProj) {
    items.push(`Walk interviewers through technical trade-offs in "${pastProj.title}" (${pastProj.technologies.slice(0, 3).join(', ')}) and how you would extend it with ${missing[0] || req.requiredSkills[0]}.`);
  }
  if (matched.length > 0) {
    items.push(`Lead with deep mastery in your verified strengths (${matched.slice(0, 3).join(', ')}) before addressing newly acquired ${missing.slice(0, 2).join(' & ')} workflows.`);
  }
  items.push(`Prepare system design & testing edge-case walkthroughs tailored to ${req.jobExperienceLevel || 'the target level'} expectations at ${req.companyName}.`);
  return items;
}

function generateDefaultMindmap(
  req: RoadmapRequest,
  matched: string[],
  missing: string[],
  nonSkillGaps: NonSkillGapAction[]
): MindmapNode {
  const gapChildren: MindmapNode[] = missing.map((sk, idx) => ({
    id: `gap-${idx}`,
    label: sk,
    type: 'missing_skills',
    status: 'planned' as const,
    details: idx === 0 ? `Mandatory gap for ${req.jobTitle}` : 'Required competency to clear 80% gate',
    badge: idx < 2 ? 'Critical' : 'High Priority',
  }));

  nonSkillGaps.forEach((ng, idx) => {
    gapChildren.push({
      id: `ngap-${idx}`,
      label: `${ng.area} (${ng.status})`,
      type: 'missing_skills',
      status: 'planned' as const,
      details: `${ng.gapDetail} — Action: ${ng.remediationAction}`,
      badge: 'Profile Gap',
    });
  });

  const existingProofLabel = req.candidateProjects?.[0]?.title
    ? `Project: ${req.candidateProjects[0].title}`
    : req.candidateWorkHistory?.[0]?.role
    ? `Role: ${req.candidateWorkHistory[0].role}`
    : `${req.candidateExperienceYears} yr(s) experience`;

  return {
    id: 'goal-root',
    label: `${req.jobTitle} at ${req.companyName}`,
    type: 'goal',
    details: `Target Career Position${req.gapAnalysis ? ` (Current: ${req.gapAnalysis.overallMatchScore}% vs >= 80% Unlock)` : ''}`,
    badge: 'Target Goal',
    children: [
      {
        id: 'branch-current',
        label: 'Your Verified Baseline',
        type: 'current_skills',
        badge: `${matched.length} Verified`,
        details: 'Verified skills, projects & roles from your profile',
        children:
          matched.length > 0
            ? matched.map((sk, idx) => ({
                id: `cur-${idx}`,
                label: sk,
                type: 'current_skills',
                status: 'completed' as const,
                details: `Verified in ${req.candidateName || 'your'} profile/resume`,
                badge: 'Matched',
              }))
            : [
                {
                  id: 'cur-base',
                  label: existingProofLabel,
                  type: 'current_skills',
                  status: 'completed' as const,
                  details: req.candidateHeadline || 'Foundational engineering baseline',
                  badge: 'Baseline',
                },
              ],
      },
      {
        id: 'branch-missing',
        label: 'Skill & Profile Gaps to Bridge',
        type: 'missing_skills',
        badge: `${gapChildren.length} Gaps`,
        details: 'Skills and multi-area gaps blocking >= 80% threshold',
        children: gapChildren,
      },
      {
        id: 'branch-phases',
        label: 'How to Reach Goal',
        type: 'phase',
        badge: `${missing.length > 3 ? 6 : 4}-Week Path`,
        details: 'Profile-specific curriculum & portfolio milestones',
        children: generateDefaultSteps(missing, req, nonSkillGaps).map((st, idx) => ({
          id: `ph-${idx + 1}`,
          label: st.phase,
          type: 'phase',
          status: idx === 0 ? ('in_progress' as const) : ('planned' as const),
          details: st.practicalProject,
          badge: `~${st.estimatedWeeks}w`,
        })),
      },
      {
        id: 'branch-milestone',
        label: 'Target Career Unlock Milestone',
        type: 'milestone',
        badge: '>= 80% ATS Score',
        details: 'Direct 1-Click Application & Recruiter Inquiry Eligibility',
        children: [
          {
            id: 'ms-apply',
            label: 'Unlock Direct Application (>=80%)',
            type: 'milestone',
            status: 'planned' as const,
            details: req.gapAnalysis?.qualificationCapReason || 'Submit profile directly once gaps are closed',
          },
          {
            id: 'ms-interview',
            label: `Crack ${req.companyName} Interview`,
            type: 'milestone',
            status: 'planned' as const,
            details: `Present portfolio integrating ${missing.slice(0, 2).join(' & ')}`,
          },
        ],
      },
    ],
  };
}

function generateDefaultSteps(
  missing: string[],
  req: RoadmapRequest,
  nonSkillGaps: NonSkillGapAction[]
) {
  const splitIdx = Math.max(1, Math.ceil(missing.length / 2));
  const phase1Skills = missing.slice(0, splitIdx);
  const phase2Skills = missing.slice(splitIdx);
  const existingAnchor = req.candidateProjects?.[0]?.title
    ? `extending your "${req.candidateProjects[0].title}" project`
    : req.candidateSkills.length > 0
    ? `connecting with your ${req.candidateSkills.slice(0, 2).join(' + ')} stack`
    : `focused on ${req.jobTitle}`;

  const steps = [
    {
      phase: `Phase 1: Bridge Core ${phase1Skills.slice(0, 2).join(' & ')} Gaps`,
      targetSkills: phase1Skills,
      actionItems: [
        `Master core concepts & production patterns for ${phase1Skills.join(', ')}`,
        `Build a testable module ${existingAnchor} that demonstrates ${phase1Skills[0] || req.jobTitle}`,
        ...(nonSkillGaps[0] ? [`Address ${nonSkillGaps[0].area}: ${nonSkillGaps[0].remediationAction}`] : []),
      ],
      resources: [
        `Official ${phase1Skills[0] || req.jobTitle} Documentation`,
        'Hands-on Sandbox Labs & Test Suites',
      ],
      estimatedWeeks: missing.length > 3 ? 3 : 2,
      practicalProject: `${req.jobTitle} Accelerator Prototype using ${[...req.candidateSkills.slice(0, 2), ...phase1Skills.slice(0, 2)].join(' + ')}`,
    },
    {
      phase: `Phase 2: ${phase2Skills.length ? phase2Skills.slice(0, 2).join(' & ') + ' Integration' : 'Production Proof'} & ATS Re-Audit`,
      targetSkills: phase2Skills.length ? phase2Skills : phase1Skills,
      actionItems: [
        `Deploy a public end-to-end showcase for ${req.companyName}'s ${req.jobTitle} domain (${req.jobLocationType || 'Cloud'})`,
        'Document architecture benchmarks, latency/test metrics, and verified keywords in your Student Profile & Resume',
        ...(nonSkillGaps[1] ? [`Address ${nonSkillGaps[1].area}: ${nonSkillGaps[1].remediationAction}`] : []),
      ],
      resources: [
        `${req.companyName} Domain System Design Case Studies`,
        'AuraATS Profile & Resume Re-Audit Checker',
      ],
      estimatedWeeks: 2,
      practicalProject: `Deployed ${req.companyName}-Aligned Portfolio App featuring ${(phase2Skills.length ? phase2Skills : phase1Skills).slice(0, 2).join(' & ')}`,
    },
  ];

  return steps;
}

function generateDefaultActionPlan(missing: string[], req: RoadmapRequest): BridgeActionItem[] {
  return missing.map((sk, idx) => ({
    missingSkill: sk,
    importance: idx < 2 ? 'Critical' : 'Recommended',
    learningAction: `Build & document a verifiable deliverable using ${sk} tailored to ${req.jobTitle} (${req.companyName})`,
    estimatedHours: 12 + idx * 4,
  }));
}

function generateLocalizedAgenticRoadmap(
  req: RoadmapRequest,
  _activeProvider: string,
  apiError?: string
): PersonalizedRoadmapResult {
  const { matched, missing } = deriveMatchedAndMissing(req);
  const nonSkillGaps = buildProfileAwareNonSkillGaps(req);
  const providerLabel = apiError
    ? 'Profile-Aware Fallback (BYOAK Key Call Failed)'
    : 'Profile-Aware Local Synthesizer (No Key Set)';

  return {
    providerUsed: providerLabel,
    isClientKeyUsed: false,
    apiError,
    roadmapTitle: `Career Mindmap & Roadmap${req.candidateName ? ` for ${req.candidateName}` : ''}: ${req.jobTitle}`,
    overviewSummary: buildProfileAwareOverview(req, matched, missing, nonSkillGaps),
    targetRole: req.jobTitle,
    targetCompany: req.companyName,
    currentSkillsVerified: matched.length > 0 ? matched : req.candidateSkills.slice(0, 5),
    missingSkillsToAcquire: missing.map((sk, idx) => ({
      skill: sk,
      priority: idx < 2 ? 'Critical' : idx < 4 ? 'High' : 'Medium',
      reason: `Required for ${req.jobTitle} at ${req.companyName}${req.gapAnalysis ? ` (current match ${req.gapAnalysis.overallMatchScore}%)` : ''}`,
    })),
    nonSkillGapsToAddress: nonSkillGaps,
    mindmap: generateDefaultMindmap(req, matched, missing, nonSkillGaps),
    steps: generateDefaultSteps(missing, req, nonSkillGaps),
    actionPlan: generateDefaultActionPlan(missing, req),
    atsUnlockChecklist: buildProfileAwareAtsChecklist(req, missing, nonSkillGaps),
    interviewStrategy: buildProfileAwareInterviewStrategy(req, matched, missing),
    weeklyHoursRecommended: missing.length > 3 ? 12 : 8,
    totalEstimatedWeeks: missing.length > 3 ? 5 : 4,
  };
}
