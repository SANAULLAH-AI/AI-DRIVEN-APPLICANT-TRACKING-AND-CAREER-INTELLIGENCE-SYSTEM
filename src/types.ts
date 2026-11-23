export type UserRole = 'student' | 'recruiter' | 'admin' | 'institution';

export type ParserEngineType = 'self' | 'gemini' | 'grok' | 'hybrid' | 'minilm-v3';

export interface ParserEngineConfig {
  systemMode?: 'demo' | 'production';
  activeEngine: ParserEngineType;
  selfEngineVersion: string;
  autoFallbackEnabled: boolean;
  minMatchThreshold: number;
  totalParsedResumes: number;
  hiddenAdminTabs?: string[];
  engineStats: {
    selfCount: number;
    geminiCount: number;
    grokCount: number;
    hybridCount: number;
    minilmV3Count?: number;
    avgLatencyMs: number;
  };
}

export interface EngineBenchmarkResult {
  engine: ParserEngineType;
  engineName: string;
  latencyMs: number;
  atsHealthScore: number;
  skillsCount: number;
  extractedSkills: string[];
  parsed: ParsedResume;
}

export interface Education {
  id?: string;
  institution: string;
  degree: string;
  fieldOfStudy: string;
  startYear: string;
  endYear: string;
  grade?: string;
  activities?: string;
}

export interface WorkExperience {
  id?: string;
  company: string;
  role: string;
  startDate?: string;
  endDate?: string;
  current?: boolean;
  highlights?: string[];
  location?: string;
  duration?: string;
  description?: string;
}

export interface Project {
  id?: string;
  title: string;
  description: string;
  technologies: string[];
  link?: string;
  githubUrl?: string;
}

export interface Certification {
  id?: string;
  name: string;
  issuer: string;
  issueDate?: string;
  credentialUrl?: string;
  credentialId?: string;
}

export interface ParsedResume {
  id: string;
  fileName: string;
  uploadedAt: string;
  rawText: string;
  fullName: string;
  email: string;
  phone: string;
  summary: string;
  extractedSkills: {
    technical: string[];
    soft: string[];
    tools: string[];
    certifications: string[];
  };
  workExperience: WorkExperience[];
  education: Education[];
  projects?: Project[];
  certifications?: Certification[];
  atsHealthScore: number; // 0-100
  formattingIssues: string[];
  strengths: string[];
  improvements: string[];
  keywordVector?: string[];
  vectorEmbedding?: number[]; // 384-dimensional dense vector generated client-side
  vectorModel?: string;
  parserModel?: string;
}

export type WorkStatus = 'open_to_work' | 'already_working';

export interface StudentProfile {
  headline: string;
  phone: string;
  location: string;
  bio: string;
  experienceYears: number;
  desiredRole: string;
  desiredMinSalary?: number;
  workStatus?: WorkStatus; // 'open_to_work' (Active job seeker) | 'already_working' (Employed - pause job matching)
  currentCompany?: string; // e.g. "Vertex Technologies", "Google", etc.
  privacyMode?: 'public' | 'private';
  emailAlerts?: boolean;
  savedJobIds?: string[];
  portfolioUrl?: string;
  githubUrl?: string;
  linkedinUrl?: string;
  skills: string[];
  education: Education[];
  workHistory: WorkExperience[];
  projects?: Project[];
  certifications?: Certification[];
  resume?: ParsedResume | null;
  vectorEmbedding?: number[]; // 384-dimensional dense vector generated client-side
  vectorModel?: string;
}

export interface RecruiterProfile {
  companyName: string;
  companyLogo: string;
  industry: string;
  companySize: string;
  location: string;
  website: string;
  description: string;
  atsMinMatchThreshold?: number; // e.g., 80
  autoResponseTemplates?: {
    interview: string;
    rejection: string;
    shortlist: string;
  };
}

export interface TeamMember {
  id: string;
  name: string;
  title: string;
  roleBadge: string;
  bio: string;
  avatar: string;
  githubUrl: string;
  huggingfaceUrl: string;
  email: string;
  skills: string[];
}

export interface DeveloperProfile {
  name: string;
  title: string;
  bio: string;
  avatar: string;
  githubUrl: string;
  huggingfaceUrl: string;
  email: string;
  location?: string;
  skills?: string[];
  teamMembers?: TeamMember[];
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatar?: string;
  studentProfile?: StudentProfile;
  recruiterProfile?: RecruiterProfile;
  institutionProfile?: InstitutionProfile;
}

