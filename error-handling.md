# AuraATS — Error Handling, Fallback & Resiliency Strategy

AuraATS applies deterministic fallback paths, validation boundaries, and transparent telemetry so third-party API limits, absent ONNX binaries, or transient network outages never break user workflows.

---

## 1. Custom ONNX Model Fallback (`server/ml/`)

Both custom Hugging Face models load strictly offline from disk (`env.allowLocalModels = true`, `env.allowRemoteModels = false` in `server/ml/modelRegistry.ts`):
- **Pre-Flight Binary Check (`/api/ml/health`):** Inspects `models/resume-parser-v3/` and `models/semantic-minilm-v1/` for `.onnx` binaries (`onnxWeightsPresent`) and reads `release_manifest.json`. When binary files are missing, status is reported truthfully as `'fallback_only'` (never mislabeled as active neural inference).
- **Parser V3 Fallback (`/api/ml/parse-v3`):** Catches missing ONNX sessions, falls back to Native `parseSelfEngine`, and explicitly returns `isFallback: true`, `isNeural: false`, and `fallbackReason`.
- **Semantic V1 Fallback (`/api/ml/embed-v1`):** Falls back explicitly to `deterministic-harmonic-hash-384` with `isFallback: true` and `isNeural: false`.
- **Payload Guards (`server/ml/modelRouter.ts`):** Rejects missing text with HTTP `400` and oversized payloads (`> 50,000` chars parse / `> 10,000` chars embed) with HTTP `413`.

---

## 2. Multi-Engine Resume Parsing Cascade (`server/resumeEngine.ts`)

```text
Resume Parse Request (/api/parse-resume)
  ├── Requested: 'minilm-v3' -> AuraATS-Resume-Parser-MiniLM-V3 (Fallback -> Native Self)
  ├── Requested: 'gemini'    -> @google/genai gemini-4-hydrogen (15s timeout / Cooldown -> Fallback)
  ├── Requested: 'grok'      -> Groq llama-3.3-70b-versatile -> xAI grok-2-latest -> Native Self
  ├── Requested: 'openrouter'-> OpenRouter gateway -> Native Self
  └── Requested: 'hybrid'    -> Concurrent ensemble consensus + Self fallback
```

- **Malformed JSON Guard (`safeJsonParse`):** Strips accidental markdown wrappers and extracts valid JSON objects safely before invoking Native `parseSelfEngine`.

---

## 3. Database & MongoDB Resilience (`server/db.ts`, `server.ts`)

- **Clean Connection State:** `mongoose.set('bufferCommands', false)` ensures unreachable clusters fail fast instead of hanging requests, cleanly switching API responses into in-memory Sandbox fallback state (`systemMode: 'demo'`).
- **Conflict-Free Nested `$set` Updates:** `POST /api/auth/update-profile` and `POST /api/candidates/sync-parsed` avoid setting overlapping parent and dot-child keys in the same Mongoose `$set` operation (`name`/`fullName`, `studentProfile.*`).
- **Unique Candidate React Keys:** UI lists derive unique keys (`id` + `appliedJobId` or distinct index qualifiers) to avoid duplicate key React reconciliation warnings.

---

## 4. Client PDF, BYOAK & Matching Guardrails

- **Client PDF Extraction (`clientPdfExtractor.ts`):** Extracts text via `pdfjs-dist` v6.4 in browser memory with page fallback recovery and clear file validation errors.
- **BYOAK Zero-Key Local Fallback (`byoakClient.ts`):** When a candidate lacks an API key or hits provider rate limits (401/429), `PersonalizedRoadmapModal.tsx` falls back instantly to deterministic local roadmap synthesis.
- **Python Bridge Resiliency (`pipeline/cli_runner.py`):** Explicitly detects installed Python packages (`runtime_packages`) and ONNX weights (`onnx_weights_on_disk`), routing safely between HF Transformer pipelines and deterministic Python fallbacks (`runtime_modes`).
- **Root React `ErrorBoundary.tsx` & Toast Alerts:** Wraps the entire app to recover gracefully from unexpected UI exceptions without blank white screens.
