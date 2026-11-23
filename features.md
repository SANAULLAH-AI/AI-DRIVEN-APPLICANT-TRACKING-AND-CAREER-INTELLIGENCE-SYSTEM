# AuraATS — Features & Capabilities Matrix

AuraATS integrates multi-engine resume parsing, custom fine-tuned Hugging Face ONNX models, hybrid multi-area skill-gap evaluation, recruiter threshold filtering, institutional analytics, and Python research pipelines.

---

## 1. Public Discovery & Live ATS Playground (`LandingPage.tsx`)

| Feature | Description | Implementation |
| :--- | :--- | :--- |
| **Interactive Live Parser** | Paste resume text or upload `.pdf`/`.docx`/`.txt` for immediate ATS scoring without signing in. | `LandingPage.tsx`, `/api/live-test` |
| **Browser PDF Extraction** | Extract text directly inside browser memory without sending binary PDFs externally. | `clientPdfExtractor.ts` (`pdfjs-dist` v6.4) |
| **Sample Talent Presets** | One-click sample profiles for instant live testing. | `LandingPage.tsx` |
| **Multi-Engine Selector** | Switch between Self Native, MiniLM-V3, Gemini (`gemini-4-hydrogen`), Grok/Groq, OpenRouter, and Hybrid. | `/api/parse-resume`, `/api/live-test` |
| **Engineering Team Profiles** | Live showcase synced from `/api/admin/developer-profile`. | `DeveloperProfileModal` / Landing team section |
| **4-Role Auth Portal** | Sign in or register as Student, Recruiter, Institution, or Admin. | `AuthPortal.tsx` |

---

## 2. Candidate Workspace (`StudentDashboard.tsx`, `SkillGapView.tsx`)

| Feature | Description | Implementation |
| :--- | :--- | :--- |
| **Full Profile + Resume Sync** | Combines skills, `workHistory`, `projects`, `certifications`, `education`, `headline`, `desiredRole`, `experienceYears`, `location`, and 384-d embeddings generated on profile save as well as PDF parse. | `StudentAccountSettings.tsx`, `ResumeUploader.tsx` |
| **5-Area Hybrid Skill-Gap Engine** | Scores Skills (`35%`), Semantic (`25%`), Experience (`20%`), Education & Practical Proof (`15%`), and Role/Location & Health (`5%`) with qualification guardrails. | `matchingEngine.ts` |
| **Full-Page Company & Roadmap Views** | Dedicated full-page workspaces for Company Details (`CompanyDetailModal.tsx`), Career Roadmap & Mindmap (`PersonalizedRoadmapModal.tsx`), and Direct Inquiries (`SendInquiryModal.tsx`). | Full-page views inside `StudentDashboard.tsx` |
| **Strict Inquiry Gating** | Direct recruiter inquiries unlock only when verified match score meets `>= 90%`, enforced identically on job cards and inside Company Details. | `StudentDashboard.tsx`, `CompanyDetailModal.tsx` |
| **Work Status Privacy Toggle** | Switch between `open_to_work` and `already_working` to pause automated employer sourcing alerts. | `StudentAccountSettings.tsx` |
| **Multi-Model BYOAK Edge Execution** | Client-local API key dispatch for Gemini, Grok, Claude, OpenAI, Groq, and OpenRouter with instant local fallback. | `BYOAKSettingsModal.tsx`, `byoakClient.ts` |

---

## 3. Recruiter Talent Hub (`RecruiterDashboard.tsx`, `CandidatePoolView.tsx`)