export interface Job {
  id: string;
  recruiterId: string;
  recruiterEmail?: string;
  companyName: string;
  companyLogo: string;
  title: string;
  designation?: string; // Official title/level (e.g. "Senior Software Engineer II", "Lead Full-Stack Architect")
  department: string;
  location: string;
  locationType: 'Remote' | 'Hybrid' | 'Onsite';
  employmentType: 'Full-Time' | 'Part-Time' | 'Contract' | 'Internship';
  experienceLevel: 'Entry-level' | 'Mid-level' | 'Senior' | 'Lead';
  minEducation?: "Bachelor's" | "Master's" | "PhD" | 'High School / Diploma' | 'Any Degree / Self-Taught';
  salaryRange: string;
  // Model & AI Vector Parsing Fields (Strictly used for Skill Gap Analysis & Atlas Vector Embedding)
  shortSummary?: string; // Concise technical scope used for semantic vector embedding (prevents vector pollution)
  description: string; // Base technical summary / fallback
  requiredSkills: string[]; // Crucial for ATS matching & skill gap radar
  niceToHaveSkills: string[];
  mustHaveSkills?: string[];
  skillWeights?: Record<string, number>;
  minExperienceYears: number;
  // Student-Facing Detailed Job Description (For student reading & inquiries; not parsed by model to prevent dilution)
  detailedDescription?: string; // Full day-to-day responsibilities, culture, perks, interview process, team info
  postedDate: string;
  expiryDays?: number;
  expiresAt?: string;
  vectorEmbedding?: number[]; // 384-dimensional dense vector generated client-side from Field 1
  status: 'Active' | 'Closed';
}

export interface AuditLogItem {
  id: string;
  timestamp: string;
  action: string;
  category: string;
  userEmail?: string;
  details: string;
  status: 'Success' | 'Warning' | 'Error';
}

export interface CandidateInterviewNote {
  candidateId: string;
  jobId?: string;
  rating: number;
  notes: string;
  updatedBy?: string;
  updatedAt?: string;
}

export interface BridgeActionItem {
  missingSkill: string;
  importance: 'Critical' | 'Recommended' | 'Bonus';
  learningAction: string;
  estimatedHours: number;
}

export interface GapAreaDiagnostic {
  area: 'Skills' | 'Experience' | 'Education' | 'Practical Proof' | 'Role & Location';
  status: 'Met' | 'Partial' | 'Gap';
  score: number;
  title: string;
  detail: string;
}

export interface SkillGapAnalysis {
  jobId: string;
  candidateId: string;
  overallMatchScore: number; // 0-100
  keywordMatchScore: number; // 0-100
  semanticMatchScore: number; // 0-100
  matchedRequiredSkills: string[];
  missingRequiredSkills: string[];
  matchedNiceSkills: string[];
  missingNiceSkills: string[];
  extractedJobSkillsFromDescription?: string[];
  matchedImplicitSkills?: string[];
  missingImplicitSkills?: string[];
  experienceMatch: {
    requiredYears: number;
    candidateYears: number;
    isMet: boolean;
    score?: number;
    requiredLevel?: string;
    candidateHeadline?: string;
    gapDetail?: string;
  };
  educationMatch?: {
    requiredLevel: string;
    candidateHighestDegree: string;
    candidateField: string;
    score: number;
    isMet: boolean;
    fieldRelevant: boolean;
    gapDetail: string;
  };
  practicalProofMatch?: {
    score: number;
    relevantProjects: string[];
    relevantCertifications: string[];
    workHighlightsMatched: number;
    gapDetail: string;
  };
  roleAndLocationMatch?: {
    score: number;
    locationStatus: 'Matched' | 'Remote Compatible' | 'Mismatch' | 'Unspecified';
    roleStatus: 'Strong' | 'Partial' | 'Gap';
    gapDetail: string;
  };
  dimensionScores?: {
    skillsScore: number;
    semanticScore: number;
    experienceScore: number;
    educationScore: number;
    practicalProofScore: number;
    roleLocationScore: number;
  };
  gapSummaryList?: GapAreaDiagnostic[];
  qualificationCapReason?: string | null;
  skillGapSeverity: 'Low' | 'Moderate' | 'High';
  matchingDataSource?: 'hybrid' | 'profile_verified' | 'resume_document';
  aiFeedback: string;
  bridgeActionPlan: BridgeActionItem[];
}

export type ApplicationStatus =
  | 'Applied'
  | 'Under Review'
  | 'Shortlisted'
  | 'Interview Scheduled'
  | 'Offered'
  | 'Pass';

export interface JobApplication {
  id: string;
  jobId: string;
  candidateId: string;
  appliedAt: string;
  candidateEmail?: string;
  jobTitle?: string;
  companyName?: string;
  matchScoreAtApplication: number;
  status: ApplicationStatus;
  coverNote?: string;
  recruiterFeedback?: string;
  interviewDate?: string;
  interviewNote?: string;
  meetingLink?: string;
  candidateResponseStatus?: 'Accepted' | 'Declined' | 'Reschedule Requested' | 'Pending';
  candidateResponseNote?: string;
  candidateRescheduleTime?: string;
}

export interface NotificationReply {
  id: string;
  senderRole: UserRole;
  senderName: string;
  senderEmail?: string;
  senderId?: string;
  senderAvatar?: string;
  message: string;
  timestamp: string;
}

