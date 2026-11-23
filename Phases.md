# AuraATS — Project Implementation Phases & Evolution

This log summarizes the verified engineering milestones delivered across the AuraATS platform.

---

## Phase 1–3: Multi-Engine Core, Persistence & Mode Governance
- **Multi-Role SPA Shell (React 19 + Vite 6 + Tailwind v4):** Role views for Candidate, Recruiter, Institution, and SaaS Administrator.
- **5-Engine Resume Parsing (`server/resumeEngine.ts`):** Implemented `self` native regex/taxonomy parser alongside `gemini` (`gemini-4-hydrogen`), `grok` (Groq `llama-3.3-70b-versatile` / xAI `grok-2-latest`), `openrouter`, and `hybrid` consensus with automatic fallback.
- **Dual Persistence & Media Storage (`server/db.ts`, `server/cloudinary.ts`):** Connected MongoDB Atlas Mongoose schemas (`ats_parsing_db`) with an isolated `demo` sandbox mode and Cloudinary file/avatar upload support.

## Phase 4–6: Recruiter Threshold Filtering, BYOAK & Institutional Intelligence
- **Configurable Recruiter Match Thresholds & Notifications:** Added `atsMinMatchThreshold`, inquiry threads (`/api/notifications`), interview scheduling, and private recruiter evaluation notes (`CandidateNoteModel`).
- **Browser Edge Compute & BYOAK:** Added client-side PDF parsing (`clientPdfExtractor.ts`), 384-d embeddings (`clientEmbedding.ts`), and browser-only BYOAK LLM dispatch (`byoakClient.ts`) supporting 6 providers with instant zero-key fallback.
- **Institutional EdTech Hub (`InstitutionalDashboard.tsx`):** Cross-referenced active jobs against student cohorts (`curriculumGenerator.ts`) with Markdown syllabus export (`SyllabusProposalModal`) and anonymized employer Talent Books (`EmployerTalentBookModal`).

## Phase 7–8: Full-Profile Hybrid Skill-Gap Engine, Strict Gating & Full-Page UX
- **Hybrid 5-Area Skill-Gap Analysis (`matchingEngine.ts`):** Upgraded matching from simple tag checks to full-profile evaluation across Skills (`35%`), Semantic Vectors (`25%`), Experience/Seniority (`20%`), Education/Field & Practical Proof (`15%`), and Role/Location & Health (`5%`), enforcing consistent scores across both Student and Recruiter portals.
- **Dashboard Threshold Accuracy & Inquiry Profile Access:** Updated Recruiter dashboard counts to report true threshold-matched candidates and linked full-page candidate profile inspection directly inside both the Candidate Pool and the Inquiry Center.
- **Strict Inquiry Gating & Full-Page Views:** Enforced identical `>= 90%` inquiry gating on both job cards and `CompanyDetailModal`, fixed Mongoose conflicting nested update paths (`$set` safety), ensured unique React keys, and converted popup detail/action screens into structured full-page views.

## Phase 9–10: Custom Hugging Face ONNX Models, Truthful Diagnostics & Live DB Analytics
- **Custom Hugging Face ONNX Subsystem (`/server/ml/`, `models/`):** Integrated **`sanaullah7964/AuraATS-Resume-Parser-MiniLM-V3`** (`V3-A`, 12L/384H, 33.22M params, 27 BIO labels, `97.08%` FP32 / `96.86%` INT8 Strict F1 on dev-val) and **`sanaullah7964/AuraATS-Semantic-MiniLM-V1`** (MiniLM-L6, 384-d Triplet Margin, `MRR 0.7896`, `nDCG@5 0.8174`, `ROC-AUC 0.7966`) via `@xenova/transformers`.
- **Truthful Runtime Telemetry (`/api/ml/health`, `AdminDashboard.tsx`):** Added real `.onnx` disk presence detection (`onnxWeightsPresent`, `status: 'ready' | 'fallback_only'`), exact HF specs/caveats, live Match Guard telemetry, and live DB counts.
- **Live Data-Driven Admin ML Labs (`LinearRegressionLab.tsx`, `MarketPredictionEngine.tsx`):** Rebuilt OLS scatter regression and market forecasts to compute directly from live DB jobs & candidates.
- **Python AI Lab Verification (`PythonPipelineLab.tsx`, `/api/python/*`):** Fixed `scripts/ml_training/*` registry paths, exposed live `runtime_packages`, `onnx_weights_on_disk`, and `runtime_modes`, and added a dedicated **Verified Hugging Face Benchmarks** section.
