# AuraATS — System Architecture & Engineering Overview

## Executive Overview

AuraATS is a full-stack AI Applicant Tracking System (ATS), Multi-Engine Resume Parser, Hybrid Skill-Gap Analytics Platform, and Institutional Talent Placement Hub built on **React 19 + Vite 6 + Tailwind CSS v4** and an **Express / TypeScript (`tsx server.ts`)** backend connected to **MongoDB Atlas** and **Cloudinary**.

---

## High-Level System Topology

```text
┌──────────────────────────────────────────────────────────────────────────────────────────┐
│                        AuraATS Client SPA (React 19 + Vite 6 + Tailwind v4)              │
│  - Public Discovery & Live ATS Playground (LandingPage.tsx)                              │
│  - Candidate Workspace (StudentDashboard.tsx, SkillGapView.tsx, full-page action views)  │
│  - Recruiter Hub (RecruiterDashboard.tsx, CandidatePoolView.tsx, full-page job/profile)  │
│  - Institutional EdTech Hub (InstitutionalDashboard.tsx, syllabus & talent book views)   │
│  - SaaS Admin & AI Labs (AdminDashboard.tsx, LinearRegressionLab, MarketPredictionEngine)│
│  - Python AI Lab (PythonPipelineLab.tsx)                                                 │
│  - Browser Compute: pdfjs-dist PDF extraction, 384-d embeddings, BYOAK direct dispatch   │
└────────────────────────────────────────────┬─────────────────────────────────────────────┘
                                             │ REST API / JSON (Port 3000)
┌────────────────────────────────────────────▼─────────────────────────────────────────────┐
│                       Express + Node.js Backend (server.ts + server/)                    │
│  - 5-Engine Resume Orchestrator (server/resumeEngine.ts)                                 │
│  - Custom Local ONNX ML Runtime (/api/ml/* via @xenova/transformers + fallbacks)         │
│  - Python Architecture Child-Process Bridge (/api/python/* -> pipeline/cli_runner.py)    │
│  - MongoDB Atlas Vector Search & Match APIs (/api/vector-search/*, /api/match-job)       │
│  - JWT / Bcrypt Auth, RBAC Isolation, Sandbox/Live Mode Switching & Audit Logging        │
└────────────┬──────────────────┬──────────────────────┬───────────────────┬───────────────┘
             │                  │                      │                   │
┌────────────▼──────────┐ ┌─────▼───────────────┐ ┌────▼─────────────┐ ┌───▼───────────────┐
│     MongoDB Atlas     │ │   Cloudinary CDN    │ │ Custom ONNX / HF │ │ Frontier LLM APIs │
│ Users, Jobs, Profiles,│ │ Resumes & Optimized │ │ MiniLM-V3 NER &  │ │ Gemini, Groq/Grok │
│ Apps, Inquiries, Logs │ │ Avatars             │ │ Semantic-V1 Emb. │ │ & OpenRouter      │
└───────────────────────┘ └─────────────────────┘ └──────────────────┘ └───────────────────┘
```

---

## Architectural Layers

### 1. Presentation & Client Compute Layer (`/src`)
- **Framework:** React 19, TypeScript 5.8, Vite 6, Tailwind CSS v4, Lucide Icons, Motion (`motion/react`).
- **Role Workspaces & Full-Page Views:**
  - `LandingPage.tsx`: Public landing page with interactive ATS parser sandbox, sample presets, file drag-and-drop, and `AuthPortal.tsx`.
  - `StudentDashboard.tsx` & `SkillGapView.tsx`: Full profile + resume management (`skills`, `workHistory`, `projects`, `certifications`, `education`, `desiredRole`, `experienceYears`, `location`), hybrid 5-area gap report, strict inquiry gating (`>= 90%` verified consistently on job cards and inside `CompanyDetailModal.tsx`), `PersonalizedRoadmapModal.tsx` full-page roadmap & mindmap screen, and `SendInquiryModal.tsx` full-page inquiry composer.
  - `RecruiterDashboard.tsx` & `CandidatePoolView.tsx`: Configurable match threshold (`atsMinMatchThreshold`, default `80%`), accurate threshold-qualified candidate counts, full-page `PostJobModal.tsx` requisition studio, side-by-side matrix, Kanban/stage tracking, and full-page `CandidateDetailModal.tsx` inspection accessible from both the candidate pool and the Inquiry Center.
  - `InstitutionalDashboard.tsx`: Real-time industry demand vs cohort coverage engine (`curriculumGenerator.ts`), full-page `SyllabusProposalModal.tsx`, and `EmployerTalentBookModal.tsx`.
  - `AdminDashboard.tsx`: Mode switcher (`demo` vs `production`), `Parsing Engine Selection` & `4-Engine Benchmark Lab`, truthful `Custom ONNX Models` telemetry (`ml-diagnostics`), live DB-backed `LinearRegressionLab.tsx` & `MarketPredictionEngine.tsx`, user management, DB maintenance, team profiles, and audit logs.
  - `PythonPipelineLab.tsx`: Interactive Python ML runner, verified HF benchmarks + blueprint ablation tables, HF model specification inspector, MongoDB Atlas `$vectorSearch` simulator, and Python script explorer.
