import fs from 'fs';
import path from 'path';
import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config();

// Disable mongoose query buffering so disconnected queries fail fast instead of hanging
mongoose.set('bufferCommands', false);
mongoose.set('strictQuery', false);

function readEnvExampleValue(key: string): string {
  try {
    const examplePath = path.resolve(process.cwd(), '.env.example');
    if (!fs.existsSync(examplePath)) return '';
    const parsed = dotenv.parse(fs.readFileSync(examplePath, 'utf8'));
    const raw = (parsed[key] || '').trim();
    if (!raw || raw.startsWith('your_') || raw.endsWith('_here')) return '';
    return raw;
  } catch {
    return '';
  }
}

const DEFAULT_DB_NAME =
  process.env.MONGODB_DB_NAME?.trim() ||
  readEnvExampleValue('MONGODB_DB_NAME') ||
  'ats_parsing_db';

export function getMongoUri(): string {
  const envUri = process.env.MONGODB_URI?.trim();
  if (envUri && (envUri.startsWith('mongodb://') || envUri.startsWith('mongodb+srv://'))) {
    return envUri;
  }
  const exampleUri = readEnvExampleValue('MONGODB_URI');
  if (exampleUri && (exampleUri.startsWith('mongodb://') || exampleUri.startsWith('mongodb+srv://'))) {
    return exampleUri;
  }
  return '';
}

export function resolveMongoDbName(uri: string): string {
  try {
    // Check if the connection string already specifies a database path (e.g. mongodb+srv://.../mydb?...)
    const withoutQuery = uri.split('?')[0];
    const schemeEnd = withoutQuery.indexOf('://');
    if (schemeEnd !== -1) {
      const afterHost = withoutQuery.slice(schemeEnd + 3);
      const slashIdx = afterHost.indexOf('/');
      if (slashIdx !== -1) {
        const dbPart = afterHost.slice(slashIdx + 1).trim();
        if (dbPart) return dbPart;
      }
    }
  } catch {
    // ignore parse error and fall back to default DB name
  }
  return DEFAULT_DB_NAME;
}

let isConnected = false;
let connectPromise: Promise<boolean> | null = null;
let listenersAttached = false;

function attachConnectionListeners() {
  if (listenersAttached) return;
  listenersAttached = true;

  mongoose.connection.on('connected', () => {
    isConnected = true;
    console.log(`✅ [MongoDB] Connected to Atlas database "${mongoose.connection.name || DEFAULT_DB_NAME}"`);
  });

  mongoose.connection.on('reconnected', () => {
    isConnected = true;
    console.log('✅ [MongoDB] Reconnected to MongoDB Atlas Cluster');
  });

  mongoose.connection.on('disconnected', () => {
    isConnected = false;
    console.warn('⚠️ [MongoDB] Disconnected from MongoDB Atlas Cluster');
  });

  mongoose.connection.on('error', (err) => {
    isConnected = false;
    console.warn('⚠️ [MongoDB] Connection error:', err?.message || err);
  });
}

export function isMongoConnected(): boolean {
  return mongoose.connection.readyState === 1;
}

export async function connectToMongoDB(): Promise<boolean> {
  if (mongoose.connection.readyState === 1) {
    isConnected = true;
    return true;
  }

  if (connectPromise) {
    return connectPromise;
  }

  const uri = getMongoUri();
  if (!uri) {
    console.log('ℹ️ [MongoDB] MONGODB_URI environment variable not set. Running in resilient in-memory mode.');
    return false;
  }

  attachConnectionListeners();
  const dbName = resolveMongoDbName(uri);

  connectPromise = (async () => {
    try {
      mongoose.set('strictQuery', false);
      await mongoose.connect(uri, {
        dbName,
        serverSelectionTimeoutMS: 8000,
        connectTimeoutMS: 8000,
        socketTimeoutMS: 20000,
        maxPoolSize: 10,
      });
      isConnected = mongoose.connection.readyState === 1;
      return isConnected;
    } catch (error: any) {
      isConnected = false;
      console.warn('⚠️ [MongoDB Atlas] Connection notice:', error?.message || error);
      console.warn('ℹ️ [MongoDB] Operating in resilient database mode with local fallback sync.');
      return false;
    } finally {
      connectPromise = null;
    }
  })();

  return connectPromise;
}

export async function ensureMongoConnected(): Promise<boolean> {
  if (isMongoConnected()) return true;
  return connectToMongoDB();
}

