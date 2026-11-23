# AuraATS — System Mindmap & End-to-End Decision Flows

This document maps all user portals, AI pipelines, match gates, and fallback paths in AuraATS.

---

## 1. Platform Architectural Mindmap

```text
                                      ┌────────────────────────┐
                                      │    AuraATS Platform    │
                                      └───────────┬────────────┘
                                                  │
         ┌───────────────────┬────────────────────┼───────────────────┬────────────────────┐
         │                   │                    │                   │                    │
         ▼                   ▼                    ▼                   ▼                    ▼
┌─────────────────┐ ┌─────────────────┐ ┌─────────────────┐ ┌─────────────────┐ ┌─────────────────┐
│ Public Portal   │ │ Candidate Hub   │ │ Recruiter Hub   │ │ Institution Hub │ │ Admin & AI Lab  │
└────────┬────────┘ └────────┬────────┘ └────────┬────────┘ └────────┬────────┘ └────────┬────────┘
         ├─ Live ATS Parser  ├─ Full Profile+CV  ├─ Full-Page Job  ├─ Demand vs      ├─ Sandbox / Live
         ├─ PDF/TXT Drop     ├─ Hybrid 5-Area    │  Creator        │  Cohort Radar   │  Atlas Switcher
         ├─ Multi-Engine     │  Gap Analysis     ├─ Configurable   ├─ Full-Page      ├─ Engine Routing
         │  Toggle           ├─ Full-Page Career │  Threshold Guard│  Syllabus Gen   │  & Benchmarks
         ├─ Sample Presets   │  Roadmap & Mindmap├─ Candidate Pool ├─ Employer       ├─ Custom ONNX
         └─ Auth Portal      ├─ Work Status Priv.│  & Compare      │  Talent Book    │  Models Health
                             ├─ Inquiry Gate >=90├─ Inquiry Center │  (Privacy Mask) ├─ Live DB OLS Lab
                             └─ BYOAK Client AI  │  + Profile Open │                 ├─ Live Forecast
                                                 └─ Interview Sched│                 └─ Python AI Lab
```

---

## 2. Hybrid Candidate–Job Matching & Skill-Gap Flow (`matchingEngine.ts`)

Both Student and Recruiter portals run the exact same deterministic formula to guarantee zero score discrepancy across views:

```text
[ Full Student Profile + Parsed Resume ]          [ Full Recruiter Job Requisition ]
  (Skills, Work History, Projects, Certs,           (Required/Nice Skills, shortSummary,
   Education, Headline, Desired Role,                description, detailedDescription,
   Exp Years, Location, 384-d Vector)                minEducation, minExpYears, Level, City)
                     │                                                │
                     └───────────────────────┬────────────────────────┘
                                             ▼
                     [ Canonical Taxonomy + JD Competency Extraction ]
                                             │
        ┌──────────────┬───────────────┬─────┴─────────┬──────────────────┐
        ▼              ▼               ▼               ▼                  ▼
  Skills (35%)   Semantic (25%)   Exp & Level    Edu & Proof (15%)   Role/Loc &
  Tags (80%) +   384-d Cosine +   (20%): Yrs +   Degree/Field +     Health (5%)
  JD Text (20%)  TF/Bigram Sim    Seniority      Projects & Certs
        └──────────────┴───────────────┴─────┬─────────┴──────────────────┘
                                             ▼
                          [ Qualification Guardrails / Caps ]
                          - Missing required degree (>=Bachelor's) -> max 74%
                          - >= 2 yrs experience shortfall          -> max 76%
                          - >= 50% core required skills missing    -> max 75%
                                             │
                                             ▼
                [ Calibrated Overall Match Score (8-99%) + 5-Area Gap Report ]
                ├─ Skills Gap      (Missing tags + implicit JD competencies)
                ├─ Experience Gap  (Required yrs/level vs candidate yrs/roles)
                ├─ Education Gap   (Min degree + technical field check)
                ├─ Practical Proof (Projects + certifications + highlights)
                └─ Role & Location (Onsite/Hybrid city match + role title fit)
```

---

## 3. Candidate Application & Direct Inquiry Flow

```text
Candidate Views Job Card or Opens Full-Page Company Detail View
  │
  ├── Match Score < Recruiter Threshold (default 80%)
  │     ├─ Application Locked / Gap Advisory Shown
  │     ├─ Send Inquiry Strictly Disabled (both on Job Card & Company Detail)
  │     └─ Full-Page "Build Career Roadmap" Available (BYOAK or Local Edge Fallback)
  │
  ├── Match Score >= Threshold & < 90%
  │     ├─ 1-Click Job Application Unlocked
  │     └─ Direct Recruiter Inquiry Locked (Requires >= 90% Match)
  │
  └── Match Score >= 90%
        ├─ Direct 1-Click Application Unlocked
        └─ Send Direct Recruiter Inquiry Unlocked (via full-page SendInquiryModal)
              │
              ▼
    Recruiter Receives Inquiry in Inquiry Inbox
    └─ Can Open Full-Page Candidate Profile (`CandidateDetailModal`), Reply, or Invite to Interview
```

---

## 4. Custom ONNX & Multi-Engine Parse Decision Flow

```text
Parsing Request Arrives (/api/parse-resume or /api/ml/parse-v3)
  │
  ├── Active Engine = 'minilm-v3' or /api/ml/parse-v3?
  │     ├─ Local ONNX files exist on disk?
  │     │    ├─ YES -> @xenova/transformers Local Session (AuraATS-Resume-Parser-MiniLM-V3, 27 BIO labels)
  │     │    └─ NO  -> Honest Fallback (`isFallback: true`, routes to Native Self Engine)
  │
  ├── Active Engine = 'gemini' / 'grok' / 'openrouter' / 'hybrid'?
  │     ├─ Valid API key & valid JSON within timeout -> Return LLM / Consensus Output
  │     └─ Missing key / 429 / Timeout -> Graceful Automatic Fallback to Self Native Engine
  │
  └── Active Engine = 'self'?
        └─ Fast Local Regex & 200+ Taxonomy Engine ($0 API Cost)
```
