# AuraATS — Full System Specification

AuraATS is a multi-tenant AI Applicant Tracking System (ATS), Multi-Engine Resume Parser, Hybrid Skill-Gap Analytics Platform, and Institutional Talent Placement Suite.

---

## 1. System Identity & Core Tenets

1. **Full-Profile + Resume Hybrid Evaluation:** Compatibility is never judged by isolated keyword tags alone. `src/utils/matchingEngine.ts` evaluates explicit required skills, implicit job-description competencies, 384-d semantic vectors, experience duration and seniority level, degree level and field relevance, practical proof (projects, certifications, work highlights), role title alignment, and location compatibility.
2. **Dual-Persistence Independence:** Operates cleanly in both **Sandbox Mode (`demo`)** and **Live MongoDB Atlas Mode (`production`)** with Cloudinary media storage (`server/cloudinary.ts`).
3. **Truthful Local ONNX & Graceful Fallbacks:** Integrates Sanaullah's two custom Hugging Face ONNX models (`AuraATS-Resume-Parser-MiniLM-V3` and `AuraATS-Semantic-MiniLM-V1`) via `@xenova/transformers` (`env.allowLocalModels = true`, `env.allowRemoteModels = false`). Whenever binary `.onnx` weights are absent on disk, diagnostics report `fallback_only` / `isFallback: true` transparently and route cleanly to Native Self Engine / deterministic vectors.
4. **Full-Page Action Screens:** Detail views, career roadmaps, inquiry composers, job creators, academic syllabus generators, and talent books render as full-page views with structured navigation instead of cramped popups.

---

## 2. Technology Stack (`package.json`)

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **Frontend Framework** | React 19 + TypeScript 5.8 + Vite 6 | Single-Page Application (SPA) |
| **Styling & Motion** | Tailwind CSS v4 + Lucide React + Motion | High-contrast responsive UI and transitions |
| **Client PDF Ingestion** | `pdfjs-dist` v6.4 (`clientPdfExtractor.ts`) | In-browser text extraction from PDFs |
| **Local ONNX Inference** | `@xenova/transformers` (`^2.17.2`) | Browser & Node local ONNX execution (graceful fallback when binaries missing) |
| **Backend Server** | Node.js + Express (`tsx server.ts`) | REST APIs, Vite dev middleware, production bundling |
| **Database** | MongoDB Atlas + Mongoose (`ats_parsing_db`) | Multi-tenant persistence + Atlas `$vectorSearch` schema |
| **Media Storage** | Cloudinary SDK | Signed resume uploads & profile avatars |
| **AI Cloud Engines** | `@google/genai` (`gemini-4-hydrogen`), Groq (`llama-3.3-70b-versatile`), xAI Grok (`grok-2-latest`), OpenRouter | Multi-engine resume parsing & enhancement |
| **Custom HF Models** | `sanaullah7964/AuraATS-Resume-Parser-MiniLM-V3` & `sanaullah7964/AuraATS-Semantic-MiniLM-V1` | Custom 12-layer BIO NER (`97.08%` FP32 F1) & 6-layer Triplet Semantic Embedder (`MRR 0.7896`) |
| **Python Research Bridge** | Python 3 (`pipeline/cli_runner.py`, `scripts/ml_training/*`) | PII Shield, SLM/taxonomy extractor, BM25+RRF matcher, RAG roadmap, verified HF ablation suite |

---

## 3. Repository Structure

