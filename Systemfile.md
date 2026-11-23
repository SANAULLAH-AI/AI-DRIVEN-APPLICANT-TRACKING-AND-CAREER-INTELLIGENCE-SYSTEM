# AuraATS Enterprise & Research Master Blueprint
**Document:** System Master File & Verified Architecture Guide  
**Project:** AuraATS — Multi-Engine Resume Parsing, Custom Hugging Face ONNX Models, Hybrid Skill-Gap & Institutional Placement Platform  
**Architects:** Sanaullah (Lead AI / ML Engineer & Model Architect) & Khawaja Touseeq (Lead Full-Stack Web Architect)  

---

## Fihrist (Table of Contents)
1. **Platform Ki Novelty & Real Engineering Pillars**
2. **Verified Custom Hugging Face Models (Real Benchmarks & Caveats)**
3. **Hybrid 5-Area Skill Gap & Consistent Match Engine**
4. **Research Contribution & Honest Experimental Grounding**
5. **Startup Business Model & Pitch Summary**
6. **Practical Viva & Deployment Guidance**

---

# 1. Platform Ki Novelty & Real Engineering Pillars

Commercial ATS platforms mein aksar sirf keyword filter ya blind black-box LLM rejection hota hai. AuraATS isay 4 verifiable layers se solve karta hai:

### A. Parse-Once, Represent-Once, Match-Many (384-d Persistent Embeddings)
* Candidate aur Job dono side pe **384-dimensional dense vectors** MongoDB Atlas / local cache mein store hote hain (`vectorEmbedding` / `embedding`).
* Jab candidate profile ya resume save hota hai ya recruiter job post karta hai, 384-d semantic vectors sync hote hain taake har match scan par dubara mehengi remote LLM calls na lagain.

### B. Truthful Custom Hugging Face ONNX Integration (`@xenova/transformers`)
* AuraATS mein Sanaullah ke **2 custom fine-tuned ONNX models** integrated hain (`server/ml/`):
  1. `sanaullah7964/AuraATS-Resume-Parser-MiniLM-V3` (Token Classification NER)
  2. `sanaullah7964/AuraATS-Semantic-MiniLM-V1` (Bi-Encoder Triplet Similarity)
* Agar local machine par `npm run download:models` se `.onnx` weights download hon to system offline local ONNX inference chalata hai; aur agar weights disk par maujood na hon to system bina crash hue honestly `status: "fallback_only"` (`isFallback: true`) report karke Native Self Engine / deterministic vectors par run karta hai.

### C. Full-Profile + Resume Hybrid 5-Area Matching (`matchingEngine.ts`)
* Sirf skill tags nahi dekhe jaate — system candidate ke **Skills, Work History, Projects, Certifications, Education, Headline/Desired Role, Experience Years, Location, aur Semantic Vector** ko recruiter ke **Full Job** (`requiredSkills`, `niceToHaveSkills`, `shortSummary`, `description`, `detailedDescription`, `minEducation`, `minExperienceYears`, `experienceLevel`, `locationType`) ke saath compare karta hai.
* Student aur Recruiter dono portals bilkul identical deterministic score compute karte hain (`Skills 35%`, `Semantic 25%`, `Experience & Level 20%`, `Education & Practical Proof 15%`, `Role/Location & Health 5%`) aur clear **5-area gap breakdown** dikhate hain.

### D. Configurable Match Threshold + Strict Inquiry Gating
* Recruiter apne dashboard par configurable match threshold (`atsMinMatchThreshold`, default `80%`) set kar sakta hai, aur real threshold-qualified counts dekhta hai.
* Candidate side par low-score students (`< 90%`) direct inquiry send nahi kar sakte — ye gate Job Card aur full-page Company Details dono par consistently enforced hai, jabke unqualified jobs par **Personalized Career Roadmap** unlock karne ka rasta milta hai.
* High-match inquiries recruiter ke Inquiry Center mein aati hain jahan recruiter wahin se student ki full profile aur resume open kar sakta hai.

---

# 2. Verified Custom Hugging Face Models (Exact Benchmarks & Limitations)

Viva aur technical reviews ke liye har metric verified Hugging Face README cards se match rakha gaya hai:

### Model 1: `sanaullah7964/AuraATS-Resume-Parser-MiniLM-V3` (`V3-A`)
* **Architecture:** `BertForTokenClassification` (12 layers, 384 hidden, 12 attention heads, **33,222,555 parameters**)
* **Task:** 27 BIO labels across 13 resume entity types (`NAME`, `EMAIL`, `PHONE`, `LOCATION`, `COMPANY`, `TITLE`, `DATE`, `DEGREE`, `INSTITUTION`, `FIELD`, `SKILL`, `CERT`, `LANGUAGE`)
* **Dataset:** Initialized from `MiniLM-V2`, fine-tuned on `oksomu/resume-ner` (Dev-val: **652 resumes, 740 windows, 14,596 gold spans**)
* **Verified Kaggle Dev-Val Metrics:**
  * **FP32 ONNX (`126.97 MiB`):** **97.08%** Strict F1 (`96.87%` P, `97.29%` R), CPU mean `46.84 ms` per window
  * **Dynamic INT8 ONNX (`32.28 MiB`, `-74.58%` size):** **96.86%** Strict F1 (`96.82%` P, `96.90%` R), CPU mean `39.97 ms` per window
  * **Exp B (Partial Fine-Tune, upper 4 layers):** `96.66%` Strict F1 at Epoch 2