| Feature | Description | Implementation |
| :--- | :--- | :--- |
| **Job Requisition Builder** | Full-page studio (`PostJobModal.tsx`) separating vector matching fields (`shortSummary`, `requiredSkills`, `niceToHaveSkills`, `minEducation`, `minExperienceYears`, `experienceLevel`) from human `detailedDescription`. | `PostJobModal.tsx` |
| **Configurable Match Guard** | Filters candidate pools by the recruiter's configurable `atsMinMatchThreshold` (default `80%`) and displays true threshold-matched counts on the dashboard. | `RecruiterDashboard.tsx`, `matchingEngine.ts` |
| **Consistent Score Parity** | Evaluates candidate profiles and resumes identically across Student and Recruiter portals. | `matchingEngine.ts` |
| **Full-Page Candidate Profile View** | Inspect complete candidate resumes, 5-area gap breakdown, and scores directly from the Candidate Pool, Application Pipeline, and Inquiry Center (`CandidateDetailModal.tsx`). | `RecruiterDashboard.tsx`, `CandidateDetailModal.tsx` |
| **Side-by-Side Comparison Matrix** | Compare shortlisted candidates across skills, experience, and dimension scores. | `CandidatePoolView.tsx` |
| **Interview Coordination & Notes** | Manage application stages (`Applied` → `Offered`), schedule video interviews, reply to inquiries, and store private evaluation ratings. | `/api/applications`, `/api/notifications`, `/api/recruiter/candidate-notes` |

---

## 4. Institutional EdTech Placement Hub (`InstitutionalDashboard.tsx`)

| Feature | Description | Implementation |
| :--- | :--- | :--- |
| **Industry Demand vs. Cohort Intelligence** | Cross-references active recruiter job requirements against student cohort profiles to identify Critical Deficits and Market-Aligned skills. | `curriculumGenerator.ts`, `/api/institution/overview` |
| **Full-Page Syllabus Generator** | Generates 4-week technical syllabi with hands-on labs and capstone specs downloadable as Markdown. | `SyllabusProposalModal.tsx` |
| **Employer Talent Book** | Full-page curated candidate roster with instant student anonymization toggle (`STU-...`), access keys, and JSON export. | `EmployerTalentBookModal.tsx` |

---

## 5. SaaS Admin & Python AI Research Center (`AdminDashboard.tsx`, `PythonPipelineLab.tsx`)

| Feature | Description | Performance / Reality Note |
| :--- | :--- | :--- |
| **System Mode Switcher** | Toggle between Sandbox (`demo`) and Live MongoDB Atlas (`production`). | `/api/admin/system-mode` |
| **Parsing Engine Selection & 4-Engine Benchmark** | Select global parser engine (`auto`, `self`, `minilm-v3`, `gemini`, `grok`, `openrouter`, `hybrid`) and compare live latency/extraction accuracy. | `/api/admin/config`, `/api/admin/test-all-engines` |
| **`AuraATS-Resume-Parser-MiniLM-V3` (`V3-A`)** | 12-layer `BertForTokenClassification` (`33,222,555` params, 27 BIO labels). Verified Kaggle dev-val on 652 resumes: **97.08% FP32** (`126.97 MiB`, `46.84 ms`) / **96.86% INT8** (`32.28 MiB`, `39.97 ms`). | Reports `ready` or `fallback_only` honestly via `/api/ml/health` |
| **`AuraATS-Semantic-MiniLM-V1`** | 6-layer MiniLM-L6 (`all-MiniLM-L6-v2`, 384-d mean pooling + L2 norm, Triplet Margin `0.15`). Verified 898 dev-val pairs: `MRR 0.7896`, `nDCG@5 0.8174`, `Recall@5 0.8266`, `ROC-AUC 0.7966`, Good `0.4062` vs No Fit `0.1663`, FP32 `86.19 MiB` (`14.35 ms` @ 64 tok) / INT8 `56.01 MiB` (`12.25 ms`). | Caveat: external `rahulrajpu676` Spearman dropped (`0.1393` vs `0.1982`); falls back to `deterministic-harmonic-hash-384` if binaries absent |
| **Data-Driven OLS Linear Regression Lab** | Computes closed-form slope, intercept, $R^2$, $r$, MSE, RMSE, SE on live DB jobs/candidates with Scikit-Learn export. | `LinearRegressionLab.tsx` |
| **Live Market Prediction Engine** | Models 3m/6m/12m demand and salary projections anchored on live DB counts and candidate skill supply. | `MarketPredictionEngine.tsx` |
| **Python AI Research Lab** | Executes Python 5-layer pipeline (`runtime_modes`), displays verified HF benchmark tables & Python blueprint ablations, simulates Atlas `$vectorSearch`, and explores 14 `.py` scripts. | `PythonPipelineLab.tsx`, `/api/python/*` |