// 1. Developer Profile Schema (Core Engineering Team)
const DeveloperProfileSchema = new mongoose.Schema({
  name: { type: String, default: 'Sanaullah & Khawaja Touseeq' },
  title: { type: String, default: 'Core AI Systems Development & Web Engineering Team' },
  bio: { type: String, default: 'Specialized in modern AI application architecture, deterministic NLP taxonomies, Google Gemini LLM integrations, and scalable full-stack React systems.' },
  avatar: { type: String, default: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=400&auto=format&fit=crop&q=80' },
  githubUrl: { type: String, default: 'https://github.com/sanaullah-ai' },
  huggingfaceUrl: { type: String, default: 'https://huggingface.co/sanaullah7964' },
  email: { type: String, default: 'sanaullah786shah92@gmail.com' },
  location: { type: String, default: 'Global / Remote' },
  skills: [{ type: String }],
  teamMembers: [{ type: mongoose.Schema.Types.Mixed }],
}, { timestamps: true });

// 2. Job Schema (Multi-tenant, strict vector model validation, Atlas Vector Search ready)
const JobSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  tenantId: { type: String, default: 'tenant_default', index: true },
  recruiterId: { type: String, index: true },
  recruiterEmail: { type: String, index: true },
  title: { type: String, required: true },
  designation: { type: String },
  companyName: { type: String, default: 'Company' },
  companyLogo: { type: String, default: '' },
  department: { type: String, default: 'Engineering' },
  location: { type: String, default: 'Remote' },
  locationType: { type: String, default: 'Hybrid' },
  type: { type: String, default: 'Full-Time' },
  employmentType: { type: String, default: 'Full-Time' },
  experienceLevel: { type: String, default: 'Mid-level' },
  minEducation: { type: String, default: "Bachelor's" },
  minExperienceYears: { type: Number, default: 2 },
  salaryRange: { type: String, default: 'Competitive' },
  shortSummary: { type: String },
  description: { type: String, default: '' },
  detailedDescription: { type: String },
  requiredSkills: [{ type: String }],
  niceToHaveSkills: [{ type: String }],
  mustHaveSkills: [{ type: String }],
  skillWeights: { type: mongoose.Schema.Types.Mixed },
  postedDate: { type: String, default: () => new Date().toISOString() },
  expiryDays: { type: Number, default: 30 },
  expiresAt: { type: String },
  status: { type: String, enum: ['Active', 'Draft', 'Closed'], default: 'Active' },
  applicantCount: { type: Number, default: 0 },
  // Atlas Vector Search Representations with Model Versioning
  embedding: { type: [Number], default: undefined }, // 384-dim semantic vector
  vectorEmbedding: { type: [Number], default: undefined }, // Alias synced for frontend
  skillsEmbedding: { type: [Number], default: undefined }, // 384-dim isolated skills vector
  vectorModel: { type: String, default: 'sentence-transformers/all-MiniLM-L6-v2' },
  embeddingModelVersion: { type: String, default: 'v1.0-minilm-l6-quantized' },
  vectorDimensions: { type: Number, default: 384 },
}, { timestamps: true });

JobSchema.index({ tenantId: 1, recruiterId: 1 });
JobSchema.index({ tenantId: 1, status: 1 });

// 3. Candidate Schema (Multi-tenant, isolated applicant tracking, vector enabled)
// Note: `id` is indexed non-uniquely because a single student may have multiple job-application candidate entries with distinct `appliedJobId`s.
const CandidateSchema = new mongoose.Schema({
  id: { type: String, required: true, index: true },
  tenantId: { type: String, default: 'tenant_default', index: true },
  appliedJobId: { type: String, index: true },
  fullName: { type: String, default: 'Candidate' },
  name: { type: String },
  email: { type: String, default: '' },
  phone: { type: String },
  title: { type: String },
  headline: { type: String },
  location: { type: String },
  avatarUrl: { type: String },
  avatar: { type: String },
  resumeUrl: { type: String },
  portfolioUrl: { type: String },
  atsHealthScore: { type: Number, default: 0 },
  matchScore: { type: Number, default: 0 },
  totalExperienceYears: { type: Number, default: 0 },
  experienceYears: { type: Number, default: 0 },
  skills: [{ type: String }],
  extractedSkillsCategorized: { type: mongoose.Schema.Types.Mixed },
  anonymizedText: { type: String },
  parsedResume: { type: mongoose.Schema.Types.Mixed },
  resume: { type: mongoose.Schema.Types.Mixed },
  studentProfile: { type: mongoose.Schema.Types.Mixed },
  status: { type: String, default: 'Applied' },
  appliedAt: { type: String },
  coverNote: { type: String },
  recruiterFeedback: { type: String },
  interviewDate: { type: String },
  interviewNote: { type: String },
  meetingLink: { type: String },
  candidateResponseStatus: { type: String },
  candidateResponseNote: { type: String },
  workStatus: { type: String, enum: ['open_to_work', 'already_working'], default: 'open_to_work' },
  currentCompany: { type: String, default: '' },
  uploadedAt: { type: String, default: () => new Date().toISOString() },
  // Atlas Vector Search Representations
  embedding: { type: [Number], default: undefined }, // 384-dim semantic vector
  vectorEmbedding: { type: [Number], default: undefined },
  skillsEmbedding: { type: [Number], default: undefined }, // 384-dim isolated skills vector
  vectorModel: { type: String, default: 'sentence-transformers/all-MiniLM-L6-v2' },
  embeddingModelVersion: { type: String, default: 'v1.0-minilm-l6-quantized' },
  vectorDimensions: { type: Number, default: 384 },
}, { timestamps: true });