* **Honest Limitations:** Validation split model selection ke liye use hua tha; `LANGUAGE` class mein sirf 1 gold example tha (`0%` F1); independent real-world eval aur full browser JSON parity **Pending** hain.

### Model 2: `sanaullah7964/AuraATS-Semantic-MiniLM-V1`
* **Architecture:** MiniLM-L6 (`sentence-transformers/all-MiniLM-L6-v2` base, 6 layers, 384-d mean pooling + L2 norm, opset 17)
* **Training Objective:** Cosine-distance Triplet Margin Loss (`margin = 0.15`), 3 epochs on `cnamuangtoun/resume-job-description-fit` (`5,330` train / `898` val pairs; T4 `68.92s`, **88.82%** val triplet accuracy)
* **Verified Dev-Val Metrics (`898` pairs, `97` resumes):**
  * `Recall@1`: **0.3198** (vs `0.2411` pretrained)
  * `Recall@5`: **0.8266** (vs `0.7104` pretrained)
  * `MRR`: **0.7896** (vs `0.5956` pretrained)
  * `nDCG@5`: **0.8174** (vs `0.6609` pretrained)
  * `Good Fit ROC-AUC`: **0.7966** (vs `0.6162` pretrained)
  * **Mean Cosine Separation:** Good Fit `0.4062` | Potential Fit `0.2859` | No Fit `0.1663`
* **ONNX Quantization & Latency:**
  * **FP32 (`86.19 MiB`):** `14.35 ms` median CPU (Batch 1, 64 tok) / `65.51 ms` (256 tok)
  * **Per-Channel INT8 MatMul (`56.01 MiB`, `-35.02%`):** `12.25 ms` (64 tok), **90.72%** Top-1 agreement vs FP32
* **Honest Limitations:** External dataset `rahulrajpu676/job-resume-matching` (`122,560` pairs) par domain shift ki wajah se Spearman correlation (`0.1393` vs `0.1982` pretrained) kam hui; Node.js WASM verification pass ho chuki hai jabke Chrome/Firefox browser eval **Pending** hai.

---

# 3. Real-Data Admin ML Labs & Python Research Pipeline

* **Live DB OLS Linear Regression (`LinearRegressionLab.tsx`):** Experience vs Salary, ATS Health vs Match Score, Skill Count vs Match Score, aur Match vs Funnel conversion par real MongoDB/sandbox pairs se slope, intercept, $R^2$, $r$, MSE, RMSE, aur 95% confidence ribbon compute karta hai.
* **Market Prediction Engine (`MarketPredictionEngine.tsx`):** Real active jobs aur candidate pool demand/supply observe kar ke 3m/6m/12m forecast multipliers run karta hai.
* **Python AI Research Lab (`PythonPipelineLab.tsx` + `/api/python/*`):** Live Python runtime (`pipeline/cli_runner.py`), real package/ONNX weight status, verified HF benchmark tables, aur Atlas `$vectorSearch` schema showcase karta hai.

---

# 4. Business Model & Valuation Summary

* **Technology Stack Valuation Assets:** React 19 + Vite 6 + Tailwind v4 SPA, Express TypeScript API, MongoDB Atlas Vector schema, Cloudinary storage, 5-engine LLM/local parser routing, custom fine-tuned Hugging Face MiniLM models, BYOAK zero-server-cost roadmap generator, aur Institutional EdTech hub.
* **Freemium SaaS Flywheel:** Free core ATS health & job discovery for students; Recruiter SaaS subscriptions (`Starter` / `Pro` / `Enterprise`); Campus Placement licenses for universities.

---

# 5. Viva & Technical Presentation Guidance

Examiner ke samne hamesha **honest metrics** aur **real engineering trade-offs** present karein:
1. Show `AuraATS-Resume-Parser-MiniLM-V3` (`97.08%` FP32 / `96.86%` INT8 Strict F1 on 652 dev-val resumes) aur explain karein ke INT8 se size `-74.58%` (`126.97 MiB -> 32.28 MiB`) kam hua with only `-0.22%` F1 drop.
2. Show `AuraATS-Semantic-MiniLM-V1` (`MRR 0.7896`, `ROC-AUC 0.7966`, Good Fit `0.4062` vs No Fit `0.1663`) aur honestly discuss external `rahulrajpu676` domain shift caveat — examiners respect scientific honesty far more than inflated claims!
3. Demo the **Hybrid 5-Area Gap Analyzer**, consistent match scores across Candidate & Recruiter views, Inquiry Gating (`>= 90%`), and Admin `Custom ONNX Models` / `Python AI Lab`.
