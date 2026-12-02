import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";
import crypto from "crypto";

export type ParserEngineType = "auto" | "self" | "gemini" | "grok" | "openrouter" | "hybrid" | "minilm-v3";

export const PRIMARY_GEMINI_MODEL = "gemini-4-hydrogen";
export const FALLBACK_GEMINI_MODEL = "gemini-3.1-flash-lite";

// Circuit-breaker & response caches to prevent 429/503 loops & duplicate quota burn
let geminiCooldownUntil = 0;
let geminiCooldownReason = "";
const parseResponseCache = new Map<string, { parsed: any; providerUsed: string }>();
const matchResponseCache = new Map<string, { jobUsed: any; analysis: any; providerUsed: string }>();

function makeCacheKey(parts: string[]): string {
  return crypto.createHash("sha256").update(parts.join("::")).digest("hex").slice(0, 32);
}

function setBoundedCache<T>(cache: Map<string, T>, key: string, value: T, maxSize = 60) {
  if (cache.size >= maxSize) {
    const firstKey = cache.keys().next().value;
    if (firstKey) cache.delete(firstKey);
  }
  cache.set(key, value);
}

export function isGeminiInCooldown(): boolean {
  return Date.now() < geminiCooldownUntil;
}

function extractReadableMessage(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith("{")) {
    try {
      const parsed = JSON.parse(trimmed);
      const msg = parsed?.error?.message || parsed?.message;
      if (typeof msg === "string" && msg.trim()) {
        return msg.replace(/\s+/g, " ").trim().slice(0, 140);
      }
    } catch {
      // Partial JSON string; extract message field if present
      const m = trimmed.match(/"message"\s*:\s*"([^"]{1,140})/);
      if (m?.[1]) return m[1].replace(/\s+/g, " ").trim();
    }
  }
  return trimmed.replace(/[{}"[\]]/g, " ").replace(/\s+/g, " ").trim().slice(0, 140);
}

export function isTransientGeminiError(err: any): boolean {
  const raw = String(err?.message || err || "").toLowerCase();
  const status = Number(err?.status ?? err?.code ?? 0);
  if (status === 503 || status === 500 || status === 502 || status === 504) return true;
  return (
    raw.includes("503") ||
    raw.includes("unavailable") ||
    raw.includes("high demand") ||
    raw.includes("overloaded") ||
    raw.includes("timed out") ||
    raw.includes("econnreset") ||
    raw.includes("etimedout") ||
    raw.includes("502") ||
    raw.includes("504")
  );
}

export function handleGeminiError(err: any): { isQuotaOrAuth: boolean; shortReason: string } {
  const raw = String(err?.message || err || "");
  const lower = raw.toLowerCase();
  const is429 = raw.includes("429") || raw.includes("RESOURCE_EXHAUSTED") || lower.includes("quota exceeded");
  const isAuth = raw.includes("401") || raw.includes("403") || raw.includes("API_KEY_INVALID") || raw.includes("PERMISSION_DENIED");
  const isTransient = isTransientGeminiError(err);

  if (is429) {
    const retryMatch = raw.match(/retryDelay["']?\s*:\s*["']?(\d+)s/i);
    const cooldownSecs = retryMatch ? Math.min(3600, Math.max(120, parseInt(retryMatch[1], 10))) : 900;
    geminiCooldownUntil = Date.now() + cooldownSecs * 1000;
    geminiCooldownReason = `Quota cooldown active (${Math.round(cooldownSecs / 60)}m)`;
    return { isQuotaOrAuth: true, shortReason: geminiCooldownReason };
  }

  if (isAuth) {
    geminiCooldownUntil = Date.now() + 10 * 60 * 1000;
    geminiCooldownReason = "Gemini API key unavailable";
    return { isQuotaOrAuth: true, shortReason: geminiCooldownReason };
  }

  if (isTransient) {
    geminiCooldownUntil = Date.now() + 60 * 1000;
    geminiCooldownReason = "Gemini temporarily busy (60s cooldown)";
    return { isQuotaOrAuth: false, shortReason: geminiCooldownReason };
  }

  return { isQuotaOrAuth: false, shortReason: extractReadableMessage(raw) || "Gemini request unavailable" };
}

export async function generateGeminiWithRetry(
  ai: GoogleGenAI,
  params: { contents: any; config?: any },
  label: string,
  timeoutMs = 12000
): Promise<any> {
  const perAttemptTimeout = Math.min(timeoutMs, 10000);
  const attempts: Array<{ model: string; delayMs: number }> = [
    { model: PRIMARY_GEMINI_MODEL, delayMs: 0 },
    { model: FALLBACK_GEMINI_MODEL, delayMs: 300 },
  ];

  let lastErr: any = null;
  for (let i = 0; i < attempts.length; i++) {
    const attempt = attempts[i];
    if (attempt.delayMs > 0) {
      await new Promise((r) => setTimeout(r, attempt.delayMs));
    }
    const mergedConfig = {
      ...(params.config || {}),
      thinkingConfig: params.config?.thinkingConfig || { thinkingLevel: ThinkingLevel.LOW },
    };
    try {
      return await withTimeout(
        ai.models.generateContent({
          model: attempt.model,
          contents: params.contents,
          config: mergedConfig,
        }),
        perAttemptTimeout,
        `${label} (${attempt.model})`
      );
    } catch (err: any) {
      lastErr = err;
      // Only fall back to secondary Gemini model on transient 5xx/503/timeout errors
      if (!isTransientGeminiError(err)) {
        throw err;
      }
    }
  }
  throw lastErr;
}

// Broad Technical & Domain Taxonomy Dictionary
export const TECH_TAXONOMY: Record<string, string[]> = {
  Languages: [
    "TypeScript", "JavaScript", "Python", "Java", "C++", "C#", "Go", "Golang", "Rust", "PHP",
    "Ruby", "Kotlin", "Swift", "HTML", "HTML5", "CSS", "CSS3", "SQL", "R", "Scala", "Dart", "Bash", "Shell", "PowerShell"
  ],
  Frameworks: [
    "React", "React.js", "Next.js", "Vue", "Vue.js", "Angular", "Express", "Express.js", "Node.js",
    "FastAPI", "Django", "Flask", "Spring Boot", "Laravel", "Svelte", "Tailwind CSS", "Bootstrap",
    "GraphQL", "REST API", "NestJS", "Redux", "Zustand", "Prisma", "Drizzle", "jQuery", "ASP.NET", ".NET"
  ],
  Databases: [
    "PostgreSQL", "MySQL", "MongoDB", "Redis", "SQLite", "Firestore", "Firebase", "Supabase",
    "DynamoDB", "Cassandra", "Pinecone", "ChromaDB", "Vector DB", "Elasticsearch", "Neo4j", "Oracle", "SQL Server"
  ],
  CloudDevOps: [
    "Docker", "Kubernetes", "AWS", "Amazon Web Services", "GCP", "Google Cloud", "Azure",
    "Terraform", "CI/CD", "GitHub Actions", "Jenkins", "Nginx", "Linux", "Vercel", "Cloudflare",
    "Ansible", "Helm", "ArgoCD", "Prometheus", "Grafana", "Datadog"
  ],
  AIML: [
    "PyTorch", "TensorFlow", "LLM", "Gemini API", "OpenAI API", "LangChain", "LlamaIndex",
    "RAG", "Vector Search", "Machine Learning", "Deep Learning", "NLP", "Hugging Face", "HuggingFace",
    "Scikit-Learn", "Pandas", "NumPy", "Keras", "OpenCV", "Transformers", "QLoRA", "LoRA", "Computer Vision"
  ],
  TestingMethodologies: [
    "Jest", "Cypress", "Playwright", "Mocha", "PyTest", "Selenium", "Agile", "Scrum", "TDD",
    "System Architecture", "Microservices", "OOP", "Git", "GitHub", "Jira", "Webpack", "Vite", "Figma", "Storybook"
  ]
};

const SOFT_SKILLS_POOL = [
  "Communication", "Leadership", "Problem Solving", "Teamwork", "Agile Collaboration",
  "Critical Thinking", "Adaptability", "Time Management", "Project Management", "Product Strategy",
  "Mentoring", "Stakeholder Management"
];

const CERTIFICATIONS_POOL = [
  "AWS Certified Developer", "AWS Certified Solutions Architect", "Google Cloud Professional",
  "Certified Scrum Master", "PMP", "DeepLearning.AI", "TensorFlow Certified", "CompTIA Security+", "CKA"
];

const SKILL_ALIASES: Record<string, string> = {
  "js": "JavaScript",
  "ts": "TypeScript",
  "reactjs": "React",
  "react.js": "React",
  "nextjs": "Next.js",
  "nodejs": "Node.js",
  "expressjs": "Express",
  "express.js": "Express",
  "vuejs": "Vue",
  "vue.js": "Vue",
  "postgres": "PostgreSQL",
  "mongo": "MongoDB",
  "k8s": "Kubernetes",
  "amazon web services": "AWS",
  "google cloud": "GCP",
  "google cloud platform": "GCP",
  "golang": "Go",
  "tailwindcss": "Tailwind CSS",
  "tailwind": "Tailwind CSS",
  "huggingface": "Hugging Face",
  "ml": "Machine Learning",
  "dl": "Deep Learning",
  "vector database": "Vector DB",
  "vector databases": "Vector DB",
  "vector dbs": "Vector DB",
  "restful apis": "REST API",
  "rest apis": "REST API",
};

export function normalizeSkillToken(skill: string): string {
  const cleaned = skill.trim().toLowerCase();
  return (SKILL_ALIASES[cleaned] || skill.trim()).toLowerCase();
}

export function isValidApiKey(key?: string | null): key is string {
  if (!key) return false;
  const trimmed = key.trim().replace(/^["']|["']$/g, "");
  if (trimmed.length < 12) return false;
  if (/^[•*]+$/.test(trimmed) || trimmed.includes("••••")) return false;
  if (/^(your_|placeholder|example|replace_|changeme|sk-xxx)/i.test(trimmed)) return false;
  return true;
}

export async function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function safeJsonParse(raw: string): any {
  const trimmed = (raw || "").trim();
  const unwrapped = trimmed.replace(/^```json\s*/i, "").replace(/^```\s*/i, "").replace(/```\s*$/i, "").trim();
  try {
    return JSON.parse(unwrapped);
  } catch {
    const firstBrace = unwrapped.indexOf("{");
    const lastBrace = unwrapped.lastIndexOf("}");
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      return JSON.parse(unwrapped.slice(firstBrace, lastBrace + 1));
    }
    throw new Error("Invalid JSON returned by LLM provider");
  }
}

// -------------------------------------------------------------
// 1. TRUTHFUL IN-HOUSE DETERMINISTIC NLP PARSER (Self Engine)
// Never fabricates unmentioned skills, companies, or degrees.
// -------------------------------------------------------------
export function parseSelfEngine(text: string, fileName: string) {
  const cleanText = (text || "").trim();
  const lines = cleanText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const textLower = cleanText.toLowerCase();

  // Contact Info Extraction
  const emailRegex = /([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/i;
  const emailMatch = cleanText.match(emailRegex);
  const email = emailMatch ? emailMatch[1] : "";

  const phoneRegex = /(?:\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/;
  const phoneMatch = cleanText.match(phoneRegex);
  const phone = phoneMatch ? phoneMatch[0].trim() : "";

  // Full Name Detection from top lines
  let fullName = "Candidate Profile";
  for (const line of lines.slice(0, 6)) {
    const lower = line.toLowerCase();
    if (
      !line.includes("@") &&
      !line.match(/\d{3}/) &&
      !lower.includes("resume") &&
      !lower.includes("curriculum") &&
      !lower.includes("summary") &&
      !lower.includes("profile") &&
      !lower.includes("http") &&
      line.length >= 3 &&
      line.length <= 45
    ) {
      const cleanedName = line.replace(/[^a-zA-Z\s.-]/g, "").trim();
      if (cleanedName.length >= 3) {
        fullName = cleanedName;
        break;
      }
    }
  }

  // Tech Skills Taxonomy Matching
  const detectedTech: string[] = [];
  const detectedTools: string[] = [];

  Object.entries(TECH_TAXONOMY).forEach(([category, skills]) => {
    skills.forEach((skill) => {
      const escaped = skill.replace(/[-/\\^$*+?.()|[\]{}]/g, "\\$&");
      const regex = new RegExp(`(^|[^a-zA-Z0-9])${escaped}([^a-zA-Z0-9]|$)`, "i");
      if (regex.test(cleanText)) {
        if (category === "CloudDevOps" || category === "TestingMethodologies") {
          if (!detectedTools.includes(skill)) detectedTools.push(skill);
        } else {
          if (!detectedTech.includes(skill)) detectedTech.push(skill);
        }
      }
    });
  });

  // Also parse explicit "Skills:" lines for domain-specific terms not in taxonomy
  lines.forEach((line) => {
    if (/^(skills|technical skills|core competencies|tech stack|technologies)\s*[:\-]/i.test(line)) {
      const afterColon = line.split(/[:\-]/).slice(1).join(":");
      afterColon.split(/[,|•·/]+/).forEach((rawItem) => {
        const cleaned = rawItem.trim();
        if (cleaned.length >= 2 && cleaned.length <= 36 && /[a-zA-Z]/.test(cleaned)) {
          const alreadyHas =
            detectedTech.some((s) => normalizeSkillToken(s) === normalizeSkillToken(cleaned)) ||
            detectedTools.some((s) => normalizeSkillToken(s) === normalizeSkillToken(cleaned));
          if (!alreadyHas) {
            detectedTech.push(cleaned);
          }
        }
      });
    }
  });

  const detectedSoft = SOFT_SKILLS_POOL.filter((s) => new RegExp(`\\b${s}\\b`, "i").test(cleanText));
  const detectedCerts = CERTIFICATIONS_POOL.filter((c) => new RegExp(`\\b${c}\\b`, "i").test(cleanText));

  const workExperience = extractWorkExperienceSelf(lines);
  const education = extractEducationSelf(lines);

  // Extract summary from real summary block or intro lines
  let summary = "";
  const summaryIdx = lines.findIndex((l) => /^(summary|professional summary|about|profile|objective)\b/i.test(l));
  if (summaryIdx >= 0) {
    summary = lines.slice(summaryIdx + 1, summaryIdx + 4).join(" ").slice(0, 320);
  }
  if (!summary) {
    summary = lines.slice(1, 4).join(" ").slice(0, 260);
  }
  if (!summary) {
    summary = "Resume text parsed without an explicit summary paragraph.";
  }

  // Truthful ATS Health Score calculation (0-98, no fake inflation)
  let score = 20;
  const formattingIssues: string[] = [];
  const strengths: string[] = [];
  const improvements: string[] = [];

  if (cleanText.length >= 250) score += 10;
  if (cleanText.length >= 600) {
    score += 10;
    strengths.push("Comprehensive resume content depth detected.");
  } else {
    formattingIssues.push("Resume text is brief. Expand experience highlights with concrete technical deliverables.");
  }

  if (emailMatch) {
    score += 10;
    strengths.push("Valid email address extracted cleanly.");
  } else {
    formattingIssues.push("No clear email address detected for ATS recruiter outreach.");
  }

  if (phoneMatch) {
    score += 8;
  } else {
    formattingIssues.push("Phone number not detected in standard format.");
  }

  const totalSkillCount = detectedTech.length + detectedTools.length;
  if (totalSkillCount >= 8) {
    score += 20;
    strengths.push(`Strong skill coverage across ${[...detectedTech, ...detectedTools].slice(0, 4).join(", ")}.`);
  } else if (totalSkillCount >= 3) {
    score += 12;
    strengths.push(`Identified ${totalSkillCount} technical & tooling keywords.`);
    improvements.push("Add more role-specific frameworks, databases, and tooling keywords.");
  } else {
    score += Math.min(6, totalSkillCount * 2);
    formattingIssues.push("Low technical keyword density detected. Add a clear Technical Skills section.");
  }

  if (workExperience.length >= 1) {
    score += 12;
    strengths.push("Chronological work experience entries identified.");
  } else {
    formattingIssues.push("No distinct Work Experience entries with roles/dates detected.");
    improvements.push("Include structured Work Experience entries with role title, organization, and dates.");
  }

  if (education.length >= 1) {
    score += 5;
    strengths.push("Education credentials detected.");
  } else {
    improvements.push("Include an explicit Education section with degree and institution.");
  }

  const hasMetrics = /([0-9]+%|\$[0-9]+|\b\d+x\b|\breduced\b|\bincreased\b|\bimproved\b|\bscaled\b)/i.test(cleanText);
  if (hasMetrics) {
    score += 5;
    strengths.push("Quantifiable impact metrics included in experience highlights.");
  } else {
    improvements.push("Add measurable outcomes (e.g., '% latency reduction', 'revenue/scale metrics').");
  }

  const atsHealthScore = Math.min(98, Math.max(20, score));
  const keywordVector = Array.from(new Set([...detectedTech, ...detectedTools, ...detectedSoft])).slice(0, 18);

  return {
    id: "res_self_" + Date.now(),
    fileName,
    uploadedAt: new Date().toISOString(),
    rawText: cleanText,
    fullName,
    email: email || "Not detected",
    phone: phone || "Not detected",
    summary,
    extractedSkills: {
      technical: detectedTech,
      soft: detectedSoft,
      tools: detectedTools,
      certifications: detectedCerts,
    },
    workExperience,
    education,
    atsHealthScore,
    formattingIssues,
    strengths: strengths.length ? strengths : ["Readable plain text extracted for ATS indexing."],
    improvements: improvements.length ? improvements : ["Tailor top skills and bullet points directly to your target job description."],
    keywordVector,
  };
}

function extractWorkExperienceSelf(lines: string[]) {
  const experiences: Array<{
    company: string;
    role: string;
    startDate: string;
    endDate: string;
    current: boolean;
    highlights: string[];
  }> = [];

  const roleKeywords = [
    "engineer", "developer", "architect", "lead", "intern", "analyst",
    "manager", "consultant", "scientist", "specialist", "designer", "administrator"
  ];
  const dateRangeRegex = /\b((?:19|20)\d{2})\s*(?:[-–—to]+\s*((?:19|20)\d{2}|present|current))?\b/i;

  let currentExp: any = null;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const lower = line.toLowerCase();
    const isBullet = /^[•\-*▪]/.test(line);
    const hasRole = !isBullet && roleKeywords.some((rk) => lower.includes(rk));
    const dateMatch = line.match(dateRangeRegex);

    if (hasRole && line.length < 110 && (dateMatch || line.includes("—") || line.includes("|") || line.includes(" at "))) {
      if (currentExp) experiences.push(currentExp);
      const parts = line.split(/\s*[—–|@]\s*|\s+at\s+/i);
      const roleTitle = (parts[0] || line).replace(dateRangeRegex, "").trim();
      const companyPart = (parts[1] || "").replace(dateRangeRegex, "").trim();

      currentExp = {
        role: roleTitle || line.slice(0, 60),
        company: companyPart || "Organization listed in resume",
        startDate: dateMatch?.[1] || "",
        endDate: dateMatch?.[2] || (lower.includes("present") ? "Present" : ""),
        current: /present|current/i.test(line),
        highlights: [],
      };
    } else if (currentExp && isBullet) {
      currentExp.highlights.push(line.replace(/^[•\-*▪]\s*/, "").trim());
    }
  }
  if (currentExp) experiences.push(currentExp);

  return experiences;
}

function extractEducationSelf(lines: string[]) {
  const education: Array<{
    institution: string;
    degree: string;
    fieldOfStudy: string;
    startYear: string;
    endYear: string;
    grade?: string;
  }> = [];

  const degreeKeywords = [
    "bachelor", "master", "phd", "b.s", "bs ", "m.s", "ms ", "b.tech", "m.tech",
    "b.sc", "m.sc", "associate", "diploma", "university", "college", "institute"
  ];
  const yearRegex = /\b((?:19|20)\d{2})\b/g;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const lower = line.toLowerCase();
    if (degreeKeywords.some((dk) => lower.includes(dk)) && line.length < 120) {
      const years = line.match(yearRegex) || [];
      education.push({
        institution: lines[i + 1] && lines[i + 1].length < 80 ? lines[i + 1] : line,
        degree: line,
        fieldOfStudy: lower.includes("computer") ? "Computer Science" : lower.includes("software") ? "Software Engineering" : "",
        startYear: years[0] || "",
        endYear: years[1] || years[0] || "",
      });
      if (education.length >= 2) break;
    }
  }
  return education;
}

// -------------------------------------------------------------
// 2. GEMINI LLM PARSER ENGINE (gemini-4-hydrogen)
// -------------------------------------------------------------
export async function parseGeminiStrict(text: string, fileName: string, ai: GoogleGenAI | null) {
  if (!ai) {
    throw new Error("Gemini API client not configured");
  }
  if (isGeminiInCooldown()) {
    throw new Error(geminiCooldownReason || "Gemini quota cooldown active");
  }

  const prompt = `Analyze the following resume text as an expert ATS parser and talent evaluator. Extract ONLY facts, skills, experience, and education actually present in the text. Do NOT fabricate unmentioned skills or companies. Return structured JSON according to the schema.

Resume Text:
"""
${text.slice(0, 12000)}
"""`;

  let response: any;
  try {
    response = await generateGeminiWithRetry(
      ai,
      {
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              fullName: { type: Type.STRING },
              email: { type: Type.STRING },
              phone: { type: Type.STRING },
              summary: { type: Type.STRING },
              extractedSkills: {
                type: Type.OBJECT,
                properties: {
                  technical: { type: Type.ARRAY, items: { type: Type.STRING } },
                  soft: { type: Type.ARRAY, items: { type: Type.STRING } },
                  tools: { type: Type.ARRAY, items: { type: Type.STRING } },
                  certifications: { type: Type.ARRAY, items: { type: Type.STRING } },
                },
                required: ["technical", "soft", "tools", "certifications"],
              },
              workExperience: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    company: { type: Type.STRING },
                    role: { type: Type.STRING },
                    startDate: { type: Type.STRING },
                    endDate: { type: Type.STRING },
                    current: { type: Type.BOOLEAN },
                    highlights: { type: Type.ARRAY, items: { type: Type.STRING } },
                  },
                  required: ["company", "role", "startDate", "endDate", "current", "highlights"],
                },
              },
              education: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    institution: { type: Type.STRING },
                    degree: { type: Type.STRING },
                    fieldOfStudy: { type: Type.STRING },
                    startYear: { type: Type.STRING },
                    endYear: { type: Type.STRING },
                  },
                  required: ["institution", "degree", "fieldOfStudy", "startYear", "endYear"],
                },
              },
              atsHealthScore: { type: Type.NUMBER },
              formattingIssues: { type: Type.ARRAY, items: { type: Type.STRING } },
              strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
              improvements: { type: Type.ARRAY, items: { type: Type.STRING } },
              keywordVector: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: [
              "fullName", "email", "summary", "extractedSkills", "workExperience",
              "education", "atsHealthScore", "formattingIssues", "strengths", "improvements", "keywordVector"
            ],
          },
        },
      },
      "Gemini resume parser",
      15000
    );
  } catch (err: any) {
    const info = handleGeminiError(err);
    throw new Error(info.shortReason);
  }

  const parsedJson = safeJsonParse(response.text || "{}");
  return {
    id: "res_gemini_" + Date.now(),
    fileName,
    uploadedAt: new Date().toISOString(),
    rawText: text,
    ...parsedJson,
  };
}

export async function parseGeminiEngine(text: string, fileName: string, ai: GoogleGenAI | null) {
  try {
    return await parseGeminiStrict(text, fileName, ai);
  } catch (err: any) {
    console.log("[ResumeParser] Gemini fallback active:", err?.message || "Using deterministic parser");
    return parseSelfEngine(text, fileName);
  }
}

// -------------------------------------------------------------
// 3. GROQ / xAI GROK PARSER ENGINE
// -------------------------------------------------------------
const RESUME_JSON_SYSTEM_PROMPT = `You are an expert ATS Resume Parser. Extract ONLY factual information actually present in the resume text without fabricating unmentioned skills or jobs. Return ONLY a valid JSON object with fields:
{
  "fullName": "Candidate Full Name",
  "email": "email or Not detected",
  "phone": "phone or Not detected",
  "summary": "2-3 sentence summary",
  "extractedSkills": {
    "technical": ["Skill 1"],
    "soft": ["Soft Skill 1"],
    "tools": ["Tool 1"],
    "certifications": ["Cert 1"]
  },
  "workExperience": [
    { "company": "Company", "role": "Role", "startDate": "2022", "endDate": "Present", "current": true, "highlights": ["..."] }
  ],
  "education": [
    { "institution": "University", "degree": "Degree", "fieldOfStudy": "Field", "startYear": "2018", "endYear": "2022" }
  ],
  "atsHealthScore": 85,
  "formattingIssues": [],
  "strengths": [],
  "improvements": [],
  "keywordVector": []
}`;

export async function parseGrokStrict(text: string, fileName: string) {
  const groqApiKey = process.env.GROQ_API_KEY;
  const grokApiKey = process.env.GROK_API_KEY;

  if (isValidApiKey(groqApiKey)) {
    const response = await withTimeout(
      fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${groqApiKey.trim()}`,
        },
        body: JSON.stringify({
          model: "llama-3.3-70b-versatile",
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: RESUME_JSON_SYSTEM_PROMPT },
            { role: "user", content: `Parse this resume text into JSON:\n\n${text.slice(0, 8000)}` },
          ],
        }),
      }),
      15000,
      "Groq resume parser"
    );

    if (response.ok) {
      const data = await response.json();
      const content = data.choices?.[0]?.message?.content;
      if (content) {
        const parsedJson = safeJsonParse(content);
        return {
          id: "res_groq_" + Date.now(),
          fileName,
          uploadedAt: new Date().toISOString(),
          rawText: text,
          ...parsedJson,
        };
      }
    } else {
      console.log(`[ResumeParser] Groq returned HTTP ${response.status} -> checking next engine`);
    }
  }

  if (isValidApiKey(grokApiKey)) {
    const response = await withTimeout(
      fetch("https://api.x.ai/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${grokApiKey.trim()}`,
        },
        body: JSON.stringify({
          model: "grok-2-latest",
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: RESUME_JSON_SYSTEM_PROMPT },
            { role: "user", content: `Parse this resume text into JSON:\n\n${text.slice(0, 8000)}` },
          ],
        }),
      }),
      15000,
      "xAI Grok resume parser"
    );

    if (response.ok) {
      const data = await response.json();
      const content = data.choices?.[0]?.message?.content;
      if (content) {
        const parsedJson = safeJsonParse(content);
        return {
          id: "res_grok_" + Date.now(),
          fileName,
          uploadedAt: new Date().toISOString(),
          rawText: text,
          ...parsedJson,
        };
      }
    } else {
      console.log(`[ResumeParser] xAI Grok returned HTTP ${response.status} -> checking next engine`);
    }
  }

  throw new Error("No valid Groq or xAI Grok API key succeeded");
}