CandidateSchema.index({ tenantId: 1, appliedJobId: 1 });
CandidateSchema.index({ tenantId: 1, email: 1 });
CandidateSchema.index({ id: 1, appliedJobId: 1 });

// 4. Job Application Schema (Aligned with frontend JobApplication type)
const ApplicationSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  tenantId: { type: String, default: 'tenant_default', index: true },
  jobId: { type: String, required: true, index: true },
  candidateId: { type: String, required: true, index: true },
  candidateName: { type: String, default: '' },
  candidateEmail: { type: String, default: '' },
  jobTitle: { type: String, default: '' },
  companyName: { type: String, default: '' },
  appliedAt: { type: String, default: () => new Date().toISOString() },
  appliedDate: { type: String },
  matchScoreAtApplication: { type: Number, default: 0 },
  matchScore: { type: Number, default: 0 },
  keywordScore: { type: Number, default: 0 },
  semanticScore: { type: Number, default: 0 },
  status: {
    type: String,
    enum: [
      'New',
      'Applied',
      'Under Review',
      'Screening',
      'Shortlisted',
      'Interview Scheduled',
      'Interviewing',
      'Offered',
      'Pass',
      'Rejected',
    ],
    default: 'Applied',
  },
  resumeUrl: { type: String },
  coverNote: { type: String },
  recruiterFeedback: { type: String },
  interviewDate: { type: String },
  interviewNote: { type: String },
  meetingLink: { type: String },
  candidateResponseStatus: { type: String },
  candidateResponseNote: { type: String },
  candidateRescheduleTime: { type: String },
}, { timestamps: true });

ApplicationSchema.index({ tenantId: 1, candidateId: 1 });
ApplicationSchema.index({ tenantId: 1, jobId: 1 });

// 5. System Configuration Schema (Persisted Admin & Engine Settings)
const SaaSConfigSchema = new mongoose.Schema({
  configKey: { type: String, default: 'global', unique: true },
  systemMode: { type: String, enum: ['demo', 'production'], default: 'demo' },
  activeEngine: { type: String, default: 'auto' },
  selfEngineVersion: { type: String, default: 'v3.2.0-native-nlp' },
  autoFallbackEnabled: { type: Boolean, default: true },
  minMatchThreshold: { type: Number, default: 80 },
  totalParsedResumes: { type: Number, default: 142 },
  hiddenAdminTabs: { type: [String], default: ['engines'] },
  engineStats: {
    selfCount: { type: Number, default: 88 },
    geminiCount: { type: Number, default: 34 },
    grokCount: { type: Number, default: 12 },
    openRouterCount: { type: Number, default: 0 },
    hybridCount: { type: Number, default: 8 },
    minilmV3Count: { type: Number, default: 0 },
    avgLatencyMs: { type: Number, default: 145 },
  }
}, { timestamps: true });

// 6. User Account Schema for Students, Recruiters, Institutions & Admins
const UserSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  tenantId: { type: String, default: 'tenant_default', index: true },
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, index: true },
  password: { type: String, required: true }, // Bcrypt salted hash
  role: { type: String, enum: ['student', 'recruiter', 'admin', 'institution'], default: 'student' },
  status: { type: String, enum: ['active', 'suspended'], default: 'active' },
  avatar: { type: String },
  studentProfile: { type: mongoose.Schema.Types.Mixed },
  recruiterProfile: { type: mongoose.Schema.Types.Mixed },
  institutionProfile: { type: mongoose.Schema.Types.Mixed },
  // Unified MongoDB Atlas Vector Search fields (populated for student profiles/resumes)
  embedding: { type: [Number], default: undefined },
  vectorEmbedding: { type: [Number], default: undefined },
  skillsEmbedding: { type: [Number], default: undefined },
  vectorModel: { type: String },
  embeddingModelVersion: { type: String },
  vectorDimensions: { type: Number },
}, { timestamps: true });

