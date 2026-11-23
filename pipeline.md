# AuraATS — Data & AI Processing Pipelines

AuraATS coordinates client edge compute, Node/Express multi-engine orchestration, two custom Hugging Face ONNX transformer pipelines, live DB statistical analytics, and an interactive Python research pipeline bridge.

---

## Pipeline 1: Multi-Engine Resume Parsing & Contact Extraction (`server/resumeEngine.ts`)

```text
Upload (.pdf / .docx / .txt) or Raw Text
  │
  ├── Client Browser: `clientPdfExtractor.ts` (`pdfjs-dist` v6.4)
  └── Backend Proxy:  `server/pdfExtractor.ts` (/api/extract-pdf)
          │
          ▼
[ Engine Router (`POST /api/parse-resume`) ]
  ├─ 'self'       -> Native Regex + 200+ Canonical Skill Taxonomy (<15ms, $0)
  ├─ 'minilm-v3'  -> `AuraATS-Resume-Parser-MiniLM-V3` Adapter (Native fallback if `.onnx` absent)
  ├─ 'gemini'     -> Google `@google/genai` (`gemini-4-hydrogen`)
  ├─ 'grok'       -> Groq LPU (`llama-3.3-70b-versatile`) / xAI Grok (`grok-2-latest`)
  ├─ 'openrouter' -> OpenRouter gateway (`google/gemini-2.0-flash-001`)
  └─ 'hybrid'     -> Concurrent consensus ensemble + fallback protection
          │
          ▼
[ Output: `ParsedResume` Object (skills, workExperience, education, atsHealthScore) ]
```

---

## Pipeline 2: Custom Hugging Face ONNX Subsystem (`/server/ml/`)

Configured via `server/ml/modelConfig.ts` using `@xenova/transformers` with `env.allowLocalModels = true` and `env.allowRemoteModels = false`:

1. **`AuraATS-Resume-Parser-MiniLM-V3` (`parserAdapter.ts` + `bioDecoder.ts`):**
   - Tokenizes resume text using `models/resume-parser-v3/tokenizer.json`.
   - Runs sliding-window inference across 12 MiniLM layers (`33,222,555` params) predicting **27 BIO labels** across 13 entity categories (`NAME`, `EMAIL`, `PHONE`, `LOCATION`, `COMPANY`, `TITLE`, `DATE`, `DEGREE`, `INSTITUTION`, `FIELD`, `SKILL`, `CERT`, `LANGUAGE`).
   - Verified Kaggle dev-val metrics (`oksomu/resume-ner`, 652 resumes / 14,596 spans): **97.08%** FP32 (`126.97 MiB`, `46.84 ms` CPU) / **96.86%** INT8 (`32.28 MiB`, `39.97 ms` CPU).
   - If `onnx/model*.onnx` binaries are absent on disk, returns `isFallback: true`, `isNeural: false` via Native Self Engine without crashing.

2. **`AuraATS-Semantic-MiniLM-V1` (`embeddingAdapter.ts`):**
   - Tokenizes text (max 256 tokens) via `models/semantic-minilm-v1/tokenizer.json`.
   - Computes 384-d embeddings with attention-mask-weighted mean pooling and Euclidean L2 normalization ($||\vec{v}||_2 = 1.0$).
   - Verified dev-val metrics (`cnamuangtoun/resume-job-description-fit`, 898 pairs): `Recall@1 0.3198`, `Recall@5 0.8266`, `MRR 0.7896`, `nDCG@5 0.8174`, `ROC-AUC 0.7966`, Good Fit `0.4062` vs No Fit `0.1663`; FP32 `86.19 MiB` (`14.35 ms` @ 64 tok) / INT8 per-channel `56.01 MiB` (`12.25 ms`, `90.72%` top-1 agreement).
   - If `.onnx` weights are missing locally, degrades explicitly (`isFallback: true`) to `deterministic-harmonic-hash-384`.

---

## Pipeline 3: Hybrid Multi-Area Match & Skill-Gap Pipeline (`src/utils/matchingEngine.ts`)

Computes deterministic candidate–job fit identically across Candidate and Recruiter dashboards:

1. **Skills Signal (`35%`):** Combines explicit required skills (`80%` weight) + skills extracted dynamically from job descriptions (`20%` weight) + nice-to-have bonus (`+5%`), matched via canonical taxonomy (`skillNormalizer.ts`) across full profile skills, parsed skills, project technologies, certifications, and work history highlights.
2. **Semantic Signal (`25%`):** Uses compatible 384-d neural vector cosine similarity (`70%` weight) + contextual TF/bigram similarity (`30%`) when compatible embeddings exist, or contextual similarity cleanly otherwise.
3. **Experience & Level (`20%`):** Compares `minExperienceYears` and `experienceLevel` against `studentProfile.experienceYears`, headline, and role titles.
4. **Education & Practical Proof (`15%`):** Checks degree hierarchy (`High School` → `Bachelor's` → `Master's` → `PhD`), relevant field of study, matching projects, certifications, and quantified work highlights.
5. **Role/Location & Health (`5%`):** Evaluates `Remote`/`Hybrid`/`Onsite` city alignment, role title overlap, and ATS resume health.
6. **Guardrails & 5-Area Diagnostics:** Caps composite score below `80%` when critical degree, experience (`>=2 yrs` short), or `>=50%` core skill requirements are missing, and emits 5 structured diagnostic panels (`Skills`, `Experience`, `Education`, `Practical Proof`, `Role & Location`).

---

## Pipeline 4: Python Research Pipeline Bridge (`/pipeline/` & `/api/python/*`)

`server.ts` executes `python3 pipeline/cli_runner.py` to demonstrate and benchmark the 5-stage Python research architecture:
1. **Stage 1 (`pii_protector.py`):** Redacts emails, phone numbers, CNICs, social URLs, and addresses.
2. **Stage 2 (`slm_extractor.py` & `schema_validator.py`):** Runs HF transformer pipeline if local Python ML packages/weights are available, otherwise transparently runs `deterministic_taxonomy_fallback` with verbatim evidence quotes.
3. **Stage 3 (`embedding_engine.py`):** Generates 384-d embeddings (`sentence_transformer` or `dense_subword_projection_fallback`, reported in `runtime_modes`).
4. **Stage 4 (`hybrid_matcher.py`):** Combines semantic, Okapi BM25 lexical score, skill coverage, experience, education, and RRF (`k = 60`).
5. **Stage 5 (`skill_gap_rag.py`):** Produces grounded 12-week learning phases with citations.
6. **Benchmark Suite (`evaluator_ablation.py`):** Serves `verified_hf_benchmarks` (exact HF dev-val metrics for MiniLM-V3 & Semantic-V1) plus reference Python ablation tables (`Tables 1–4`).

---

## Pipeline 5: Live-Data OLS Regression & Market Forecasting (`AdminDashboard`)

- **`LinearRegressionLab.tsx`:** Builds `(x, y)` scatter datasets directly from active database/sandbox `jobs` & `candidates` records (experience vs offered salary midpoint, ATS health vs computed match score, skill count vs match score, match score vs funnel progress), computing exact OLS slope $m$, intercept $b$, $R^2$, $r$, $MSE$, $RMSE$, and $SE$ with Python Scikit-Learn export.
- **`MarketPredictionEngine.tsx`:** Derives observed demand shares, candidate supply coverage, active domain counts, and observed salary averages directly from live `jobs` & `candidates` records before applying configurable 3m/6m/12m horizon & macro scenario multipliers.