export async function parseGrokEngine(text: string, fileName: string) {
  try {
    return await parseGrokStrict(text, fileName);
  } catch {
    return parseSelfEngine(text, fileName);
  }
}

// -------------------------------------------------------------
// 4. OPENROUTER PARSER ENGINE
// -------------------------------------------------------------
export async function parseOpenRouterStrict(text: string, fileName: string) {
  const openRouterKey = process.env.OPENROUTER_API_KEY;
  if (!isValidApiKey(openRouterKey)) {
    throw new Error("OpenRouter API key not configured");
  }

  const model = process.env.OPENROUTER_MODEL?.trim() || "google/gemini-2.0-flash-001";
  const response = await withTimeout(
    fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${openRouterKey.trim()}`,
        "HTTP-Referer": "https://auraats.local",
        "X-Title": "AuraATS",
      },
      body: JSON.stringify({
        model,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: RESUME_JSON_SYSTEM_PROMPT },
          { role: "user", content: `Parse this resume text into JSON:\n\n${text.slice(0, 8000)}` },
        ],
      }),
    }),
    15000,
    "OpenRouter resume parser"
  );

  if (!response.ok) {
    const errText = await response.text().catch(() => "");
    throw new Error(`OpenRouter API status ${response.status}: ${errText.slice(0, 200)}`);
  }

  const data = await response.json();
  const content = data.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error("Empty OpenRouter completion");
  }

  const parsedJson = safeJsonParse(content);
  return {
    id: "res_openrouter_" + Date.now(),
    fileName,
    uploadedAt: new Date().toISOString(),
    rawText: text,
    ...parsedJson,
  };
}

// -------------------------------------------------------------
// 5. UNIFIED RESUME PARSER WITH FALLBACK CHAIN
// Order for 'auto'/'gemini': Gemini -> Groq/xAI Grok -> OpenRouter -> Deterministic NLP
// -------------------------------------------------------------
export async function parseResumeWithFallback(
  text: string,
  fileName: string,
  requestedEngine: ParserEngineType,
  ai: GoogleGenAI | null
): Promise<{ parsed: any; providerUsed: string; latencyMs: number }> {
  const start = Date.now();

  if (requestedEngine === "self") {
    return {
      parsed: parseSelfEngine(text, fileName),
      providerUsed: "self",
      latencyMs: Date.now() - start,
    };
  }

  if (requestedEngine === "minilm-v3") {
    const parsed = await parseMiniLMV3Engine(text, fileName);
    return { parsed, providerUsed: "minilm-v3", latencyMs: Date.now() - start };
  }

  if (requestedEngine === "hybrid") {
    const selfRes = parseSelfEngine(text, fileName);
    let llmRes: any = null;
    let providerUsed = "self";
    for (const attempt of [
      { name: "gemini", fn: () => parseGeminiStrict(text, fileName, ai) },
      { name: "grok", fn: () => parseGrokStrict(text, fileName) },
      { name: "openrouter", fn: () => parseOpenRouterStrict(text, fileName) },
    ]) {
      try {
        llmRes = await attempt.fn();
        providerUsed = `hybrid_${attempt.name}`;
        break;
      } catch {
        continue;
      }
    }

    // If external LLM providers were unavailable, try Local ONNX / Remote FastAPI MiniLM-V3 directly
    if (!llmRes) {
      try {
        const { parseWithMiniLMV3 } = await import("./ml/parserAdapter");
        const mlRes = await parseWithMiniLMV3(text, fileName);
        if (mlRes.engineUsed === "minilm-v3") {
          return {
            parsed: mlRes.parsed,
            providerUsed: mlRes.executionSource === "local-onnx" ? "minilm-v3" : "remote_fastapi_minilm_v3",
            latencyMs: Date.now() - start,
          };
        }
      } catch {
        // ignore and use deterministic self engine
      }
      return { parsed: selfRes, providerUsed: "self", latencyMs: Date.now() - start };
    }

    const mergedTech = Array.from(new Set([...(selfRes.extractedSkills?.technical || []), ...(llmRes.extractedSkills?.technical || [])]));
    const mergedTools = Array.from(new Set([...(selfRes.extractedSkills?.tools || []), ...(llmRes.extractedSkills?.tools || [])]));
    const mergedSoft = Array.from(new Set([...(selfRes.extractedSkills?.soft || []), ...(llmRes.extractedSkills?.soft || [])]));

    return {
      parsed: {
        ...llmRes,
        id: "res_hybrid_" + Date.now(),
        extractedSkills: {
          technical: mergedTech,
          soft: mergedSoft,
          tools: mergedTools,
          certifications: Array.from(new Set([...(selfRes.extractedSkills?.certifications || []), ...(llmRes.extractedSkills?.certifications || [])])),
        },
        atsHealthScore: Math.round(((selfRes.atsHealthScore || 70) + (llmRes.atsHealthScore || 75)) / 2),
        keywordVector: Array.from(new Set([...(selfRes.keywordVector || []), ...(llmRes.keywordVector || [])])).slice(0, 18),
      },
      providerUsed,
      latencyMs: Date.now() - start,
    };
  }

  const cacheKey = makeCacheKey([requestedEngine, fileName, text.trim().slice(0, 12000)]);
  const cachedParse = parseResponseCache.get(cacheKey);
  if (cachedParse) {
    return {
      parsed: { ...cachedParse.parsed, id: cachedParse.parsed.id },
      providerUsed: cachedParse.providerUsed,
      latencyMs: Date.now() - start,
    };
  }

  const order =
    requestedEngine === "grok"
      ? [
          { name: "grok", fn: () => parseGrokStrict(text, fileName) },
          { name: "openrouter", fn: () => parseOpenRouterStrict(text, fileName) },
          { name: "gemini", fn: () => parseGeminiStrict(text, fileName, ai) },
        ]
      : requestedEngine === "openrouter"
      ? [
          { name: "openrouter", fn: () => parseOpenRouterStrict(text, fileName) },
          { name: "gemini", fn: () => parseGeminiStrict(text, fileName, ai) },
          { name: "grok", fn: () => parseGrokStrict(text, fileName) },
        ]
      : [
          { name: "gemini", fn: () => parseGeminiStrict(text, fileName, ai) },
          { name: "grok", fn: () => parseGrokStrict(text, fileName) },
          { name: "openrouter", fn: () => parseOpenRouterStrict(text, fileName) },
        ];

  for (const step of order) {
    if (step.name === "gemini" && isGeminiInCooldown()) {
      continue;
    }
    try {
      const parsed = await step.fn();
      const result = {
        parsed,
        providerUsed: step.name,
      };
      setBoundedCache(parseResponseCache, cacheKey, result);
      return {
        ...result,
        latencyMs: Date.now() - start,
      };
    } catch (err: any) {
      const reason = extractReadableMessage(String(err?.message || "unavailable"));
      console.info(`[ResumeParser] ${step.name} skipped -> next engine (${reason || "unavailable"})`);
    }
  }

  // Try Local ONNX / Remote FastAPI MiniLM-V3 directly before final self_fallback
  try {
    const { isRemoteMlAvailableFast } = await import("./ml/remoteAuraClient");
    const { hasParserOnnxWeights } = await import("./ml/modelRegistry");
    if (hasParserOnnxWeights() || isRemoteMlAvailableFast()) {
      const { parseWithMiniLMV3 } = await import("./ml/parserAdapter");
      const mlRes = await parseWithMiniLMV3(text, fileName);
      if (mlRes.engineUsed === "minilm-v3") {
        const mlResult = {
          parsed: mlRes.parsed,
          providerUsed: mlRes.executionSource === "local-onnx" ? "minilm-v3" : "remote_fastapi_minilm_v3",
        };
        setBoundedCache(parseResponseCache, cacheKey, mlResult);
        return {
          ...mlResult,
          latencyMs: Date.now() - start,
        };
      }
    }
  } catch {
    // Non-fatal: continue smoothly to Native self_fallback
  }

  const fallbackResult = {
    parsed: parseSelfEngine(text, fileName),
    providerUsed: "self_fallback",
  };
  setBoundedCache(parseResponseCache, cacheKey, fallbackResult);
  return {
    ...fallbackResult,
    latencyMs: Date.now() - start,
  };
}

export async function parseHybridEngine(text: string, fileName: string, ai: GoogleGenAI | null) {
  const { parsed } = await parseResumeWithFallback(text, fileName, "hybrid", ai);
  return parsed;
}

export async function parseMiniLMV3Engine(text: string, fileName: string) {
  try {
    const { parseWithMiniLMV3 } = await import("./ml/parserAdapter");
    const result = await parseWithMiniLMV3(text, fileName);
    return result.parsed;
  } catch (err) {
    console.warn("[ResumeEngine] MiniLM V3 invocation error, delegating to self engine:", err);
    return parseSelfEngine(text, fileName);
  }
}

// -------------------------------------------------------------
// 6. JOB DESCRIPTION PARSER & MULTI-PROVIDER MATCHING ENGINE
// -------------------------------------------------------------
export function extractRequirementsFromJD(jdText: string) {
  const text = (jdText || "").trim();
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

  // Extract title from first line if clean
  let title = "Target Role";
  if (lines[0] && lines[0].length <= 80 && !lines[0].includes("@")) {
    title = lines[0].replace(/^(job title|position|role)\s*[:\-]\s*/i, "").trim() || "Target Role";
  }

  const requiredSkills: string[] = [];
  const niceToHaveSkills: string[] = [];

  // 1. Scan taxonomy dictionary
  Object.values(TECH_TAXONOMY).forEach((skills) => {
    skills.forEach((skill) => {
      const escaped = skill.replace(/[-/\\^$*+?.()|[\]{}]/g, "\\$&");
      const regex = new RegExp(`(^|[^a-zA-Z0-9])${escaped}([^a-zA-Z0-9]|$)`, "i");
      if (regex.test(text)) {
        // Determine if mentioned under preferred/nice-to-have context
        const idx = text.toLowerCase().indexOf(skill.toLowerCase());
        const windowAround = text.slice(Math.max(0, idx - 80), Math.min(text.length, idx + 40)).toLowerCase();
        if (/(nice to have|preferred|bonus|plus)\b/.test(windowAround) && !/(required|must have|mandatory)/.test(windowAround)) {
          if (!niceToHaveSkills.includes(skill)) niceToHaveSkills.push(skill);
        } else {
          if (!requiredSkills.includes(skill)) requiredSkills.push(skill);
        }
      }
    });
  });

  // 2. Also capture explicit comma-separated "Required Skills:" / "Requirements:" lines
  lines.forEach((line) => {
    const match = line.match(/^(required skills|must have|skills|requirements|tech stack)\s*[:\-]\s*(.+)$/i);
    if (match && match[2]) {
      match[2].split(/[,|•·/]+/).forEach((raw) => {
        const cleaned = raw.trim();
        if (cleaned.length >= 2 && cleaned.length <= 36 && /[a-zA-Z]/.test(cleaned)) {
          if (!requiredSkills.some((s) => normalizeSkillToken(s) === normalizeSkillToken(cleaned))) {
            requiredSkills.push(cleaned);
          }
        }
      });
    }
  });

  // Years of experience
  const expMatch = text.match(/(\d+)\+?\s*(?:years?|yrs?)\s*(?:of\s+)?(?:experience|exp)?/i);
  const minExperienceYears = expMatch ? Math.min(15, parseInt(expMatch[1], 10)) : 2;

  return {
    id: "jd_custom_" + Date.now(),
    title,
    description: text,
    requiredSkills,
    niceToHaveSkills,
    minExperienceYears,
  };
}

function candidateHasSkill(
  reqSkill: string,
  candidateSkillsNorm: Set<string>,
  combinedLowerText: string
): boolean {
  const normReq = normalizeSkillToken(reqSkill);
  if (candidateSkillsNorm.has(normReq)) return true;
  for (const cs of candidateSkillsNorm) {
    if (cs === normReq) return true;
    if (normReq.length >= 4 && (cs.includes(normReq) || normReq.includes(cs))) return true;
  }

  // Word-boundary check in raw text
  const escaped = reqSkill.replace(/[-/\\^$*+?.()|[\]{}]/g, "\\$&");
  if (new RegExp(`(^|[^a-zA-Z0-9])${escaped}([^a-zA-Z0-9]|$)`, "i").test(combinedLowerText)) {
    return true;
  }
  const escapedNorm = normReq.replace(/[-/\\^$*+?.()|[\]{}]/g, "\\$&");
  return new RegExp(`(^|[^a-zA-Z0-9])${escapedNorm}([^a-zA-Z0-9]|$)`, "i").test(combinedLowerText);
}

export function computeDeterministicJobMatch(resume: any, job: any, studentProfile?: any) {
  const resumeTech = (resume?.extractedSkills?.technical || []).map((s: string) => String(s).trim());
  const resumeTools = (resume?.extractedSkills?.tools || []).map((s: string) => String(s).trim());
  const resumeSoft = (resume?.extractedSkills?.soft || []).map((s: string) => String(s).trim());
  const profileSkills = (studentProfile?.skills || []).map((s: string) => String(s).trim());

  const allCandidateSkills = Array.from(
    new Set([...profileSkills, ...resumeTech, ...resumeTools, ...resumeSoft].filter(Boolean))
  );
  const candidateSkillsNorm = new Set(allCandidateSkills.map(normalizeSkillToken));

  const rawResumeText = (resume?.rawText || "").toLowerCase();
  const rawProfileText = [
    studentProfile?.headline || "",
    studentProfile?.bio || "",
    (studentProfile?.workHistory || []).map((w: any) => `${w.role} ${w.company} ${(w.highlights || []).join(" ")}`).join(" "),
    (studentProfile?.projects || []).map((p: any) => `${p.title} ${p.description} ${(p.technologies || []).join(" ")}`).join(" "),
  ].join(" ").toLowerCase();

  const combinedText = `${rawResumeText} ${rawProfileText}`.trim();

  const reqSkills: string[] = Array.isArray(job?.requiredSkills) ? job.requiredSkills : [];
  const niceSkills: string[] = Array.isArray(job?.niceToHaveSkills) ? job.niceToHaveSkills : [];

  const matchedReq = reqSkills.filter((s) => candidateHasSkill(s, candidateSkillsNorm, combinedText));
  const missingReq = reqSkills.filter((s) => !matchedReq.includes(s));

  const matchedNice = niceSkills.filter((s) => candidateHasSkill(s, candidateSkillsNorm, combinedText));
  const missingNice = niceSkills.filter((s) => !matchedNice.includes(s));

  // Keyword overlap score (strictly proportional)
  let kwScore = 0;
  if (reqSkills.length > 0) {
    kwScore = Math.round((matchedReq.length / reqSkills.length) * 100);
  } else {
    // Fallback token Jaccard overlap with job description if no explicit skills list was given
    const jdWords = new Set<string>(
      String(job?.description || "")
        .toLowerCase()
        .split(/[^a-z0-9+#.]+/)
        .filter((w: string) => w.length >= 4)
    );
    const candWords = new Set<string>(
      combinedText.split(/[^a-z0-9+#.]+/).filter((w: string) => w.length >= 4)
    );
    let overlap = 0;
    jdWords.forEach((w) => {
      if (candWords.has(w)) overlap++;
    });
    kwScore = jdWords.size > 0 ? Math.min(95, Math.round((overlap / Math.min(25, jdWords.size)) * 100)) : 30;
  }

  // Contextual / semantic token overlap
  const jdTokens = new Set(
    `${job?.title || ""} ${job?.shortSummary || ""} ${job?.description || ""}`
      .toLowerCase()
      .split(/[^a-z0-9+#.]+/)
      .filter((w) => w.length >= 3)
  );
  const candTokens = new Set(
    `${combinedText} ${allCandidateSkills.join(" ").toLowerCase()}`
      .split(/[^a-z0-9+#.]+/)
      .filter((w) => w.length >= 3)
  );
  let sharedContext = 0;
  jdTokens.forEach((t) => {
    if (candTokens.has(t)) sharedContext++;
  });
  const contextOverlapPct = jdTokens.size > 0 ? Math.min(100, Math.round((sharedContext / Math.min(30, jdTokens.size)) * 100)) : 20;
  const nicePct = niceSkills.length > 0 ? Math.round((matchedNice.length / niceSkills.length) * 100) : kwScore;
  const semScore = Math.min(100, Math.round(kwScore * 0.55 + contextOverlapPct * 0.30 + nicePct * 0.15));

  // Experience alignment
  const candidateYears =
    studentProfile?.experienceYears ??
    (resume?.workExperience?.length ? resume.workExperience.length * 1.5 : (resume?.experienceYears || 0));
  const requiredYears = job?.minExperienceYears || 2;
  const isExpMet = candidateYears >= requiredYears;
  const expScore =
    candidateYears >= requiredYears
      ? 100
      : Math.max(25, Math.round(100 - (requiredYears - candidateYears) * 22));

  // Weighted final score — never inflates unmatched candidates
  const rawOverall = kwScore * 0.58 + semScore * 0.27 + expScore * 0.15;
  const overallMatchScore = Math.min(99, Math.max(8, Math.round(rawOverall)));

  let aiFeedback = "";
  if (reqSkills.length > 0 && matchedReq.length === 0) {
    aiFeedback = `Low alignment (${overallMatchScore}%): None of the core required skills (${missingReq.slice(0, 5).join(", ")}) were verified in this resume. Significant upskilling or role-tailoring is required before applying.`;
  } else if (missingReq.length === 0) {
    aiFeedback = `Strong alignment (${overallMatchScore}%): All required competencies (${matchedReq.join(", ")}) and domain context match this role's threshold.`;
  } else {
    aiFeedback = `Moderate alignment (${overallMatchScore}%): Matched ${matchedReq.length} of ${reqSkills.length} required skills (${matchedReq.join(", ")}). Closing gaps in ${missingReq.slice(0, 4).join(", ")} will raise eligibility above 80%.`;
  }

  return {
    jobId: job?.id || "custom_jd",
    candidateId: resume?.id || studentProfile?.id || "candidate",
    overallMatchScore,
    keywordMatchScore: kwScore,
    semanticMatchScore: semScore,
    matchedRequiredSkills: matchedReq,
    missingRequiredSkills: missingReq,
    matchedNiceSkills: matchedNice,
    missingNiceSkills: missingNice,
    experienceMatch: {
      requiredYears,
      candidateYears,
      isMet: isExpMet,
    },
    skillGapSeverity: missingReq.length === 0 ? "Low" : missingReq.length <= 2 ? "Moderate" : "High",
    aiFeedback,
    bridgeActionPlan: missingReq.map((skill, idx) => ({
      missingSkill: skill,
      importance: (idx === 0 ? "Critical" : "Recommended") as "Critical" | "Recommended",
      learningAction: `Build a focused project and add verified keywords demonstrating ${skill}`,
      estimatedHours: 12 + idx * 4,
    })),
  };
}

