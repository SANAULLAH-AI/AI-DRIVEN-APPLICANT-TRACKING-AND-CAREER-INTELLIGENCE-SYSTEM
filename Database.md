# AuraATS — Database Schema, MongoDB Collections & API Reference

AuraATS uses **MongoDB Atlas** (`ats_parsing_db` by default via Mongoose in `server/db.ts`) for durable multi-tenant storage alongside an isolated demo sandbox mode and client-side `localStorage` session state.

---

## 1. MongoDB Mongoose Collections (`server/db.ts`)

### 1.1 `users` (`UserModel`)
Stores account credentials (salted `bcryptjs` password hashes) and nested persona profiles across all four roles.

```typescript
interface UserDocument {
  id: string;                 // Unique identifier (e.g., "usr_student_01")
  tenantId: string;           // Default "tenant_default"
  name: string;
  email: string;              // Unique, indexed
  password: string;           // Salted bcrypt hash (excluded from API responses)
  role: 'student' | 'recruiter' | 'admin' | 'institution';
  avatar?: string;
  studentProfile?: StudentProfile;
  recruiterProfile?: RecruiterProfile;
  institutionProfile?: InstitutionProfile;
}
```

### 1.2 `jobs` (`JobModel`)
Stores recruiter job requisitions with separate matching fields (`shortSummary`, `requiredSkills`, `niceToHaveSkills`, `minEducation`, `minExperienceYears`, `experienceLevel`, `designation`, `locationType`) and human-facing `detailedDescription`, plus 384-d embeddings for vector search.

```typescript
interface JobDocument {
  id: string;                 // Unique
  tenantId: string;
  recruiterId: string;
  recruiterEmail?: string;
  title: string;
  designation?: string;
  companyName: string;
  companyLogo?: string;
  department: string;
  location: string;
  locationType: 'Remote' | 'Hybrid' | 'Onsite';
  employmentType: 'Full-Time' | 'Part-Time' | 'Contract' | 'Internship';
  experienceLevel: 'Entry-level' | 'Mid-level' | 'Senior' | 'Lead';
  minEducation?: string;      // e.g., "Bachelor's"
  minExperienceYears: number;
  salaryRange: string;
  shortSummary?: string;      // Concise technical scope for embedding
  description: string;
  detailedDescription?: string;
  requiredSkills: string[];
  niceToHaveSkills: string[];
  mustHaveSkills?: string[];
  skillWeights?: Record<string, number>;
  postedDate: string;
  expiryDays?: number;
  expiresAt?: string;
  status: 'Active' | 'Draft' | 'Closed';
  applicantCount?: number;
  // Vector fields
  embedding?: number[];       // 384-d cosine vector
  vectorEmbedding?: number[]; // Frontend-synced alias
  skillsEmbedding?: number[]; // 384-d skills-only vector
  vectorModel?: string;       // e.g., "sanaullah7964/AuraATS-Semantic-MiniLM-V1" or "Xenova/..."
  embeddingModelVersion?: string;
  vectorDimensions?: number;  // 384
}
```

### 1.3 `candidates` (`CandidateModel`)
Stores candidate profiles synced from resumes/account updates as well as job-specific applicant entries (indexed non-uniquely on `id` + `appliedJobId`).

```typescript
interface CandidateDocument {
  id: string;                 // User/candidate ID (non-unique index)
  tenantId: string;
  appliedJobId?: string;
  fullName: string;
  name?: string;
  email: string;
  phone?: string;
  title?: string;
  headline?: string;
  location?: string;
  avatarUrl?: string;
  avatar?: string;
  resumeUrl?: string;
  portfolioUrl?: string;
  atsHealthScore: number;
  matchScore: number;
  totalExperienceYears: number;
  experienceYears: number;
  skills: string[];
  extractedSkillsCategorized?: {
    technical: string[];
    soft: string[];
    tools: string[];
    certifications: string[];
  };
  anonymizedText?: string;
  parsedResume?: ParsedResume;
  resume?: ParsedResume;
  studentProfile?: StudentProfile;
  status: string;             // Applied, Under Review, Shortlisted, Interview Scheduled, Offered, Pass
  appliedAt?: string;
  workStatus: 'open_to_work' | 'already_working';
  currentCompany?: string;
  embedding?: number[];       // 384-d cosine vector
  vectorEmbedding?: number[];
  skillsEmbedding?: number[];
  vectorModel?: string;
  embeddingModelVersion?: string;
  vectorDimensions?: number;  // 384
}
```

### 1.4 `applications` (`ApplicationModel`)
Tracks submitted applications, match score at application, pipeline stage, feedback, and video interview coordination.