UserSchema.index({ tenantId: 1, email: 1 });

// 7. Audit Log Schema
const AuditLogSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  tenantId: { type: String, default: 'tenant_default' },
  timestamp: { type: String, default: () => new Date().toISOString() },
  action: { type: String, required: true },
  category: { type: String, default: 'System' },
  userEmail: { type: String },
  details: { type: String },
  status: { type: String, enum: ['Success', 'Warning', 'Error'], default: 'Success' },
}, { timestamps: true });

// 8. Candidate Interview Note Schema
const CandidateNoteSchema = new mongoose.Schema({
  candidateId: { type: String, required: true, index: true },
  jobId: { type: String, default: 'general' },
  rating: { type: Number, default: 5 },
  notes: { type: String, default: '' },
  updatedBy: { type: String },
  updatedAt: { type: String, default: () => new Date().toISOString() }
}, { timestamps: true });

// 9. Notification & Inquiry Thread Schema
const NotificationSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  recipientRole: { type: String, enum: ['student', 'recruiter', 'admin', 'institution'], required: true, index: true },
  recipientEmail: { type: String, index: true },
  recipientId: { type: String, index: true },
  senderRole: { type: String, enum: ['student', 'recruiter', 'admin', 'institution'], required: true },
  senderName: { type: String, required: true },
  senderEmail: { type: String },
  senderId: { type: String },
  senderAvatar: { type: String },
  subject: { type: String, required: true },
  content: { type: String, default: '' },
  type: { type: String, enum: ['INVITATION', 'STATUS_UPDATE', 'INQUIRY', 'SYSTEM'], default: 'INQUIRY' },
  jobId: { type: String },
  jobTitle: { type: String },
  candidateId: { type: String, index: true },
  candidateName: { type: String },
  interviewDate: { type: String },
  meetingLink: { type: String },
  candidateResponseStatus: { type: String },
  candidateResponseNote: { type: String },
  threadId: { type: String },
  timestamp: { type: String, default: () => new Date().toISOString() },
  read: { type: Boolean, default: false },
  replies: [{ type: mongoose.Schema.Types.Mixed }],
}, { timestamps: true });

export const DeveloperProfileModel = mongoose.models.DeveloperProfile || mongoose.model('DeveloperProfile', DeveloperProfileSchema);
export const JobModel = mongoose.models.Job || mongoose.model('Job', JobSchema);
export const CandidateModel = mongoose.models.Candidate || mongoose.model('Candidate', CandidateSchema);
export const ApplicationModel = mongoose.models.Application || mongoose.model('Application', ApplicationSchema);
export const SaaSConfigModel = mongoose.models.SaaSConfig || mongoose.model('SaaSConfig', SaaSConfigSchema);
export const UserModel = mongoose.models.User || mongoose.model('User', UserSchema);
export const AuditLogModel = mongoose.models.AuditLog || mongoose.model('AuditLog', AuditLogSchema);
export const CandidateNoteModel = mongoose.models.CandidateNote || mongoose.model('CandidateNote', CandidateNoteSchema);
export const NotificationModel = mongoose.models.Notification || mongoose.model('Notification', NotificationSchema);

// MongoDB Atlas Vector Search JSON Index Definition (Candidates & Resumes)
export const ATLAS_CANDIDATE_VECTOR_INDEX_SPEC = {
  name: "candidate_vector_index",
  type: "vectorSearch",
  definition: {
    fields: [
      {
        type: "vector",
        path: "embedding",
        numDimensions: 384,
        similarity: "cosine"
      },
      {
        type: "vector",
        path: "skillsEmbedding",
        numDimensions: 384,
        similarity: "cosine"
      },
      {
        type: "filter",
        path: "status"
      },
      {
        type: "filter",
        path: "totalExperienceYears"
      },
      {
        type: "filter",
        path: "workStatus"
      },
      {
        type: "filter",
        path: "title"
      }
    ]
  }
};

// MongoDB Atlas Vector Search JSON Index Definition (Jobs)
export const ATLAS_JOB_VECTOR_INDEX_SPEC = {
  name: "job_vector_index",
  type: "vectorSearch",
  definition: {
    fields: [
      {
        type: "vector",
        path: "embedding",
        numDimensions: 384,
        similarity: "cosine"
      },
      {
        type: "vector",
        path: "skillsEmbedding",
        numDimensions: 384,
        similarity: "cosine"
      },
      {
        type: "filter",
        path: "status"
      },
      {
        type: "filter",
        path: "experienceLevel"
      },
      {
        type: "filter",
        path: "minExperienceYears"
      },
      {
        type: "filter",
        path: "locationType"
      }
    ]
  }
};