function buildJobMatchPrompt(resume: any, job: any, effectiveProfile: any): string {
  return `You are a strict, realistic ATS evaluator and hiring screener. Evaluate the true fit between this Candidate's Resume & Profile and the Target Job.
Scoring rules:
- Base keywordMatchScore strictly on how many requiredSkills the candidate actually possesses (if 0 out of 5 match, keywordMatchScore MUST be near 0-15, NOT 70+).
- Base overallMatchScore realistically on required skill coverage (~58%), contextual/domain alignment (~27%), and experience fit (~15%).
- Never invent skills the candidate did not list.

Candidate Resume & Profile:
${JSON.stringify({
  fullName: resume?.fullName,
  summary: resume?.summary,
  extractedSkills: resume?.extractedSkills,
  workExperience: resume?.workExperience,
  education: resume?.education,
  rawText: (resume?.rawText || "").slice(0, 5000),
  profile: effectiveProfile || null,
}, null, 2)}

Target Job:
${JSON.stringify({
  title: job?.title,
  requiredSkills: job?.requiredSkills,
  niceToHaveSkills: job?.niceToHaveSkills,
  minExperienceYears: job?.minExperienceYears,
  description: (job?.description || job?.shortSummary || "").slice(0, 4000),
}, null, 2)}

Return ONLY valid JSON with fields:
overallMatchScore (number 0-100), keywordMatchScore (number 0-100), semanticMatchScore (number 0-100), matchedRequiredSkills (string[]), missingRequiredSkills (string[]), matchedNiceSkills (string[]), missingNiceSkills (string[]), experienceMatch ({ requiredYears: number, candidateYears: number, isMet: boolean }), skillGapSeverity ("Low"|"Moderate"|"High"), aiFeedback (string), bridgeActionPlan (array of { missingSkill, importance: "Critical"|"Recommended"|"Bonus", learningAction, estimatedHours }).`;
}

