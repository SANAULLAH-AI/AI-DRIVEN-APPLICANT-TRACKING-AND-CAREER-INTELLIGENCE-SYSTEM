# AuraATS — Security Architecture & Privacy Safeguards

AuraATS enforces strict separation between client secrets, server environment variables, candidate PII, and multi-tenant role workspaces.

---

## 1. Server Secret Isolation & BYOAK Boundary

- **Backend Environment Secrets:** Platform-level credentials (`MONGODB_URI`, `GEMINI_API_KEY`, `GROK_API_KEY`, `GROQ_API_KEY`, `OPENROUTER_API_KEY`, `CLOUDINARY_*`, `JWT_SECRET`) reside only in server environment variables (`server.ts`, `server/db.ts`, `server/cloudinary.ts`) and are never embedded into Vite `VITE_*` client bundles.
- **Zero-Server-Cost BYOAK (`src/utils/byoakClient.ts`):** User-supplied keys (Gemini, Grok, Claude, OpenAI, Groq, OpenRouter) stay exclusively in browser `localStorage` and dispatch HTTPS requests directly from the browser to the selected provider—never stored or logged by the Express server.
- **No Secret Leakage in Documentation:** `.md` guides reference placeholders only; real keys belong solely in local `.env` or runtime secret managers.

---

## 2. Authentication & Data Update Safety

- **Password Hashing:** User registration hashes passwords with `bcryptjs` (`UserSchema` in `server/db.ts`) and strips password hashes before returning user records.
- **Conflict-Free MongoDB Updates (`server.ts`):** Profile synchronization (`POST /api/auth/update-profile` and `POST /api/candidates/sync-parsed`) ensures nested dot-notation updates never collide with parent object `$set` paths.

---

## 3. Candidate Privacy & Gating Controls

- **Employment Privacy Shield (`workStatus`):** Candidates switching to `already_working` have automated ATS sourcing paused to protect confidentiality from current employers.
- **In-Browser PDF Parsing (`clientPdfExtractor.ts`):** Resumes can be extracted locally in browser memory via `pdfjs-dist` with file-type and payload size validation (`MAX_RESUME_TEXT_CHARS = 50,000`, `MAX_EMBEDDING_TEXT_CHARS = 10,000` enforced in `server/ml/modelRouter.ts`).
- **Strict Candidate Inquiry Gate:** Direct recruiter inquiry actions require meeting the high-match threshold (`>= 90%`) across both job feed cards and `CompanyDetailModal.tsx`, blocking low-score inquiries.
- **PII Redaction in Python Research Pipeline (`pipeline/pii_protector.py`):** Masks emails, phone numbers, CNICs, social URLs, and street addresses before downstream NLP matching or analytics.

---

## 4. Recruiter, Institutional & Admin Controls

- **Configurable Threshold Match Guard:** Recruiters filter sourcing pools against their `atsMinMatchThreshold` (default `80%`), preventing candidate queue dilution while calculating identical scores across Student and Recruiter portals.
- **Institutional Privacy Shield (`EmployerTalentBookModal.tsx`):** Curated campus showcases provide instant anonymization toggles replacing student names with anonymized cohort IDs (`STU-...`) and controlled access keys.
- **Local-Only ONNX Model Execution (`server/ml/modelRegistry.ts`):** Configures `@xenova/transformers` with `env.allowRemoteModels = false` and `env.allowLocalModels = true` so local ONNX inference makes zero outbound runtime calls and verifies file SHA-256 checksums against `release_manifest.json`.
- **Role-Based Admin Governance:** Sandbox (`demo`) vs Live MongoDB Atlas (`production`) switches, engine routing changes, user role edits, database vacuum, and purges record entries in `AuditLogModel`.