export interface NotificationMessage {
  id: string;
  recipientRole: UserRole;
  recipientEmail?: string;
  recipientId?: string;
  senderRole: UserRole;
  senderName: string;
  senderEmail?: string;
  senderId?: string;
  senderAvatar?: string;
  subject: string;
  content: string;
  type: 'INVITATION' | 'STATUS_UPDATE' | 'INQUIRY' | 'SYSTEM';
  jobId?: string;
  jobTitle?: string;
  candidateId?: string;
  candidateName?: string;
  interviewDate?: string;
  meetingLink?: string;
  candidateResponseStatus?: 'Accepted' | 'Declined' | 'Reschedule Requested' | 'Pending';
  candidateResponseNote?: string;
  threadId?: string;
  timestamp: string;
  read: boolean;
  replies?: NotificationReply[];
}

export type LLMProviderId = 'gemini' | 'groq' | 'grok' | 'claude' | 'openai' | 'openrouter';

export interface BYOAKConfig {
  geminiApiKey?: string;
  groqApiKey?: string;
  grokApiKey?: string;
  claudeApiKey?: string;
  openaiApiKey?: string;
  openRouterApiKey?: string;
  activeProvider: LLMProviderId;
}

export interface MindmapNode {
  id: string;
  label: string;
  type: 'goal' | 'current_skills' | 'missing_skills' | 'phase' | 'action' | 'milestone';
  status?: 'completed' | 'in_progress' | 'planned';
  details?: string;
  badge?: string;
  children?: MindmapNode[];
}

export interface InstitutionProfile {
  organizationName: string;
  organizationType: 'University' | 'Bootcamp' | 'Training Academy' | 'Vocational Institute';
  region: string;
  accreditation?: string;
  contactEmail: string;
  targetFocusAreas: string[];
}

export interface InstitutionalRegionalFilter {
  region: string;
  targetRole: string;
  skillKeywords: string[];
  minMatchThreshold: number; // e.g. 50
  maxMatchThreshold: number; // e.g. 80
}

export interface InstitutionalAggregatedMetric {
  totalAnalyzedTalent: number;
  matchingBracketCount: number;
  bracketPercentage: number;
  averageRegionalAtsScore: number;
  topDeficientSkills: { skill: string; deficitCount: number; recommendation: string }[];
  skillBracketDistribution: { bracket: string; count: number }[];
  trainingRecommendation: string;
}

export interface CurriculumDemandMetric {
  skill: string;
  category: 'Cloud & Infrastructure' | 'Frontend & Mobile' | 'Backend & Data' | 'AI & ML' | 'DevOps & Tooling';
  recruiterDemandCount: number;
  recruiterDemandPct: number;
  cohortCoverageCount: number;
  cohortCoveragePct: number;
  gapSeverity: 'Critical Deficit' | 'Emerging Gap' | 'Market Aligned';
  avgMarketSalary: string;
  topHiringCompanies: string[];
  recommendedModuleWeeks: number;
  learningObjective: string;
}

export interface CurriculumSyllabusProposal {
  id: string;
  skill: string;
  roleTrack: string;
  title: string;
  durationWeeks: number;
  recommendedPrerequisites: string[];
  weeklyModules: {
    week: number;
    theme: string;
    topics: string[];
    labProject: string;
    deliverable: string;
  }[];
  capstoneProject: {
    title: string;
    description: string;
    deliverables: string[];
  };
  industryOutcome: string;
  atsImpactEstimate: string;
}

export interface TalentBookBatch {
  id: string;
  title: string;
  description: string;
  targetRole: string;
  minAtsScore: number;
  candidateIds: string[];
  createdAt: string;
  isPublicLinkActive: boolean;
  employerAccessKey: string;
}

export interface JobInquiry {
  id: string;
  jobId: string;
  jobTitle: string;
  companyName: string;
  studentId: string;
  studentName: string;
  studentEmail: string;
  matchScore: number;
  inquiryMessage: string;
  createdAt: string;
  status: 'Pending' | 'Acknowledged' | 'Converted to Interview' | 'Archived';
}

export interface TrainingTelemetryRecord {
  id: string;
  timestamp: string;
  anonymizedCandidateId: string;
  anonymizedJobId: string;
  skillMatrix: string[];
  jobRequiredSkills: string[];
  experienceYears: number;
  minExperienceRequired: number;
  cosineSimilarity: number;
  keywordMatchRatio: number;
  overallMatchScore: number;
  outcome: 'high_match_unlocked' | 'inquiry_sent' | 'interview_invited' | 'skill_gap_bridged';
}

export interface CandidatePoolItem {
  id: string;
  name?: string;
  fullName?: string;
  email: string;
  headline?: string;
  title?: string;
  role?: string;
  avatar?: string;
  avatarUrl?: string;
  resume?: ParsedResume | null;
  appliedJobId?: string;
  matchScore: number;
  status: ApplicationStatus;
  appliedAt?: string;
  coverNote?: string;
  recruiterFeedback?: string;
  workStatus?: WorkStatus; // 'open_to_work' | 'already_working'
  currentCompany?: string; // e.g. "Vertex Technologies"
  candidateResponseStatus?: string;
  candidateResponseNote?: string;
  portfolioUrl?: string;
  interviewDate?: string;
  interviewNote?: string;
  meetingLink?: string;
}