async function matchViaGemini(resume: any, job: any, profile: any, ai: GoogleGenAI | null) {
  if (!ai) throw new Error("Gemini client not initialized");
  if (isGeminiInCooldown()) throw new Error(geminiCooldownReason || "Gemini quota cooldown active");

  let response: any;
  try {
    response = await generateGeminiWithRetry(
      ai,
      {
        contents: buildJobMatchPrompt(resume, job, profile),
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              overallMatchScore: { type: Type.NUMBER },
              keywordMatchScore: { type: Type.NUMBER },
              semanticMatchScore: { type: Type.NUMBER },
              matchedRequiredSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
              missingRequiredSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
              matchedNiceSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
              missingNiceSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
              experienceMatch: {
                type: Type.OBJECT,
                properties: {
                  requiredYears: { type: Type.NUMBER },
                  candidateYears: { type: Type.NUMBER },
                  isMet: { type: Type.BOOLEAN },
                },
                required: ["requiredYears", "candidateYears", "isMet"],
              },
              skillGapSeverity: { type: Type.STRING, enum: ["Low", "Moderate", "High"] },
              aiFeedback: { type: Type.STRING },
              bridgeActionPlan: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    missingSkill: { type: Type.STRING },
                    importance: { type: Type.STRING, enum: ["Critical", "Recommended", "Bonus"] },
                    learningAction: { type: Type.STRING },
                    estimatedHours: { type: Type.NUMBER },
                  },
                  required: ["missingSkill", "importance", "learningAction", "estimatedHours"],
                },
              },
            },
            required: [
              "overallMatchScore", "keywordMatchScore", "semanticMatchScore",
              "matchedRequiredSkills", "missingRequiredSkills", "matchedNiceSkills",
              "missingNiceSkills", "experienceMatch", "skillGapSeverity",
              "aiFeedback", "bridgeActionPlan"
            ],
          },
        },
      },
      "Gemini job matching",
      15000
    );
  } catch (err: any) {
    const info = handleGeminiError(err);
    throw new Error(info.shortReason);
  }

  return safeJsonParse(response.text || "{}");
}