- **Client-Side Utilities (`src/utils/`):**
  - `matchingEngine.ts`: Multi-area hybrid matching engine (`Skills 35%`, `Semantic 25%`, `Experience 20%`, `Education & Practical Proof 15%`, `Role/Location & Health 5%`) + qualification caps and canonical skill normalization (`skillNormalizer.ts`).
  - `clientPdfExtractor.ts`: Binary PDF text extraction in the browser via `pdfjs-dist`.
  - `clientEmbedding.ts`: Client-side `@xenova/transformers` / deterministic 384-d vector generator & vector-space compatibility checks.
  - `byoakClient.ts`: Client-only multi-provider key manager for Gemini (`gemini-4-hydrogen`), Grok (`grok-2-latest`), Claude (`claude-3-5-sonnet-latest`), OpenAI (`gpt-4o-mini`), Groq (`llama-3.3-70b-versatile`), and OpenRouter (`meta-llama/llama-3.3-70b-instruct`), with instant local zero-key roadmap fallback.

### 2. Backend Orchestration & Parsing Layer (`server.ts`, `server/resumeEngine.ts`)
- **Express REST API (Port 3000):** Handles multi-tenant authentication, job/candidate/application/notification CRUD, Cloudinary signed uploads (`server/cloudinary.ts`), server-side PDF extraction (`server/pdfExtractor.ts`), and Vite dev/prod static serving.
- **5-Engine Resume Parsing (`server/resumeEngine.ts`):**
  - `self`: Fast native regex & taxonomy parser (`$0` API cost).
  - `minilm-v3`: Routes to local `AuraATS-Resume-Parser-MiniLM-V3` inference adapter (with deterministic fallback if `.onnx` weights are not downloaded).
  - `gemini`: Google GenAI SDK (`gemini-4-hydrogen`).
  - `grok`: Groq LPU (`llama-3.3-70b-versatile`) / xAI Grok (`grok-2-latest`).
  - `openrouter`: OpenRouter gateway (`google/gemini-2.0-flash-001` default).
  - `hybrid`: Concurrent ensemble consensus across engines.

### 3. Custom Hugging Face ONNX Subsystem (`/server/ml/`)
Powered by `@xenova/transformers` with `env.allowLocalModels = true` and `env.allowRemoteModels = false`, configured via `server/ml/modelConfig.ts`:
- **`modelRegistry.ts`**: Checks disk presence (`onnxWeightsPresent`, `tokenizerPresent`, `modelBytes`, `expectedBytes`), verifies `release_manifest.json` SHA-256 digests, and reports `ready` vs `fallback_only` status honestly via `GET /api/ml/health`.
- **`parserAdapter.ts` & `bioDecoder.ts`**: Runs sliding-window token classification (`sanaullah7964/AuraATS-Resume-Parser-MiniLM-V3`, 12 layers, 384 hidden, `33,222,555` params, 27 BIO labels, `97.08%` FP32 / `96.86%` INT8 Strict F1 on `oksomu/resume-ner` dev-val), reconstructing contact, skills, titles, degrees, and certifications with automatic Self Engine fallback when binary weights are absent.
- **`embeddingAdapter.ts`**: Runs MiniLM-L6 mean pooling + L2 unit normalization (`sanaullah7964/AuraATS-Semantic-MiniLM-V1`, 384-d embeddings, `MRR 0.7896`, `nDCG@5 0.8174`, `ROC-AUC 0.7966`, Good Fit `0.4062` vs No Fit `0.1663` on `cnamuangtoun/resume-job-description-fit` dev-val) with `deterministic-harmonic-hash-384` fallback when binaries are absent.
- **`modelRouter.ts`**: Exposes `/api/ml/health`, `/api/ml/parse-v3`, `/api/ml/embed-v1`, `/api/ml/shadow-evaluate`, `/api/ml/config/precision`.

### 4. Python Research Pipeline Bridge (`/pipeline/` & `/scripts/ml_training/`)
- Express invokes `python3 pipeline/cli_runner.py` for `/api/python/status`, `/api/python/pipeline/run`, `/api/python/ablation/run`, and `/api/python/models/info`, reporting real Python package availability (`torch`, `transformers`, `sentence_transformers`, `onnxruntime`), disk `.onnx` availability, live `runtime_modes`, and verified Hugging Face benchmarks.
- Source code explorer (`/api/python/code/files`) exposes all 14 Python modules across `pipeline/` and `scripts/ml_training/`.