```text
├── server.ts                         # Express entry point, REST routes, /api/python bridge, Vite middleware
├── server/
│   ├── db.ts                         # Mongoose schemas (9 models) & ATLAS_CANDIDATE_VECTOR_INDEX_SPEC
│   ├── cloudinary.ts                 # Cloudinary CDN uploader
│   ├── pdfExtractor.ts               # Server-side PDF text extractor
│   ├── resumeEngine.ts               # 5-engine parser orchestrator (self, minilm-v3, gemini, grok, openrouter, hybrid)
│   └── ml/
│       ├── modelConfig.ts            # Feature flags, precision settings, paths to /models/
│       ├── modelRegistry.ts          # @xenova/transformers local loader, manifest/SHA-256 & binary disk checker
│       ├── parserAdapter.ts          # MiniLM-V3 windowed BIO inference + Self fallback
│       ├── bioDecoder.ts             # 27 BIO entity span decoder
│       ├── embeddingAdapter.ts       # Semantic-V1 mean pooling + L2 norm + hash fallback
│       ├── modelRouter.ts            # /api/ml/* endpoints
│       └── types.ts                  # Health & inference report types
├── models/
│   ├── resume-parser-v3/             # Config, labels.json, tokenizers, release_manifest.json, official README
│   └── semantic-minilm-v1/           # Config, 1_Pooling/, tokenizers, official README
├── pipeline/                         # Python research architecture (10 modules + cli_runner.py)
├── scripts/
│   ├── download_models.py            # Automated HF binary download script
│   ├── verify_models_deep.mjs        # Deep integrity & ONNX session verifier
│   └── ml_training/                  # Kaggle NER trainer, MNRL embedder trainer, evaluator & QLoRA script
└── src/
    ├── App.tsx                       # Root application & role state
    ├── types.ts                      # TypeScript domain models & multi-area Gap types
    ├── components/
    │   ├── landing/                  # LandingPage.tsx
    │   ├── student/                  # StudentDashboard, SkillGapView, ResumeUploader, StudentAccountSettings
    │   ├── recruiter/                # RecruiterDashboard, CandidatePoolView
    │   ├── institution/              # InstitutionalDashboard, SyllabusProposalModal, EmployerTalentBookModal
    │   ├── admin/                    # AdminDashboard, LinearRegressionLab, MarketPredictionEngine
    │   ├── python/                   # PythonPipelineLab.tsx
    │   ├── modals/                   # Full-page detail/action views & Auth modals
    │   └── common/                   # ErrorBoundary, NotificationCenter, Navbar, Footer
    └── utils/
        ├── matchingEngine.ts         # 5-area Hybrid Match & Multi-Dimension Skill Gap analyzer
        ├── skillNormalizer.ts        # Canonical skill taxonomy & JD implicit skill extractor
        ├── clientEmbedding.ts        # 384-d @xenova/transformers + harmonic hash embedding & compatibility check
        ├── clientPdfExtractor.ts     # pdfjs-dist browser PDF parser
        ├── curriculumGenerator.ts    # Employer demand vs cohort coverage analyzer
        └── byoakClient.ts            # Client-side multi-LLM BYOAK dispatcher
```

---

## 4. End-to-End Workflows

1. **Candidate Workflow (`StudentDashboard.tsx`):**
   - Uploads resume or updates structured profile (`skills`, `workHistory`, `projects`, `certifications`, `education`, `experienceYears`, `location`), generating 384-d embeddings on profile save as well as PDF parse.
   - Views calibrated **5-Area Gap Diagnostics** (`Skills`, `Experience`, `Education`, `Practical Proof`, `Role & Location`) computed via `matchingEngine.ts`.
   - Applies directly when passing recruiter thresholds, opens full-page `PersonalizedRoadmapModal` to bridge gaps, or sends gated direct inquiries (`>= 90%`) from either job cards or `CompanyDetailModal`.
2. **Recruiter Workflow (`RecruiterDashboard.tsx`):**
   - Publishes requisitions via full-page `PostJobModal` specifying `shortSummary`, `requiredSkills`, `niceToHaveSkills`, `minEducation`, `minExperienceYears`, `experienceLevel`, `locationType`, and `detailedDescription`.
   - Views threshold-qualified candidate counts matching their configured `atsMinMatchThreshold`, compares profiles in `CandidatePoolView`, inspects full candidate profiles directly from both the pool and the Inquiry Center (`CandidateDetailModal`), and schedules interviews.
3. **Institution Workflow (`InstitutionalDashboard.tsx`):**
   - Cross-references live jobs vs cohort skills to produce markdown-exportable syllabi (`SyllabusProposalModal`) and anonymized corporate talent showcases (`EmployerTalentBookModal`).
4. **Admin & Python AI Workflow (`AdminDashboard.tsx`, `PythonPipelineLab.tsx`):**
   - Manages sandbox/production persistence, global parser engine routing, 4-engine comparative benchmarks, truthful Custom ONNX diagnostics (`/api/ml/health`), live DB-grounded Linear Regression & Market Prediction labs, and the 5-stage Python Research Pipeline Lab.