async function matchViaOpenAICompatible(
  url: string,
  apiKey: string,
  model: string,
  resume: any,
  job: any,
  profile: any,
  label: string
) {
  const response = await withTimeout(
    fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey.trim()}`,
      },
      body: JSON.stringify({
        model,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: "You are a strict ATS resume-to-JD evaluator. Return strictly valid JSON." },
          { role: "user", content: buildJobMatchPrompt(resume, job, profile) },
        ],
      }),
    }),
    15000,
    label
  );

  if (!response.ok) {
    throw new Error(`${label} returned ${response.status}`);
  }
  const data = await response.json();
  const content = data.choices?.[0]?.message?.content;
  if (!content) throw new Error(`${label} empty completion`);
  return safeJsonParse(content);
}

/**
 * Matches a parsed resume/profile against a Job object or raw Job Description text
 * using the fallback chain: Gemini -> Groq/xAI Grok -> OpenRouter -> Deterministic Engine.
 */
export async function matchResumeToJobWithFallback(params: {
  resume?: any;
  job?: any;
  jobDescription?: string;
  studentProfile?: any;
  ai: GoogleGenAI | null;
}) {
  const { resume = {}, studentProfile = null, ai } = params;
  let effectiveJob = params.job;
  if (!effectiveJob && params.jobDescription?.trim()) {
    effectiveJob = extractRequirementsFromJD(params.jobDescription);
  } else if (effectiveJob && (!effectiveJob.requiredSkills || effectiveJob.requiredSkills.length === 0) && effectiveJob.description) {
    const extracted = extractRequirementsFromJD(effectiveJob.description);
    effectiveJob = {
      ...effectiveJob,
      requiredSkills: extracted.requiredSkills,
      niceToHaveSkills: effectiveJob.niceToHaveSkills?.length ? effectiveJob.niceToHaveSkills : extracted.niceToHaveSkills,
    };
  }

  const attempts: Array<{ name: string; fn: () => Promise<any> }> = [
    { name: "gemini", fn: () => matchViaGemini(resume, effectiveJob, studentProfile, ai) },
  ];

  if (isValidApiKey(process.env.GROQ_API_KEY)) {
    attempts.push({
      name: "groq",
      fn: () =>
        matchViaOpenAICompatible(
          "https://api.groq.com/openai/v1/chat/completions",
          process.env.GROQ_API_KEY!,
          "llama-3.3-70b-versatile",
          resume,
          effectiveJob,
          studentProfile,
          "Groq job matching"
        ),
    });
  }

  if (isValidApiKey(process.env.GROK_API_KEY)) {
    attempts.push({
      name: "grok",
      fn: () =>
        matchViaOpenAICompatible(
          "https://api.x.ai/v1/chat/completions",
          process.env.GROK_API_KEY!,
          "grok-2-latest",
          resume,
          effectiveJob,
          studentProfile,
          "xAI Grok job matching"
        ),
    });
  }

  if (isValidApiKey(process.env.OPENROUTER_API_KEY)) {
    attempts.push({
      name: "openrouter",
      fn: () =>
        matchViaOpenAICompatible(
          "https://openrouter.ai/api/v1/chat/completions",
          process.env.OPENROUTER_API_KEY!,
          process.env.OPENROUTER_MODEL?.trim() || "google/gemini-2.0-flash-001",
          resume,
          effectiveJob,
          studentProfile,
          "OpenRouter job matching"
        ),
    });
  }

  const matchKey = makeCacheKey([
    (resume?.rawText || "").slice(0, 6000),
    JSON.stringify(resume?.extractedSkills || {}),
    JSON.stringify(studentProfile?.skills || []),
    effectiveJob?.title || "",
    JSON.stringify(effectiveJob?.requiredSkills || []),
    (effectiveJob?.description || "").slice(0, 4000),
  ]);
  const cachedMatch = matchResponseCache.get(matchKey);
  if (cachedMatch) {
    return cachedMatch;
  }

  for (const step of attempts) {
    if (step.name === "gemini" && isGeminiInCooldown()) {
      continue;
    }
    try {
      const llmAnalysis = await step.fn();
      const result = {
        providerUsed: step.name,
        jobUsed: effectiveJob,
        analysis: {
          jobId: effectiveJob?.id || "custom_jd",
          candidateId: resume?.id || studentProfile?.id || "candidate",
          ...llmAnalysis,
          overallMatchScore: Math.min(100, Math.max(0, Math.round(Number(llmAnalysis.overallMatchScore) || 0))),
          keywordMatchScore: Math.min(100, Math.max(0, Math.round(Number(llmAnalysis.keywordMatchScore) || 0))),
          semanticMatchScore: Math.min(100, Math.max(0, Math.round(Number(llmAnalysis.semanticMatchScore) || 0))),
        },
      };
      setBoundedCache(matchResponseCache, matchKey, result);
      return result;
    } catch (err: any) {
      const reason = extractReadableMessage(String(err?.message || "unavailable"));
      console.info(`[JobMatcher] ${step.name} skipped -> next engine (${reason || "unavailable"})`);
    }
  }

  const baseAnalysis = computeDeterministicJobMatch(resume, effectiveJob, studentProfile);

  // Try Remote FastAPI /v1/match directly if healthy & not in cooldown
  try {
    const { isRemoteMlAvailableFast, callRemoteMatch } = await import("./ml/remoteAuraClient");
    if (isRemoteMlAvailableFast()) {
      const resumeTextStr =
        resume?.rawText ||
        [
          resume?.summary || "",
          ...(resume?.extractedSkills?.technical || []),
          ...(studentProfile?.skills || []),
          studentProfile?.headline || "",
          studentProfile?.bio || "",
        ].filter(Boolean).join(". ");
      const jdTextStr =
        effectiveJob?.description ||
        [
          effectiveJob?.title || "",
          ...(effectiveJob?.requiredSkills || []),
          effectiveJob?.shortSummary || "",
        ].filter(Boolean).join(". ");

      if (resumeTextStr.trim().length >= 15 && jdTextStr.trim().length >= 15) {
        const remoteMatch = await callRemoteMatch(resumeTextStr, jdTextStr);
        if (remoteMatch.ok) {
          const directScore = Math.min(100, Math.max(0, Math.round(remoteMatch.matchPercentage)));
          const remoteMatchResult = {
            providerUsed: "remote_fastapi_match",
            jobUsed: effectiveJob,
            analysis: {
              ...baseAnalysis,
              overallMatchScore: directScore,
              semanticMatchScore: directScore,
              aiFeedback: `${baseAnalysis.aiFeedback} [Remote Neural Fit: ${directScore}% (${remoteMatch.fitLabel || "Evaluated"}) via Semantic-MiniLM-V1]`,
              remoteMatchDetails: {
                method: "remote_fastapi_match",
                remoteNeuralMatchScore: remoteMatch.matchPercentage,
                remoteSimilarity: remoteMatch.similarityScore,
                remoteModelVersion: remoteMatch.modelVersion,
                remoteLatencyMs: remoteMatch.latencyMs,
              },
            },
          };
          setBoundedCache(matchResponseCache, matchKey, remoteMatchResult);
          return remoteMatchResult;
        }
      }
    }
  } catch {
    // non-fatal fallback to deterministic analysis
  }

  const deterministicResult = {
    providerUsed: "deterministic_fallback",
    jobUsed: effectiveJob,
    analysis: baseAnalysis,
  };
  setBoundedCache(matchResponseCache, matchKey, deterministicResult);
  return deterministicResult;
}
