# AuraATS — Multi-Engine AI Applicant Tracking System & Talent Intelligence Platform

[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-blue.svg)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-19-61dafb.svg)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-6-646cff.svg)](https://vitejs.dev/)
[![Transformers.js](https://img.shields.io/badge/ONNX-@xenova%2Ftransformers-green.svg)](https://huggingface.co/docs/transformers.js)
[![Hugging Face](https://img.shields.io/badge/Hugging_Face-AuraATS_Models-orange.svg)](https://huggingface.co/sanaullah7964)
[![MongoDB Atlas](https://img.shields.io/badge/MongoDB_Atlas-Mongoose-brightgreen.svg)](https://www.mongodb.com/atlas)
[![Tailwind CSS](https://img.shields.io/badge/TailwindCSS-v4-38bdf8.svg)](https://tailwindcss.com/)

---

## Executive Overview

**AuraATS** is a full-stack Applicant Tracking System (ATS), Multi-Engine Resume Parser, Hybrid Multi-Area Skill-Gap Analytics Platform, and Institutional Placement Hub.

Built with **React 19 + Vite 6 + Tailwind CSS v4** on the client and **Express + Node.js (`tsx server.ts`) + MongoDB Atlas** on the backend, AuraATS combines:
- A 5-engine resume parsing pipeline (`Self Native`, `MiniLM-V3`, `Gemini`, `Grok`, and `Hybrid Ensemble`) with automatic fallback.
- Two custom fine-tuned Hugging Face ONNX models trained by **Sanaullah** and executed locally via `@xenova/transformers` (`env.allowLocalModels = true`) when binary `.onnx` weights are present on disk.
- Client-side PDF text extraction (`pdfjs-dist`), local 384-dimensional embeddings (`@xenova/transformers` / deterministic hash fallback), and BYOAK (Bring Your Own API Key) direct browser-to-LLM roadmap synthesis.
- Full-page portal workflows across **Candidate (Student)**, **Recruiter**, **Institution**, **Admin**, and the **Python AI Research Lab**.

---

## Core Engineering Team

| Engineer | Role | Focus Areas | Links |
| :--- | :--- | :--- | :--- |
| **Sanaullah** | Lead AI / ML Engineer & Model Architect | MiniLM Fine-Tuning, BIO Token Classification NER, Triplet Embeddings, ONNX Quantization | [huggingface.co/sanaullah7964](https://huggingface.co/sanaullah7964) |
| **Khawaja Touseeq** | Lead Full-Stack Web Architect | React 19 SPA, Express/TypeScript API, MongoDB Atlas, Cloudinary Media Sync | Full-Stack Web & Cloud Architecture |

---

## Custom Hugging Face ONNX Models

AuraATS integrates two custom fine-tuned transformer models hosted on Hugging Face. When `.onnx` binaries are downloaded locally (`npm run download:models`), they run via `@xenova/transformers` with automatic fallback to Native Self Engine / deterministic vectors whenever binary weights are absent.

### 1. AuraATS Resume Parser MiniLM V3 (`V3-A`)
- **Hugging Face Repo:** [`sanaullah7964/AuraATS-Resume-Parser-MiniLM-V3`](https://huggingface.co/sanaullah7964/AuraATS-Resume-Parser-MiniLM-V3)
- **Architecture:** `BertForTokenClassification` (12 layers, 384 hidden dimensions, 12 attention heads, **33,222,555** parameters)
- **Base Checkpoint:** `sanaullah7964/AuraATS-Resume-Parser-MiniLM-V2`
- **Task & Labels:** Token Classification across **27 BIO labels** and **13 entity types** (`NAME`, `EMAIL`, `PHONE`, `LOCATION`, `COMPANY`, `TITLE`, `DATE`, `DEGREE`, `INSTITUTION`, `FIELD`, `SKILL`, `CERT`, `LANGUAGE`)
- **Dataset & Verified Dev-Val Metrics (`oksomu/resume-ner`, 652 resumes / 740 windows / 14,596 gold spans):**
  - **FP32 (`onnx/model.onnx`, `126.97 MiB`):** **97.08%** Strict F1 (`96.87%` Precision, `97.29%` Recall), `~46.84 ms` sequential CPU per window
  - **Dynamic INT8 (`onnx/model_quantized.onnx`, `32.28 MiB`, `-74.58%` size):** **96.86%** Strict F1 (`96.82%` P, `96.90%` R), `~39.97 ms` sequential CPU per window
  - **Exp B (Partial Fine-Tune, upper 4 layers + head):** `96.66%` Strict F1 at Epoch 2
- **Known Limitations:** Dev-val metrics come from the validation split used during checkpoint selection; `LANGUAGE` has only 1 gold span in dev-val (`0%` F1); independent external evaluation and full browser JSON parity remain **Pending**.

### 2. AuraATS Semantic MiniLM V1
- **Hugging Face Repo:** [`sanaullah7964/AuraATS-Semantic-MiniLM-V1`](https://huggingface.co/sanaullah7964/AuraATS-Semantic-MiniLM-V1)
- **Base Model & Architecture:** `sentence-transformers/all-MiniLM-L6-v2` (6 layers, 384 hidden dims, 12 heads, max 256 tokens, ONNX opset 17, attention-mask mean pooling + L2 normalization)
- **Training Objective:** Cosine-distance Triplet Margin Loss (`margin = 0.15`), 3 epochs on `cnamuangtoun/resume-job-description-fit` (`5,330` train / `898` val pairs; `88.82%` val triplet accuracy)
- **Verified Dev-Val Ranking Metrics (`898` pairs, `97` resumes):**
  - `Recall@1`: **0.3198** (vs `0.2411` pretrained)
  - `Recall@5`: **0.8266** (vs `0.7104` pretrained)
  - `MRR`: **0.7896** (vs `0.5956` pretrained)
  - `nDCG@5`: **0.8174** (vs `0.6609` pretrained)
  - `Good Fit ROC-AUC`: **0.7966** (vs `0.6162` pretrained)
  - **Mean Cosine Separation:** Good Fit `0.4062` | Potential Fit `0.2859` | No Fit `0.1663`
- **Quantization & Latency:**
  - **FP32 (`86.19 MiB`):** `14.35 ms` median CPU (Batch 1, 64 tok) / `65.51 ms` (256 tok)
  - **Per-Channel INT8 MatMul (`56.01 MiB`, `-35.02%`):** `12.25 ms` (64 tok), `90.72%` Top-1 ranking agreement with FP32
- **Known Limitations:** External benchmark on `rahulrajpu676/job-resume-matching` (`122,560` pairs) showed domain shift (`Spearman 0.1393` vs `0.1982` pretrained); Node.js WASM inference passed while browser verification remains **Pending**.

---

## Functional Modules & Portals

### 1. Public Landing & Live ATS Parser Playground (`/`)
- Instant live resume parsing without authentication, file drag-and-drop (`PDF`, `DOCX`, `TXT`), sample talent presets, and multi-engine comparison.
- Role-based Auth Portal supporting `student`, `recruiter`, `institution`, and `admin` roles.

### 2. Candidate Workspace (`StudentDashboard.tsx`)
- Full profile + parsed resume management (`skills`, `workHistory`, `projects`, `certifications`, `education`, `desiredRole`, `experienceYears`, `location`, semantic embeddings).
- **Hybrid Multi-Area Skill Gap & Match Engine (`matchingEngine.ts`):** Evaluates 5 dimensions (`Skills 35%`, `Semantic 25%`, `Experience 20%`, `Education & Practical Proof 15%`, `Role/Location & Health 5%`) with qualification guardrails.
- **Full-Page Detail & Action Screens:** Company details, Personalized Career Roadmap / Mindmap (`PersonalizedRoadmapModal`), Direct Recruiter Inquiries (`>= 90%` strict match gated consistently across job cards and company details), and Interview Coordination.
- **Work Status Privacy Toggle:** `open_to_work` vs `already_working` (pauses automated sourcing alerts when employed).

### 3. Recruiter Talent Acquisition Hub (`RecruiterDashboard.tsx`)
- Full-page Job Requisition Builder (`PostJobModal`) separating `shortSummary` / `requiredSkills` / `minEducation` / `minExperienceYears` for vector & gap evaluation from human-facing `detailedDescription`.
- **Configurable Recruiter Match Threshold (`atsMinMatchThreshold`, default `80%`):** Filters candidate sourcing pools, displays threshold-qualified counts accurately on the dashboard, and keeps scores consistent with student portal calculations.
- **Candidate Pool & Inquiry Center Actionability:** Full-page `CandidateDetailModal` inspection and direct candidate profile access from both the candidate pool and the Inquiry Inbox, alongside side-by-side matrix comparison (`CandidatePoolView`), application Kanban/status updates, and interview scheduling.

### 4. SaaS Administrator & Diagnostics Center (`AdminDashboard.tsx`)
- **System Mode Converter:** Toggle between Sandbox (`demo`) and Live MongoDB Atlas (`production`).
- **Parsing Engine Selection & 4-Engine Benchmark Lab:** Switch active global parser engine (`auto`, `self`, `minilm-v3`, `gemini`, `grok`, `openrouter`, `hybrid`) and execute comparative benchmarks.
- **Custom ONNX Models Tab (`/api/ml/health`):** Inspect real disk weight presence (`onnxWeightsPresent`), SHA-256 verification status, precision mode (`fp32`/`int8`), and run honest inference sandbox tests reporting `isNeural` and `isFallback`.
- **Live Data-Driven ML Analytics:** `LinearRegressionLab.tsx` (OLS regression on live DB pairs) and `MarketPredictionEngine.tsx` (forecasting anchored on real active jobs and candidate supply), plus Team Profiles, Audit Logs, and Database Maintenance.
- **Python AI Models & Research Pipeline Lab (`PythonPipelineLab.tsx`):** Inspect live `/api/python/*` execution (`runtime_modes`), verified Hugging Face benchmark tables, Python blueprint ablations, MongoDB Atlas `$vectorSearch` simulator, and downloadable `.py` scripts.

### 5. Institutional EdTech Placement Hub (`InstitutionalDashboard.tsx`)
- Real-time Industry Demand vs. Cohort Coverage intelligence (`curriculumGenerator.ts`).
- Full-page Syllabus Intervention Builder (`SyllabusProposalModal`) with Markdown export.
- Curated Employer Talent Book (`EmployerTalentBookModal`) with anonymization privacy toggles and JSON export.

---

## Offline ONNX Models Setup

```bash
# 1. Install Node dependencies
npm install

# 2. Download missing .onnx & safetensors weights from Hugging Face
npm run download:models

# 3. Verify ONNX sessions, tokenizers, and SHA-256 integrity
npm run verify:models
```

---

## Key REST API Endpoints

| Route | Method | Description |
| :--- | :--- | :--- |
| `/api/health` | `GET` | Server uptime, MongoDB Atlas & Cloudinary connection status |
| `/api/ml/health` | `GET` | Real ONNX disk weight checks, byte counts, SHA-256, `ready` vs `fallback_only` status |
| `/api/ml/parse-v3` | `POST` | NER extraction via `AuraATS-Resume-Parser-MiniLM-V3` (with explicit Native fallback telemetry) |
| `/api/ml/embed-v1` | `POST` | 384-d unit vector generation via `AuraATS-Semantic-MiniLM-V1` (with explicit hash fallback telemetry) |
| `/api/ml/shadow-evaluate` | `POST` | Non-blocking cosine similarity check between resume and job text |
| `/api/parse-resume` | `POST` | Multi-engine resume parsing (`self`, `minilm-v3`, `gemini`, `grok`, `openrouter`, `hybrid`) |
| `/api/match-job` | `POST` | Server-side candidate-to-job compatibility evaluation |
| `/api/jobs` | `GET`/`POST`/`PUT`/`DELETE` | Job requisition CRUD with vector embeddings |
| `/api/candidates` | `GET`/`POST` | Candidate profile retrieval & sync (`/api/candidates/sync-parsed`) |
| `/api/applications` | `GET`/`POST`/`PUT`/`DELETE` | Applications, recruiter stages, and interview scheduling |
| `/api/notifications` | `GET`/`POST`/`PATCH`/`DELETE` | Inquiries, interview invites, and threaded replies (`/reply`) |
| `/api/admin/config` | `GET`/`POST` | Global parser engine config & thresholds |
| `/api/admin/test-all-engines` | `POST` | Multi-engine comparative benchmark runner |
| `/api/python/*` | `GET`/`POST` | Python bridge (`status`, `pipeline/run`, `ablation/run`, `models/info`, `code/files`) |
| `/api/vector-search/*` | `GET`/`POST` | MongoDB Atlas `$vectorSearch` index spec and similarity query runner |

---

## Local Development

```bash
npm install
cp .env.example .env
npm run dev
```

Runs Express + Vite middleware on **`http://localhost:3000`**.
