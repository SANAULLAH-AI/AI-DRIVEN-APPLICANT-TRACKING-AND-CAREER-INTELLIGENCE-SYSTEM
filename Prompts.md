# AuraATS — AI System Prompts, Schemas & Parsing Directives

AuraATS uses strict structured prompts and deterministic schemas across backend LLM engines (`server/resumeEngine.ts`), client BYOAK roadmap synthesis (`src/utils/byoakClient.ts`), and the archival QLoRA training script (`scripts/ml_training/qlora_training.py`).

> Note: Local neural inference via `sanaullah7964/AuraATS-Resume-Parser-MiniLM-V3` and `sanaullah7964/AuraATS-Semantic-MiniLM-V1` does **not** use text prompts — those models run direct tokenized BIO token classification (27 labels) and 384-d cosine embedding math via `@xenova/transformers`.

---

## 1. Gemini Structured Resume Parser (`parseGeminiStrict` — `gemini-4-hydrogen`)

Implemented in `server/resumeEngine.ts` using `@google/genai` with strict `responseMimeType: "application/json"` and typed `responseSchema`:

```text
Analyze the following resume text as an expert ATS parser and talent evaluator. Extract ONLY facts, skills, experience, and education actually present in the text. Do NOT fabricate unmentioned skills or companies. Return structured JSON according to the schema.

Resume Text:
"""
{{resumeText_up_to_12000_chars}}
"""
```

Required schema fields: `fullName`, `email`, `phone`, `summary`, `extractedSkills` (`technical`, `soft`, `tools`, `certifications`), `workExperience`, `education`, `atsHealthScore`, `formattingIssues`, `strengths`, `improvements`, `keywordVector`.

---

## 2. Groq / xAI Grok / OpenRouter JSON Prompt (`RESUME_JSON_SYSTEM_PROMPT`)

Used in `server/resumeEngine.ts` for:
- **Groq:** `llama-3.3-70b-versatile` (`https://api.groq.com/openai/v1/chat/completions`)
- **xAI Grok:** `grok-2-latest` (`https://api.x.ai/v1/chat/completions`)
- **OpenRouter:** `OPENROUTER_MODEL` (default `google/gemini-2.0-flash-001`)

```text
Extract structured resume information as strict JSON with zero fabrication.
Return ONLY raw JSON matching:
{
  "fullName": "string",
  "email": "string",
  "phone": "string",
  "summary": "string",
  "extractedSkills": { "technical": [], "soft": [], "tools": [], "certifications": [] },
  "workExperience": [{ "company": "", "role": "", "startDate": "", "endDate": "", "current": false, "highlights": [] }],
  "education": [{ "institution": "", "degree": "", "fieldOfStudy": "", "startYear": "", "endYear": "" }],
  "atsHealthScore": 75,
  "formattingIssues": [],
  "strengths": [],
  "improvements": [],
  "keywordVector": []
}
```

---

## 3. Hybrid & Cascading Orchestrator (`parseResumeWithFallback` / `parseHybridEngine`)

- `minilm-v3`: Routes through `parseWithMiniLMV3` (`AuraATS-Resume-Parser-MiniLM-V3`) with Self Native fallback if binary ONNX files are missing.
- `hybrid`: Combines `parseSelfEngine` alongside available external engines (`gemini`, `groq`/`grok`, `openrouter`), deduplicating technical skills and merging contact/experience/education spans cleanly.
- `auto`: Evaluates configured provider preference with automatic timeout (`15s`) and Native Self fallback guarantees.

---

## 4. JD & Resume Enhancement Endpoints (`POST /api/enhance-jd`, `POST /api/enhance-resume`)

Implemented in `server.ts` using `@google/genai` (`gemini-4-hydrogen`) when `GEMINI_API_KEY` is present, gracefully returning structured enhancement fallbacks when offline:
- **`/api/enhance-jd`**: Refines `shortSummary` (focused on technical competencies for vector scoring) vs candidate-facing `detailedDescription`.
- **`/api/enhance-resume`**: Suggests quantified achievements and ATS formatting improvements grounded in candidate skills.

---

## 5. Multi-Model Client BYOAK Roadmap Prompt (`src/utils/byoakClient.ts`)

Executes directly from the browser (`localStorage` keys only) supporting:
- Gemini (`gemini-4-hydrogen`)
- xAI Grok (`grok-2-latest`)
- Anthropic Claude (`claude-3-5-sonnet-latest`)
- OpenAI (`gpt-4o-mini`)
- Groq (`llama-3.3-70b-versatile`)
- OpenRouter (`meta-llama/llama-3.3-70b-instruct`)

Generates a 4-pillar visual mindmap and actionable learning steps (`whatYouHave`, `gapsToBridge`, `curriculumPhases`, `targetMilestone`) with an instant deterministic zero-key fallback if no user key is configured or an API quota limit occurs.

---

## 6. Archival QLoRA Evidence Prompt (`scripts/ml_training/qlora_training.py`)

Preserved in the secondary training archive for reference ChatML fine-tuning alongside the primary `AuraATS-Resume-Parser-MiniLM-V3` and `AuraATS-Semantic-MiniLM-V1` training scripts (`train_parser_minilm.py`, `finetune_embedder_mnrl.py`).