```typescript
interface ApplicationDocument {
  id: string;
  tenantId: string;
  jobId: string;
  candidateId: string;
  candidateName?: string;
  candidateEmail?: string;
  jobTitle?: string;
  companyName?: string;
  appliedAt: string;
  matchScoreAtApplication: number;
  matchScore?: number;
  keywordScore?: number;
  semanticScore?: number;
  status: 'New' | 'Applied' | 'Under Review' | 'Screening' | 'Shortlisted' | 'Interview Scheduled' | 'Interviewing' | 'Offered' | 'Pass' | 'Rejected';
  resumeUrl?: string;
  coverNote?: string;
  recruiterFeedback?: string;
  interviewDate?: string;
  interviewNote?: string;
  meetingLink?: string;
  candidateResponseStatus?: 'Accepted' | 'Declined' | 'Reschedule Requested' | 'Pending';
  candidateResponseNote?: string;
  candidateRescheduleTime?: string;
}
```

### 1.5 `notifications` (`NotificationModel`)
Stores two-way notifications, interview invitations, job inquiries (`type: 'INQUIRY'`), and threaded replies.

### 1.6 `saasconfigs` (`SaaSConfigModel`)
Persists global system mode (`demo` | `production`), active parsing engine (`auto` | `self` | `minilm-v3` | `gemini` | `grok` | `openrouter` | `hybrid`), `minMatchThreshold`, and per-engine invocation statistics (`engineStats`).

### 1.7 `auditlogs` (`AuditLogModel`)
Records admin actions, mode switches, database maintenance operations, and security events (`action`, `category`, `userEmail`, `details`, `status`, `timestamp`).

### 1.8 `candidatenotes` (`CandidateNoteModel`)
Stores private recruiter evaluation ratings and interview notes keyed by `candidateId` and `jobId`.

### 1.9 `developerprofiles` (`DeveloperProfileModel`)
Stores editable core engineering team profiles displayed in the landing team showcase and Admin Portal.

---

## 2. MongoDB Atlas Vector Search Index (`candidate_vector_index`)

Defined in `server/db.ts` (`ATLAS_CANDIDATE_VECTOR_INDEX_SPEC`) and `/pipeline/atlas_vector_store.py`:

```json
{
  "name": "candidate_vector_index",
  "type": "vectorSearch",
  "definition": {
    "fields": [
      { "type": "vector", "path": "embedding", "numDimensions": 384, "similarity": "cosine" },
      { "type": "vector", "path": "skillsEmbedding", "numDimensions": 384, "similarity": "cosine" },
      { "type": "filter", "path": "status" },
      { "type": "filter", "path": "totalExperienceYears" },
      { "type": "filter", "path": "title" }
    ]
  }
}
```

---

## 3. Core REST API Endpoints (`server.ts` & `server/ml/modelRouter.ts`)

| Route | Method | Purpose |
| :--- | :--- | :--- |
| `/api/health`, `/api/db/status` | `GET` | Service & MongoDB Atlas connectivity checks |
| `/api/auth/register`, `/api/auth/login`, `/api/auth/update-profile`, `/api/auth/user/:id` | `POST`/`GET` | Authentication and dot-notation-safe profile updates |
| `/api/jobs`, `/api/jobs/:id` | `GET`/`POST`/`PUT`/`DELETE` | Job requisition CRUD |
| `/api/candidates`, `/api/candidates/sync-parsed` | `GET`/`POST` | Candidate profile retrieval & parsed resume synchronization |
| `/api/applications`, `/api/applications/:id` | `GET`/`POST`/`PUT`/`DELETE` | Application submission & pipeline stage management |
| `/api/notifications`, `/api/notifications/:id/read`, `/api/notifications/:id`, `/api/notifications/:id/reply` | `GET`/`POST`/`PATCH`/`DELETE` | Inquiries, invites, read/interview updates & replies |
| `/api/institution/overview` | `GET` | Institutional cohort and demand metrics |
| `/api/recruiter/candidate-notes`, `/api/recruiter/candidate-notes/:candidateId` | `GET`/`POST` | Recruiter interview evaluation notes |
| `/api/admin/config`, `/api/admin/system-mode`, `/api/admin/users`, `/api/admin/db-stats`, `/api/admin/db-vacuum`, `/api/admin/audit-logs`, `/api/admin/purge-demo-data`, `/api/admin/test-all-engines`, `/api/admin/developer-profile` | `GET`/`POST`/`PATCH`/`DELETE` | Platform governance, DB maintenance, user administration, engine routing & benchmarks |
| `/api/parse-resume`, `/api/extract-pdf`, `/api/live-test`, `/api/match-job`, `/api/enhance-jd`, `/api/enhance-resume` | `POST` | Multi-engine parsing, PDF text extraction, match scoring & JD/resume enhancements |
| `/api/upload/cloudinary` | `POST` | Cloudinary resume and avatar upload |
| `/api/ml/health`, `/api/ml/parse-v3`, `/api/ml/embed-v1`, `/api/ml/shadow-evaluate`, `/api/ml/config/precision` | `GET`/`POST` | Custom AuraATS Hugging Face ONNX runtime endpoints |
| `/api/python/status`, `/api/python/pipeline/run`, `/api/python/ablation/run`, `/api/python/models/info`, `/api/python/code/files`, `/api/python/code/file/:filename` | `GET`/`POST` | Python research pipeline CLI bridge |
| `/api/vector-search/index-spec`, `/api/vector-search/match-candidates` | `GET`/`POST` | Atlas Vector Search index JSON & similarity runner |
