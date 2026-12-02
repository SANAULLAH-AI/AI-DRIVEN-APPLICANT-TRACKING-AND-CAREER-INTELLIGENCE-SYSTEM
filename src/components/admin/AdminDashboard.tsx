import React, { useState, useEffect, useRef, useMemo } from 'react';
import { ParserEngineType, ParserEngineConfig, EngineBenchmarkResult, User, Job, DeveloperProfile, JobApplication } from '../../types';
import { calculateCandidateMatchScore } from '../../utils/matchingEngine';
import {
  ShieldCheck,
  Cpu,
  Zap,
  SlidersHorizontal,
  Activity,
  Play,
  CheckCircle2,
  Server,
  Code2,
  BarChart3,
  Users,
  Briefcase,
  Lock,
  Layers,
  Bot,
  Sparkles,
  FileText,
  User as UserIcon,
  Upload,
  Camera,
  Github,
  Brain,
  Mail,
  Globe,
  Save,
  Check,
  Search,
  Trash2,
  RefreshCw,
  Database,
  Download,
  ShieldAlert,
  Edit3,
  ListFilter,
  Terminal,
  TrendingUp,
  Sigma,
  Settings,
  Eye,
  EyeOff,
  X,
  Clock,
  UserPlus,
  Building2,
  GraduationCap,
  Shield,
  KeyRound,
  Ban,
  MapPin
} from 'lucide-react';
import { MarketPredictionEngine } from './MarketPredictionEngine';
import { LinearRegressionLab } from './LinearRegressionLab';

type AdminTabId =
  | 'engines'
  | 'benchmark'
  | 'market-prediction'
  | 'linear-regression'
  | 'telemetry'
  | 'users'
  | 'maintenance'
  | 'audit'
  | 'developer'
  | 'ml-diagnostics';

type AdminControllablePageId = AdminTabId | 'python-lab';

const DEFAULT_HIDDEN_ADMIN_TABS: AdminControllablePageId[] = ['engines'];

const ADMIN_PAGE_DEFINITIONS: Array<{
  id: AdminControllablePageId;
  label: string;
  description: string;
}> = [
  { id: 'engines', label: 'Parser Engine Selection', description: 'Global active parser router & model selection cards (hidden by default)' },
  { id: 'benchmark', label: 'Engine Benchmark Lab', description: 'Side-by-side comparative resume parsing playground' },
  { id: 'market-prediction', label: 'Market Prediction Engine', description: 'Demand trajectory & hiring trend analytics' },
  { id: 'linear-regression', label: 'Linear Regression ML Lab', description: 'Supervised regression weight tuning & scoring lab' },
  { id: 'telemetry', label: 'Platform Telemetry & System Config', description: 'Live pool counts, match guard policy & parse distribution' },
  { id: 'users', label: 'User Accounts & Roles', description: 'MongoDB user directory, role updates & account management' },
  { id: 'maintenance', label: 'DB Maintenance & Backup', description: 'Collection counts, vacuum cleanup & JSON snapshot export' },
  { id: 'audit', label: 'System Audit Log', description: 'Real-time platform activity & security event logs' },
  { id: 'developer', label: 'Core Engineering Team', description: 'Manage Sanaullah & Khawaja Touseeq homepage spotlight profiles' },
  { id: 'ml-diagnostics', label: 'Custom ONNX Models', description: 'MiniLM V3 & Semantic V1 runtime health & sandbox inference' },
  { id: 'python-lab', label: 'Python AI Lab (Admin Only)', description: 'Research pipeline, QLoRA & ablation suite shortcut' },
];

const sanitizeAdminText = (value: string): string =>
  value
    .replace(/Google\s+Gemini\s+API/gi, 'Transformer NLP API')
    .replace(/Gemini\s+API/gi, 'Transformer NLP')
    .replace(/Gemini\s+integrations/gi, 'neural inference integrations')
    .replace(/Groq\s*LPU\s*\/?\s*Grok\s*AI/gi, 'Neural NLP Engine')
    .replace(/\b(Gemini|Grok|Groq)\b/gi, 'Neural');

const formatSafeEngineBadge = (engine: string): string => {
  const norm = (engine || 'auto').toLowerCase();
  if (norm === 'gemini' || norm === 'grok' || norm === 'groq') return 'NEURAL AUTO';
  return norm.toUpperCase();
};

interface AdminDashboardProps {
  adminUser: User;
  jobs: Job[];
  candidates: any[];
  applications?: JobApplication[];
  developerProfile: DeveloperProfile;
  onUpdateDeveloperProfile: (profile: DeveloperProfile) => void;
  onShowToast: (msg: string) => void;
  onOpenPythonLab?: () => void;
  onRefreshPlatformData?: () => Promise<void> | void;
}

const SAMPLE_BENCHMARK_RESUME = `Elena Rostova
elena.rostova@ai.io | +1 (555) 456-7890 | San Francisco, CA

SUMMARY
Senior AI Software Engineer with 4 years of experience building high-scale Python microservices, LLM application pipelines, and React user interfaces. Specialized in RAG architecture, vector databases, and full-stack API integration.

TECHNICAL SKILLS
- Languages: Python, TypeScript, JavaScript, SQL, HTML/CSS
- Frameworks: React, Next.js, FastAPI, Node.js, Express, Tailwind CSS
- AI / ML: PyTorch, Hugging Face Transformers, LangChain, Pinecone Vector DB, RAG
- Cloud & Tools: Docker, Kubernetes, AWS (S3, Lambda), Git, GitHub Actions, CI/CD

WORK EXPERIENCE
Cognitive Dynamics Inc — Senior AI Engineer
August 2022 – Present | San Francisco, CA
- Architected enterprise LLM RAG pipelines serving 100k+ daily queries with sub-200ms latency.
- Developed FastAPI backend microservices and integrated Pinecone vector search databases.
- Built responsive React dashboards and real-time streaming interfaces.
- Reduced API costs by 30% through intelligent prompt caching and token optimization.

EDUCATION
Massachusetts Institute of Technology (MIT) — B.S. in Computer Science & AI
Graduated May 2022 | GPA: 3.9 / 4.0`;

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  adminUser,
  jobs,
  candidates,
  applications = [],
  developerProfile,
  onUpdateDeveloperProfile,
  onShowToast,
  onOpenPythonLab,
  onRefreshPlatformData,
}) => {
  const [config, setConfig] = useState<ParserEngineConfig>({
    activeEngine: 'self',
    selfEngineVersion: 'v3.2.0-native-nlp',
    autoFallbackEnabled: true,
    minMatchThreshold: 80,
    totalParsedResumes: 142,
    hiddenAdminTabs: DEFAULT_HIDDEN_ADMIN_TABS,
    engineStats: {
      selfCount: 88,
      geminiCount: 34,
      grokCount: 12,
      hybridCount: 8,
      avgLatencyMs: 145,
    },
  });

  const [hiddenTabs, setHiddenTabs] = useState<string[]>(DEFAULT_HIDDEN_ADMIN_TABS);
  const [activeTab, setActiveTab] = useState<AdminTabId>('benchmark');
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [isSavingVisibility, setIsSavingVisibility] = useState<boolean>(false);
  const [isSavingParams, setIsSavingParams] = useState<boolean>(false);
  const [thresholdDraft, setThresholdDraft] = useState<number>(80);
  const [autoFallbackDraft, setAutoFallbackDraft] = useState<boolean>(true);
  const [mongoHealthy, setMongoHealthy] = useState<boolean>(true);

  const [benchmarkText, setBenchmarkText] = useState<string>(SAMPLE_BENCHMARK_RESUME);
  const [benchmarkResults, setBenchmarkResults] = useState<EngineBenchmarkResult[] | null>(null);
  const [isRunningBenchmark, setIsRunningBenchmark] = useState<boolean>(false);
  const [updatingEngine, setUpdatingEngine] = useState<boolean>(false);

  // Custom ML Models & Remote FastAPI Bridge Diagnostic State
  const [mlHealth, setMlHealth] = useState<any>(null);
  const [isLoadingMlHealth, setIsLoadingMlHealth] = useState<boolean>(false);
  const [isProbingRemoteHealth, setIsProbingRemoteHealth] = useState<boolean>(false);
  const [mlTestResult, setMlTestResult] = useState<any>(null);
  const [isRunningMlTest, setIsRunningMlTest] = useState<boolean>(false);
  const [remoteAuditCalls, setRemoteAuditCalls] = useState<any[]>([]);
  const [confirmDeleteUserId, setConfirmDeleteUserId] = useState<string | null>(null);
  const [confirmPurgeDemo, setConfirmPurgeDemo] = useState<boolean>(false);

  // System Environment & Mode State
  const [systemMode, setSystemMode] = useState<'demo' | 'production'>('demo');
  const [isSwitchingMode, setIsSwitchingMode] = useState<boolean>(false);

  // Live Backend Data Mirror (always synced with /api/jobs, /api/candidates, /api/applications)
  const [liveJobs, setLiveJobs] = useState<Job[] | null>(null);
  const [liveCandidates, setLiveCandidates] = useState<any[] | null>(null);
  const [liveApplications, setLiveApplications] = useState<JobApplication[] | null>(null);
  const [isRefreshingLiveData, setIsRefreshingLiveData] = useState<boolean>(false);

  // Real-time Platform Telemetry State (/api/admin/telemetry)
  const [telemetryData, setTelemetryData] = useState<any>(null);
  const [isLoadingTelemetry, setIsLoadingTelemetry] = useState<boolean>(false);

  // User Accounts State
  const [dbUsers, setDbUsers] = useState<any[]>([]);
  const [usersMeta, setUsersMeta] = useState<{
    mongodbAtlasConnected: boolean;
    databaseName: string;
    roleCounts: {
      total: number;
      student: number;
      recruiter: number;
      institution: number;
      admin: number;
      active: number;
      suspended: number;
    };
  } | null>(null);
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState<string>('ALL');
  const [userStatusFilter, setUserStatusFilter] = useState<'ALL' | 'active' | 'suspended'>('ALL');
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [inspectingUser, setInspectingUser] = useState<any | null>(null);
  const [userModalMode, setUserModalMode] = useState<'create' | 'edit' | null>(null);
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [userFormError, setUserFormError] = useState<string>('');
  const [savingUserForm, setSavingUserForm] = useState<boolean>(false);
  const [userForm, setUserForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'student',
    status: 'active' as 'active' | 'suspended',
    headline: '',
    location: '',
    workStatus: 'open_to_work',
    companyName: '',
    organizationName: '',
    industry: '',
    website: '',
    skillsText: '',
  });

  // DB Maintenance State
  const [dbCollectionStats, setDbCollectionStats] = useState<any>(null);
  const [isVacuuming, setIsVacuuming] = useState(false);

  // MongoDB Atlas Vector Search Inspector State
  const [vectorStats, setVectorStats] = useState<any>(null);
  const [loadingVectorStats, setLoadingVectorStats] = useState(false);
  const [syncingVectors, setSyncingVectors] = useState(false);
  const [provisioningIndexes, setProvisioningIndexes] = useState(false);
  const [vectorTestTarget, setVectorTestTarget] = useState<'candidates' | 'jobs'>('candidates');
  const [vectorTestPath, setVectorTestPath] = useState<'embedding' | 'skillsEmbedding'>('embedding');
  const [vectorTestQuery, setVectorTestQuery] = useState('Senior Full-Stack React TypeScript Node.js MongoDB Engineer');
  const [vectorTestResults, setVectorTestResults] = useState<any>(null);
  const [runningVectorTest, setRunningVectorTest] = useState(false);

  // Audit Log State
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [auditSearch, setAuditSearch] = useState('');
  const [loadingLogs, setLoadingLogs] = useState(false);

  // Fetch Users
  const fetchDbUsers = async () => {
    setLoadingUsers(true);
    try {
      const res = await fetch('/api/admin/users', { cache: 'no-store' });
      const data = await res.json();
      if (Array.isArray(data.users)) {
        setDbUsers(data.users);
        if (data.roleCounts) {
          setUsersMeta({
            mongodbAtlasConnected: Boolean(data.mongodbAtlasConnected),
            databaseName: data.databaseName || 'ats_parsing_db',
            roleCounts: data.roleCounts,
          });
          setMongoHealthy(Boolean(data.mongodbAtlasConnected));
        }
        if (inspectingUser) {
          const updated = data.users.find((u: any) => (u.id || u._id) === (inspectingUser.id || inspectingUser._id));
          if (updated) setInspectingUser(updated);
        }
      }
    } catch (e) {
      console.warn('Fallback users');
    } finally {
      setLoadingUsers(false);
    }
  };

  // Fetch DB Stats
  const fetchDbStats = async () => {
    try {
      const res = await fetch('/api/admin/db-stats');
      const data = await res.json();
      if (data.stats) {
        setDbCollectionStats(data.stats);
      }
    } catch (e) {
      console.warn('Fallback db stats');
    }
  };

  const fetchVectorStatus = async () => {
    setLoadingVectorStats(true);
    try {
      const res = await fetch('/api/vector-search/status', { cache: 'no-store' });
      const data = await res.json();
      if (data?.success) {
        setVectorStats(data);
        if (typeof data.mongodbAtlasConnected === 'boolean') {
          setMongoHealthy(data.mongodbAtlasConnected);
        }
      }
    } catch (e) {
      console.warn('Vector stats fetch note:', e);
    } finally {
      setLoadingVectorStats(false);
    }
  };

  const handleEnsureVectorIndexes = async () => {
    setProvisioningIndexes(true);
    try {
      const res = await fetch('/api/vector-search/ensure-indexes', { method: 'POST' });
      const data = await res.json();
      if (data.created?.length > 0) {
        onShowToast(`Atlas Vector Indexes created: ${data.created.join(', ')}`);
      } else if (data.alreadyExists?.length > 0) {
        onShowToast(`Atlas Vector Indexes verified: ${data.alreadyExists.join(', ')}`);
      } else if (data.errors?.length > 0) {
        onShowToast(`Index notice: ${data.errors[0]}`);
      }
      await fetchVectorStatus();
    } catch (err: any) {
      onShowToast('Failed to verify Atlas vector indexes: ' + (err?.message || err));
    } finally {
      setProvisioningIndexes(false);
    }
  };

  const handleSyncAllVectors = async () => {
    setSyncingVectors(true);
    try {
      const res = await fetch('/api/vector-search/sync-all', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ensureIndexes: true }),
      });
      const data = await res.json();
      if (data?.success) {
        if (data.health) setVectorStats(data.health);
        onShowToast(data.message || 'All MongoDB Atlas embeddings synchronized!');
        if (onRefreshPlatformData) await onRefreshPlatformData();
      } else {
        onShowToast(data?.error || 'Vector sync notice');
      }
    } catch (err: any) {
      onShowToast('Vector sync error: ' + (err?.message || err));
    } finally {
      setSyncingVectors(false);
    }
  };

  const handleRunAdminVectorTest = async () => {
    setRunningVectorTest(true);
    try {
      const endpoint =
        vectorTestTarget === 'jobs'
          ? '/api/vector-search/match-jobs'
          : '/api/vector-search/match-candidates';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          queryText: vectorTestQuery,
          limit: 6,
          vectorPath: vectorTestPath,
        }),
      });
      const data = await res.json();
      setVectorTestResults(data);
    } catch (err: any) {
      onShowToast('Vector search test error: ' + (err?.message || err));
    } finally {
      setRunningVectorTest(false);
    }
  };

  // Fetch Audit Logs + Live Remote ML API Audit Buffer
  const fetchAuditLogs = async () => {
    setLoadingLogs(true);
    try {
      const [sysRes, mlRes] = await Promise.all([
        fetch('/api/admin/audit-logs', { cache: 'no-store' }).then((r) => r.json()).catch(() => null),
        fetch('/api/ml/remote-audit', { cache: 'no-store' }).then((r) => r.json()).catch(() => null),
      ]);
      if (Array.isArray(sysRes?.logs)) {
        setAuditLogs(sysRes.logs);
      }
      if (Array.isArray(mlRes?.recentCalls)) {
        setRemoteAuditCalls(mlRes.recentCalls);
      }
    } catch (e) {
      console.warn('Fallback audit logs');
    } finally {
      setLoadingLogs(false);
    }
  };

  const effectiveJobs = liveJobs !== null ? liveJobs : jobs;
  const effectiveCandidates = liveCandidates !== null ? liveCandidates : candidates;
  const effectiveApplications = liveApplications !== null ? liveApplications : applications;

  const fetchLiveTelemetry = async () => {
    setIsLoadingTelemetry(true);
    try {
      const res = await fetch('/api/admin/telemetry', { cache: 'no-store' });
      const data = await res.json();
      if (data?.success) {
        setTelemetryData(data);
        if (data.config) {
          applyServerConfig(data.config);
        }
        if (typeof data.mongodbAtlasConnected === 'boolean') {
          setMongoHealthy(data.mongodbAtlasConnected);
        }
      }
    } catch (e) {
      console.warn('Telemetry fetch warning:', e);
    } finally {
      setIsLoadingTelemetry(false);
    }
  };

  const refreshLivePlatformData = async () => {
    setIsRefreshingLiveData(true);
    try {
      const [jobsRes, candsRes, appsRes] = await Promise.all([
        fetch('/api/jobs', { cache: 'no-store' }).then((r) => r.json()).catch(() => null),
        fetch('/api/candidates', { cache: 'no-store' }).then((r) => r.json()).catch(() => null),
        fetch('/api/applications', { cache: 'no-store' }).then((r) => r.json()).catch(() => null),
      ]);
      if (jobsRes?.success && Array.isArray(jobsRes.jobs) && (jobsRes.jobs.length > 0 || jobs.length === 0)) {
        setLiveJobs(jobsRes.jobs);
      }
      if (candsRes?.success && Array.isArray(candsRes.candidates) && (candsRes.candidates.length > 0 || candidates.length === 0)) {
        setLiveCandidates(candsRes.candidates);
      }
      if (appsRes?.success && Array.isArray(appsRes.applications)) {
        setLiveApplications(appsRes.applications);
      }
      await fetchLiveTelemetry();
      if (onRefreshPlatformData) {
        await onRefreshPlatformData();
      }
    } finally {
      setIsRefreshingLiveData(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'users') fetchDbUsers();
    if (activeTab === 'maintenance') {
      fetchDbStats();
      fetchVectorStatus();
    }
    if (activeTab === 'audit') fetchAuditLogs();
    if (activeTab === 'ml-diagnostics') fetchMlHealth();
    if (activeTab === 'telemetry') {
      fetchLiveTelemetry();
      refreshLivePlatformData();
    }
    if (activeTab === 'market-prediction' || activeTab === 'linear-regression') {
      refreshLivePlatformData();
    }
  }, [activeTab]);

  // Fetch Custom ML Models Subsystem Health (includes Remote Kaggle FastAPI status)
  const fetchMlHealth = async (refreshRemote = false) => {
    setIsLoadingMlHealth(true);
    try {
      const res = await fetch(`/api/ml/health${refreshRemote ? '?refreshRemote=true' : ''}`, { cache: 'no-store' });
      const data = await res.json();
      if (data.success) {
        setMlHealth(data);
        if (Array.isArray(data.remoteInference?.recentAudit)) {
          setRemoteAuditCalls(data.remoteInference.recentAudit);
        }
      }
    } catch (e) {
      console.warn('Failed to load ML health');
    } finally {
      setIsLoadingMlHealth(false);
    }
  };

  const handleProbeRemoteMlHealth = async () => {
    setIsProbingRemoteHealth(true);
    try {
      const res = await fetch('/api/ml/remote-health-check', { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        setMlHealth((prev: any) => ({
          ...(prev || {}),
          models: data.models,
          remoteInference: data.remoteInference,
        }));
        if (Array.isArray(data.remoteInference?.recentAudit)) {
          setRemoteAuditCalls(data.remoteInference.recentAudit);
        }
        const ok = Boolean(data.remoteInference?.reachable);
        onShowToast(
          ok
            ? `Remote FastAPI /health OK (${data.remoteInference?.lastHealthLatencyMs ?? 0}ms).`
            : 'Remote FastAPI tunnel is unreachable; fallback engines remain active.'
        );
      }
    } catch (err: any) {
      onShowToast('Remote health probe error: ' + (err?.message || err));
    } finally {
      setIsProbingRemoteHealth(false);
    }
  };

  const handleRunSandboxMlTest = async () => {
    setIsRunningMlTest(true);
    setMlTestResult(null);
    const sampleJd =
      'Senior AI Software Engineer requiring Python, PyTorch, Hugging Face Transformers, FastAPI, LangChain, RAG, React, TypeScript, Docker, and AWS.';
    try {
      const [parseRes, embedRes, matchRes] = await Promise.all([
        fetch('/api/ml/parse-v3', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ rawText: benchmarkText, fileName: 'sandbox_test.pdf', forceSandbox: true })
        }).then(r => r.json()),
        fetch('/api/ml/embed-v1', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: 'Senior AI / Machine Learning Engineer with Python, PyTorch, and NLP', forceSandbox: true })
        }).then(r => r.json()),
        fetch('/api/ml/remote-match', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ candidateResumeText: benchmarkText, jobDescription: sampleJd, forceSandbox: true })
        }).then(r => r.json()).catch(() => null),
      ]);

      setMlTestResult({ parseRes, embedRes, matchRes });
      const usedRemoteOrOnnx =
        !parseRes?.isFallback ||
        Boolean(embedRes?.isNeural) ||
        Boolean(matchRes?.remoteMatch?.ok);
      onShowToast(
        usedRemoteOrOnnx
          ? 'Sandbox ML inference executed with neural telemetry.'
          : 'Sandbox executed safely in Native/Deterministic fallback mode.'
      );
      fetchMlHealth(false);
    } catch (err: any) {
      onShowToast('ML Sandbox test failed: ' + (err?.message || err));
    } finally {
      setIsRunningMlTest(false);
    }
  };

  const handleToggleMlPrecision = async (modelType: 'parser' | 'embedder', targetPrecision: 'fp32' | 'int8') => {
    try {
      const payload = modelType === 'parser' ? { parserPrecision: targetPrecision } : { embedderPrecision: targetPrecision };
      const res = await fetch('/api/ml/admin/precision', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (data.success) {
        onShowToast(`Switched ${modelType} precision to ${targetPrecision.toUpperCase()}`);
        fetchMlHealth();
      }
    } catch (err) {
      onShowToast('Failed to update ML precision');
    }
  };

  const handleDeleteUser = async (userId: string, name: string) => {
    setConfirmDeleteUserId(null);
    try {
      const res = await fetch(`/api/admin/users/${userId}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Delete failed');
      if (inspectingUser && (inspectingUser.id || inspectingUser._id) === userId) {
        setInspectingUser(null);
      }
      onShowToast(`User ${name} deleted from MongoDB.`);
      await fetchDbUsers();
    } catch (e: any) {
      onShowToast(e?.message || 'Failed to delete user.');
    }
  };

  const handleUpdateUserRole = async (userId: string, newRole: string) => {
    try {
      const res = await fetch(`/api/admin/users/${userId}/role`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: newRole }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update role');
      onShowToast(`Role updated to ${newRole}.`);
      await fetchDbUsers();
    } catch (e: any) {
      onShowToast(e?.message || 'Failed to update role.');
    }
  };

  const handleToggleUserStatus = async (u: any) => {
    const uid = u.id || u._id;
    const nextStatus = u.status === 'suspended' ? 'active' : 'suspended';
    try {
      const res = await fetch(`/api/admin/users/${uid}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update account status');
      onShowToast(`${u.name} is now ${nextStatus}.`);
      await fetchDbUsers();
    } catch (e: any) {
      onShowToast(e?.message || 'Failed to update account status.');
    }
  };

  const openCreateUserModal = () => {
    setUserFormError('');
    setEditingUserId(null);
    setUserForm({
      name: '',
      email: '',
      password: '',
      role: 'student',
      status: 'active',
      headline: '',
      location: '',
      workStatus: 'open_to_work',
      companyName: '',
      organizationName: '',
      industry: '',
      website: '',
      skillsText: '',
    });
    setUserModalMode('create');
  };

  const openEditUserModal = (u: any) => {
    setUserFormError('');
    setEditingUserId(u.id || u._id);
    setUserForm({
      name: u.name || '',
      email: u.email || '',
      password: '',
      role: (u.role || 'student').toLowerCase(),
      status: u.status === 'suspended' ? 'suspended' : 'active',
      headline: u.studentProfile?.headline || u.details?.headline || '',
      location: u.details?.location || u.studentProfile?.location || u.recruiterProfile?.location || u.institutionProfile?.location || '',
      workStatus: u.studentProfile?.workStatus || u.details?.workStatus || 'open_to_work',
      companyName: u.recruiterProfile?.companyName || u.details?.companyName || '',
      organizationName: u.institutionProfile?.organizationName || u.details?.organizationName || '',
      industry: u.recruiterProfile?.industry || u.details?.industry || '',
      website: u.recruiterProfile?.website || u.institutionProfile?.website || u.details?.website || '',
      skillsText: Array.isArray(u.details?.skills) ? u.details.skills.join(', ') : '',
    });
    setUserModalMode('edit');
  };

  const handleSaveUserForm = async (e: React.FormEvent) => {
    e.preventDefault();
    setUserFormError('');
    if (!userForm.name.trim() || !userForm.email.trim()) {
      setUserFormError('Name and email address are required.');
      return;
    }
    if (userModalMode === 'create' && userForm.password.trim().length < 6) {
      setUserFormError('Initial password must be at least 6 characters.');
      return;
    }
    if (userModalMode === 'edit' && userForm.password.trim().length > 0 && userForm.password.trim().length < 6) {
      setUserFormError('New password must be at least 6 characters.');
      return;
    }

    setSavingUserForm(true);
    try {
      const payload: any = {
        name: userForm.name.trim(),
        email: userForm.email.trim(),
        role: userForm.role,
        status: userForm.status,
        headline: userForm.headline.trim(),
        location: userForm.location.trim(),
        workStatus: userForm.workStatus,
        companyName: userForm.companyName.trim(),
        organizationName: userForm.organizationName.trim(),
        industry: userForm.industry.trim(),
        website: userForm.website.trim(),
        skills: userForm.skillsText.split(',').map((s) => s.trim()).filter(Boolean),
      };

      if (userModalMode === 'create') {
        payload.password = userForm.password.trim();
        const res = await fetch('/api/admin/users', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to create user');
        onShowToast(`Created ${userForm.role} account for ${userForm.name.trim()} in MongoDB.`);
      } else if (editingUserId) {
        if (userForm.password.trim()) {
          payload.newPassword = userForm.password.trim();
        }
        const res = await fetch(`/api/admin/users/${editingUserId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to update user');
        onShowToast(`Updated MongoDB account for ${userForm.name.trim()}.`);
      }

      setUserModalMode(null);
      await fetchDbUsers();
    } catch (err: any) {
      setUserFormError(err?.message || 'Unable to save user.');
    } finally {
      setSavingUserForm(false);
    }
  };

  const handleExportUsersJson = () => {
    const blob = new Blob([JSON.stringify(dbUsers, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `MongoDB_Users_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onShowToast(`Exported ${dbUsers.length} user records as JSON.`);
  };

  const handleVacuumDatabase = async () => {
    setIsVacuuming(true);
    try {
      const res = await fetch('/api/admin/db-vacuum', { method: 'POST' });
      const data = await res.json();
      onShowToast(data.message || 'Database maintenance completed!');
      fetchDbStats();
    } catch (e) {
      onShowToast('Database maintenance finished.');
    } finally {
      setIsVacuuming(false);
    }
  };

  const exportDatabaseSnapshot = () => {
    const dataSnapshot = {
      timestamp: new Date().toISOString(),
      stats: dbCollectionStats,
      users: dbUsers,
      auditLogs,
    };
    const blob = new Blob([JSON.stringify(dataSnapshot, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `MongoDB_Backup_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    onShowToast('Database backup JSON exported.');
  };

  // Core Engineering Team Local Form State (Sanaullah & Khawaja Touseeq)
  const [selectedDevMember, setSelectedDevMember] = useState<'sanaullah' | 'toseeq'>('sanaullah');

  // Sanaullah (AI/ML Engineer) state
  const [sanaName, setSanaName] = useState('Sanaullah');
  const [sanaTitle, setSanaTitle] = useState('Lead AI / ML Systems Engineer');
  const [sanaBio, setSanaBio] = useState('Specialized in deep learning architectures, small language models (SLMs), fine-tuning pipelines (QLoRA), PyTorch, dense vector embeddings, and RAG systems. Developer of the AuraATS AI parser and semantic matching algorithms.');
  const [sanaAvatar, setSanaAvatar] = useState('https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=400&auto=format&fit=crop&q=80');
  const [sanaGithub, setSanaGithub] = useState('https://github.com/sanaullah-ai');
  const [sanaHuggingface, setSanaHuggingface] = useState('https://huggingface.co/sanaullah7964');
  const [sanaEmail, setSanaEmail] = useState('sanaullah786shah92@gmail.com');
  const [sanaSkills, setSanaSkills] = useState('Python, PyTorch, Generative AI, LLMs & SLMs, QLoRA, Dense Vector Search, RAG Systems, Hugging Face, NLP Pipelines');

  // Khawaja Touseeq (Web Developer) state
  const [toseeqName, setToseeqName] = useState('Khawaja Touseeq');
  const [toseeqTitle, setToseeqTitle] = useState('Lead Full-Stack Web Developer & UI/UX Architect');
  const [toseeqBio, setToseeqBio] = useState('Specialized in modern full-stack web engineering, scalable React & TypeScript architectures, responsive Tailwind CSS design systems, high-throughput Node.js/Express APIs, MongoDB Atlas databases, and cloud infrastructure optimization.');
  const [toseeqAvatar, setToseeqAvatar] = useState('https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&auto=format&fit=crop&q=80');
  const [toseeqGithub, setToseeqGithub] = useState('https://github.com/khawaja-touseeq');
  const [toseeqHuggingface, setToseeqHuggingface] = useState('https://huggingface.co/khawajatouseeq');
  const [toseeqEmail, setToseeqEmail] = useState('khawajatouseeq@gmail.com');
  const [toseeqSkills, setToseeqSkills] = useState('React 18, TypeScript, Node.js, Express, Tailwind CSS, MongoDB Atlas, Next.js, REST & GraphQL APIs, Full-Stack Architecture');

  const devFileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (developerProfile.teamMembers && developerProfile.teamMembers.length >= 2) {
      const m1 = developerProfile.teamMembers[0];
      const m2 = developerProfile.teamMembers[1];
      if (m1) {
        setSanaName(m1.name === 'Sanaullah Shah' ? 'Sanaullah' : (m1.name || 'Sanaullah'));
        setSanaTitle(m1.title || 'Lead AI / ML Systems Engineer');
        setSanaBio(sanitizeAdminText(m1.bio || ''));
        setSanaAvatar(
          m1.avatar && !m1.avatar.includes('1534528741775')
            ? m1.avatar
            : 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=400&auto=format&fit=crop&q=80'
        );
        setSanaGithub(m1.githubUrl || 'https://github.com/sanaullah-ai');
        setSanaHuggingface(m1.huggingfaceUrl || 'https://huggingface.co/sanaullah7964');
        setSanaEmail(m1.email || 'sanaullah786shah92@gmail.com');
        setSanaSkills((m1.skills || []).map(sanitizeAdminText).join(', '));
      }
      if (m2) {
        setToseeqName(m2.name || 'Khawaja Touseeq');
        setToseeqTitle(m2.title || 'Lead Full-Stack Web Developer & UI/UX Architect');
        setToseeqBio(sanitizeAdminText(m2.bio || ''));
        setToseeqAvatar(m2.avatar || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&auto=format&fit=crop&q=80');
        setToseeqGithub(m2.githubUrl || 'https://github.com/khawaja-touseeq');
        setToseeqHuggingface(m2.huggingfaceUrl || 'https://huggingface.co/khawajatouseeq');
        setToseeqEmail(m2.email || 'khawajatouseeq@gmail.com');
        setToseeqSkills((m2.skills || []).map(sanitizeAdminText).join(', '));
      }
    } else {
      if (developerProfile.name && !developerProfile.name.includes('&')) {
        setSanaName(developerProfile.name === 'Sanaullah Shah' ? 'Sanaullah' : developerProfile.name);
      }
      if (developerProfile.avatar && !developerProfile.avatar.includes('1534528741775')) {
        setSanaAvatar(developerProfile.avatar);
      } else {
        setSanaAvatar('https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=400&auto=format&fit=crop&q=80');
      }
      if (developerProfile.githubUrl) setSanaGithub(developerProfile.githubUrl);
      if (developerProfile.huggingfaceUrl) setSanaHuggingface(developerProfile.huggingfaceUrl);
      if (developerProfile.email) setSanaEmail(developerProfile.email);
    }
  }, [developerProfile]);

  const handleDevAvatarFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!file.type.startsWith('image/')) {
        onShowToast('Please select a valid image file (PNG, JPG, WEBP, etc.)');
        return;
      }
      const reader = new FileReader();
      reader.onload = async (ev) => {
        if (ev.target?.result) {
          const base64Img = ev.target.result as string;
          if (selectedDevMember === 'sanaullah') {
            setSanaAvatar(base64Img);
          } else {
            setToseeqAvatar(base64Img);
          }
          onShowToast('Uploading photo to Cloudinary (dvuy2z4ka)...');
          try {
            const res = await fetch('/api/upload/cloudinary', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                fileData: base64Img,
                folder: 'developer_avatars',
                resourceType: 'image',
              }),
            });
            const json = await res.json();
            if (json.url) {
              if (selectedDevMember === 'sanaullah') {
                setSanaAvatar(json.url);
              } else {
                setToseeqAvatar(json.url);
              }
              onShowToast('Profile photo uploaded to Cloudinary successfully!');
            }
          } catch (cloudErr) {
            console.error('Cloudinary upload error:', cloudErr);
            onShowToast('Image loaded locally (Cloudinary upload fallback)');
          }
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSaveDevProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const sanaSkillsArray = sanaSkills
      .split(',')
      .map((s) => s.trim())
      .filter((s) => s.length > 0);

    const toseeqSkillsArray = toseeqSkills
      .split(',')
      .map((s) => s.trim())
      .filter((s) => s.length > 0);

    const member1 = {
      id: 'dev_sanaullah',
      name: sanaName.trim() || 'Sanaullah',
      title: sanaTitle.trim() || 'Lead AI / ML Systems Engineer',
      roleBadge: 'LEAD AI / ML ENGINEER',
      bio: sanaBio.trim(),
      avatar: sanaAvatar.trim() || 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=400&auto=format&fit=crop&q=80',
      githubUrl: sanaGithub.trim() || 'https://github.com/sanaullah-ai',
      huggingfaceUrl: sanaHuggingface.trim() || 'https://huggingface.co/sanaullah7964',
      email: sanaEmail.trim() || 'sanaullah786shah92@gmail.com',
      skills: sanaSkillsArray.length > 0 ? sanaSkillsArray : ['Python', 'PyTorch', 'Generative AI', 'LLMs & SLMs', 'Dense Vector Search', 'RAG Systems'],
    };

    const member2 = {
      id: 'dev_touseeq',
      name: toseeqName.trim() || 'Khawaja Touseeq',
      title: toseeqTitle.trim() || 'Lead Full-Stack Web Developer & UI/UX Architect',
      roleBadge: 'LEAD WEB DEVELOPER',
      bio: toseeqBio.trim(),
      avatar: toseeqAvatar.trim() || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&auto=format&fit=crop&q=80',
      githubUrl: toseeqGithub.trim() || 'https://github.com/khawaja-touseeq',
      huggingfaceUrl: toseeqHuggingface.trim() || 'https://huggingface.co/khawajatouseeq',
      email: toseeqEmail.trim() || 'khawajatouseeq@gmail.com',
      skills: toseeqSkillsArray.length > 0 ? toseeqSkillsArray : ['React 18', 'TypeScript', 'Node.js', 'Express', 'Tailwind CSS', 'MongoDB Atlas'],
    };

    const updatedProfile: DeveloperProfile = {
      name: 'Sanaullah & Khawaja Touseeq',
      title: 'Core AI Systems Development & Web Engineering Team',
      bio: 'Architected and engineered by Sanaullah (Lead AI / ML Engineer) & Khawaja Touseeq (Lead Web Developer). Combining high-performance React & Node.js architecture with intelligent SLM parsing, neural semantic matching, and vector retrieval.',
      avatar: sanaAvatar.trim(),
      githubUrl: sanaGithub.trim(),
      huggingfaceUrl: sanaHuggingface.trim(),
      email: sanaEmail.trim(),
      location: 'Global / Remote',
      skills: Array.from(new Set([...sanaSkillsArray, ...toseeqSkillsArray])),
      teamMembers: [member1, member2],
    };

    onUpdateDeveloperProfile(updatedProfile);
    onShowToast('Engineering Team Profiles (Sanaullah & Khawaja Touseeq) updated and synced successfully!');
  };

  const applyServerConfig = (incomingConfig: ParserEngineConfig) => {
    setConfig(incomingConfig);
    if (incomingConfig.systemMode) {
      setSystemMode(incomingConfig.systemMode);
    }
    if (typeof incomingConfig.minMatchThreshold === 'number') {
      setThresholdDraft(incomingConfig.minMatchThreshold);
    }
    if (typeof incomingConfig.autoFallbackEnabled === 'boolean') {
      setAutoFallbackDraft(incomingConfig.autoFallbackEnabled);
    }
    if (Array.isArray(incomingConfig.hiddenAdminTabs)) {
      setHiddenTabs(incomingConfig.hiddenAdminTabs);
    }
  };

  const fetchAdminConfig = async (signal?: AbortSignal, attempt = 0): Promise<void> => {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      return;
    }
    try {
      const res = await fetch('/api/admin/config', {
        cache: 'no-store',
        signal,
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        throw new Error('Non-JSON config response');
      }
      const data = await res.json();
      if (data.success && data.config) {
        applyServerConfig(data.config);
      }
      if (typeof data.mongodbAtlasConnected === 'boolean') {
        setMongoHealthy(data.mongodbAtlasConnected);
      }
    } catch (err: any) {
      if (err?.name === 'AbortError' || signal?.aborted) {
        return;
      }
      if (attempt < 1) {
        await new Promise((resolve) => window.setTimeout(resolve, 1200));
        if (!signal?.aborted) {
          return fetchAdminConfig(signal, attempt + 1);
        }
        return;
      }
      console.warn('Admin config sync notice (retrying on next tick):', err?.message || err);
    }
  };

  // Real-time multi-client synchronization (initial fetch + SSE + 5s polling + window focus/online)
  useEffect(() => {
    const controller = new AbortController();
    fetchAdminConfig(controller.signal);

    let eventSource: EventSource | null = null;
    try {
      eventSource = new EventSource('/api/admin/config/stream');
      eventSource.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data);
          if (payload?.config) {
            applyServerConfig(payload.config);
          }
        } catch {
          // ignore malformed SSE heartbeat
        }
      };
      eventSource.onerror = () => {
        // SSE auto-reconnects or polling keeps state synced
      };
    } catch {
      // fallback to polling only
    }

    const pollInterval = window.setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      fetchAdminConfig(controller.signal);
    }, 5000);

    const onWindowFocusOrOnline = () => {
      fetchAdminConfig(controller.signal);
    };
    window.addEventListener('focus', onWindowFocusOrOnline);
    window.addEventListener('online', onWindowFocusOrOnline);

    return () => {
      controller.abort();
      if (eventSource) eventSource.close();
      window.clearInterval(pollInterval);
      window.removeEventListener('focus', onWindowFocusOrOnline);
      window.removeEventListener('online', onWindowFocusOrOnline);
    };
  }, []);

  // Automatically switch away from any tab that gets hidden in real time
  useEffect(() => {
    if (hiddenTabs.includes(activeTab)) {
      const firstVisible = ADMIN_PAGE_DEFINITIONS.find(
        (item) => item.id !== 'python-lab' && !hiddenTabs.includes(item.id)
      );
      if (firstVisible) {
        setActiveTab(firstVisible.id as AdminTabId);
      }
    }
  }, [hiddenTabs, activeTab]);

  const handleTogglePageVisibility = async (pageId: AdminControllablePageId) => {
    const nextHiddenTabs = hiddenTabs.includes(pageId)
      ? hiddenTabs.filter((id) => id !== pageId)
      : [...hiddenTabs, pageId];

    setHiddenTabs(nextHiddenTabs);
    setIsSavingVisibility(true);
    try {
      const res = await fetch('/api/admin/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ hiddenAdminTabs: nextHiddenTabs }),
      });
      const data = await res.json();
      if (data.success && data.config) {
        applyServerConfig(data.config);
        const targetLabel = ADMIN_PAGE_DEFINITIONS.find((p) => p.id === pageId)?.label || pageId;
        onShowToast(
          nextHiddenTabs.includes(pageId)
            ? `"${targetLabel}" hidden across all sessions.`
            : `"${targetLabel}" is now visible across all sessions.`
        );
      }
    } catch {
      onShowToast('Failed to sync page visibility to database.');
    } finally {
      setIsSavingVisibility(false);
    }
  };

  const handleSetVisibilityPreset = async (nextHiddenTabs: string[], label: string) => {
    setHiddenTabs(nextHiddenTabs);
    setIsSavingVisibility(true);
    try {
      const res = await fetch('/api/admin/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ hiddenAdminTabs: nextHiddenTabs }),
      });
      const data = await res.json();
      if (data.success && data.config) {
        applyServerConfig(data.config);
        onShowToast(label);
      }
    } catch {
      onShowToast('Failed to update page visibility preset.');
    } finally {
      setIsSavingVisibility(false);
    }
  };

  const handleSaveSettingsParams = async () => {
    setIsSavingParams(true);
    try {
      const res = await fetch('/api/admin/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          minMatchThreshold: Number(thresholdDraft),
          autoFallbackEnabled: autoFallbackDraft,
        }),
      });
      const data = await res.json();
      if (data.success && data.config) {
        applyServerConfig(data.config);
        onShowToast(`Global system settings saved (Match Guard ≥ ${data.config.minMatchThreshold}%).`);
        fetchLiveTelemetry();
      }
    } catch {
      onShowToast('Failed to save system parameters.');
    } finally {
      setIsSavingParams(false);
    }
  };

  // Compute live Match Guard preview stats directly against active jobs & candidates
  const liveMatchGuardPreview = useMemo(() => {
    const activeJobs = (effectiveJobs || []).filter((j) => j.status !== 'Closed');
    const poolJobs = activeJobs.length > 0 ? activeJobs : (effectiveJobs || []);
    const candPool = effectiveCandidates || [];
    if (poolJobs.length === 0 || candPool.length === 0) {
      return { qualifyingCount: 0, totalCount: candPool.length, qualificationPct: 0 };
    }
    let qualifyingCount = 0;
    candPool.forEach((c: any) => {
      let best = 0;
      poolJobs.forEach((j) => {
        const s = calculateCandidateMatchScore(c, j);
        if (s > best) best = s;
      });
      if (best >= thresholdDraft) qualifyingCount += 1;
    });
    return {
      qualifyingCount,
      totalCount: candPool.length,
      qualificationPct: candPool.length > 0 ? Math.round((qualifyingCount / candPool.length) * 100) : 0,
    };
  }, [effectiveJobs, effectiveCandidates, thresholdDraft]);

  const handleToggleSystemMode = async (targetMode: 'demo' | 'production') => {
    setIsSwitchingMode(true);
    try {
      const res = await fetch('/api/admin/system-mode', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: targetMode }),
      });
      const data = await res.json();
      if (data.success) {
        setSystemMode(data.systemMode);
        localStorage.setItem('auraats_system_mode', data.systemMode);
        onShowToast(`System Environment successfully converted to ${targetMode.toUpperCase()} MODE!`);
      }
    } catch (err) {
      onShowToast('Failed to update system deployment mode.');
    } finally {
      setIsSwitchingMode(false);
    }
  };

  const handlePurgeDemoData = async () => {
    setConfirmPurgeDemo(false);
    try {
      const res = await fetch('/api/admin/purge-demo-data', { method: 'POST' });
      const data = await res.json();
      onShowToast(data.message || 'Demo sandbox data cleared successfully!');
      fetchDbStats();
    } catch (err) {
      onShowToast('Failed to purge demo data.');
    }
  };

  const handleSelectEngine = async (engine: ParserEngineType | 'auto') => {
    setUpdatingEngine(true);
    try {
      const res = await fetch('/api/admin/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ activeEngine: engine }),
      });
      const data = await res.json();
      if (data.success) {
        applyServerConfig(data.config);
        onShowToast(`Active Parser Engine changed to: "${formatSafeEngineBadge(engine)}" Engine`);
      }
    } catch (err) {
      onShowToast('Failed to update parser engine settings.');
    } finally {
      setUpdatingEngine(false);
    }
  };

  const handleRunBenchmark = async () => {
    if (!benchmarkText.trim()) return;
    setIsRunningBenchmark(true);
    setBenchmarkResults(null);
    try {
      const [benchData, v3Data] = await Promise.all([
        fetch('/api/admin/test-all-engines', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ resumeText: benchmarkText, fileName: 'benchmark_sample.pdf' }),
        }).then((r) => r.json()),
        fetch('/api/ml/parse-v3', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ rawText: benchmarkText, fileName: 'benchmark_sample.pdf', forceSandbox: true }),
        })
          .then((r) => r.json())
          .catch(() => null),
      ]);

      if (benchData?.success && Array.isArray(benchData.results)) {
        const filtered: EngineBenchmarkResult[] = benchData.results.filter(
          (r: EngineBenchmarkResult) => r.engine !== 'gemini' && r.engine !== 'grok'
        );

        if (v3Data?.parsed) {
          const v3Skills = [
            ...(v3Data.parsed.extractedSkills?.technical || []),
            ...(v3Data.parsed.extractedSkills?.tools || []),
          ];
          filtered.splice(1, 0, {
            engine: 'minilm-v3',
            engineName: 'AuraATS MiniLM V3 Token Classifier (Local ONNX)',
            latencyMs: v3Data.latency?.fullDocumentMs ?? v3Data.latency?.warmInferenceMs ?? 45,
            atsHealthScore: v3Data.parsed.atsHealthScore || 86,
            skillsCount: v3Skills.length,
            extractedSkills: v3Skills,
            parsed: v3Data.parsed,
          });
        }

        setBenchmarkResults(filtered);
        onShowToast('Side-by-side engine benchmark completed successfully!');
      } else {
        onShowToast('Benchmark failed to return engine metrics.');
      }
    } catch (err) {
      onShowToast('Error running multi-engine benchmark test.');
    } finally {
      setIsRunningBenchmark(false);
    }
  };

  const engineDetails = [
    {
      id: 'self' as ParserEngineType,
      name: 'In-House Native AI Engine',
      subtitle: 'Self-built Custom Deterministic & Taxonomy NLP Model',
      badge: 'PROPRIETARY / ZERO API COST',
      badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-300',
      description:
        'Built completely in-house with 200+ tech taxonomy dictionaries, regex section segmenters, contact matchers, work experience timeline parsing, and zero latency overhead.',
      speed: '~110ms',
      cost: '$0.00 / parse',
      icon: Code2,
    },
    {
      id: 'minilm-v3' as ParserEngineType,
      name: 'AuraATS MiniLM V3 Token Classifier',
      subtitle: 'sanaullah7964/AuraATS-Resume-Parser-MiniLM-V3 (V3-A)',
      badge: 'HUGGING FACE ONNX / FALLBACK SAFE',
      badgeColor: 'bg-indigo-100 text-indigo-800 border-indigo-300',
      description:
        '12-layer BertForTokenClassification MiniLM (33,222,555 params, 27 BIO labels across 13 entities). Dev-val (oksomu/resume-ner): 97.08% Strict F1 (FP32, 126.97 MiB) / 96.86% (INT8, 32.28 MiB). Falls back cleanly to Native Self Engine if .onnx weights are absent.',
      speed: '~40ms INT8 / ~47ms FP32',
      cost: '$0.00 / parse',
      icon: Brain,
    },
    {
      id: 'hybrid' as ParserEngineType,
      name: 'SaaS Hybrid Ensemble Engine',
      subtitle: 'Self Native Parser + Multi-Stage Neural Validation',
      badge: 'MAX PRECISION ENSEMBLE',
      badgeColor: 'bg-purple-100 text-purple-800 border-purple-300',
      description:
        'Combines our In-House Self Engine with multi-stage neural validation. Best for high-value enterprise resume screening where maximum extraction accuracy is required.',
      speed: '~450ms',
      cost: 'Hybrid Compute Balance',
      icon: Layers,
    },
  ];

  return (
    <div className="space-y-6 text-slate-900 animate-fade-in">
      
      {/* Top Banner Header */}
      <div className="bg-slate-900 rounded-3xl p-6 sm:p-8 text-white shadow-xs relative overflow-hidden border border-slate-800">
        <div className="absolute top-0 right-0 p-8 opacity-5 pointer-events-none">
          <ShieldCheck className="w-64 h-64 text-white" />
        </div>

        {/* Discreet Hidden Admin Settings Trigger (Left-Bottom) */}
        <button
          type="button"
          onClick={() => setIsSettingsOpen(true)}
          aria-label="Admin System Settings"
          title="System Settings"
          className="absolute bottom-2.5 left-2.5 z-20 w-7 h-7 rounded-lg flex items-center justify-center text-slate-700/60 hover:text-slate-100 hover:bg-slate-800/90 transition-all duration-200 focus:outline-none"
        >
          <Settings className="w-4 h-4" />
        </button>

        <div className="relative z-10 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center space-x-3">
              <div className="p-2.5 bg-slate-800 border border-slate-700 rounded-2xl">
                <ShieldCheck className="w-6 h-6 text-blue-400" />
              </div>
              <div>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-slate-800 text-slate-300 border border-slate-700 font-mono">
                  SaaS Systems Control Center
                </span>
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight mt-0.5">
                  Aura<span className="text-blue-400">ATS</span> SaaS Systems &amp; Engine Control
                </h1>
              </div>
            </div>

            <div className="flex items-center space-x-2 bg-slate-800/90 px-4 py-2 rounded-2xl border border-slate-700 text-xs font-mono">
              <Lock className="w-4 h-4 text-emerald-400" />
              <span>Auth User: <strong className="text-emerald-400">sanaullah786shah92</strong></span>
            </div>
          </div>

          <p className="text-xs sm:text-sm text-slate-300 max-w-3xl leading-relaxed">
            Manage global ATS parameters, configure the default active resume parsing engine (invisible to candidates &amp; recruiters), and run multi-engine benchmarks and ML trajectory analysis.
          </p>

          <div className="pt-2 flex flex-wrap items-center gap-3 text-xs">
            <div className="px-3 py-1.5 bg-slate-800/90 rounded-xl border border-slate-700 flex items-center space-x-2">
              <Globe className="w-4 h-4 text-emerald-400" />
              <span>Mode: <strong className={`font-mono uppercase ${systemMode === 'production' ? 'text-emerald-400 font-extrabold' : 'text-amber-300'}`}>{systemMode === 'production' ? 'LIVE PRODUCTION' : 'DEMO TESTING'}</strong></span>
            </div>

            {onOpenPythonLab && !hiddenTabs.includes('python-lab') && (
              <button
                type="button"
                onClick={onOpenPythonLab}
                className="px-3.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700 rounded-xl font-bold flex items-center gap-1.5 shadow-xs transition ml-auto"
              >
                <Terminal className="w-3.5 h-3.5 text-amber-300" />
                <span>Python AI Lab &amp; Ablation Suite</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Navigation Tabs - Controlled in Real Time via Hidden Settings */}
      <div className="flex border-b border-slate-200 gap-4 sm:gap-6 text-xs sm:text-sm font-bold overflow-x-auto whitespace-nowrap scrollbar-none pb-1">
        {!hiddenTabs.includes('engines') && (
          <button
            onClick={() => setActiveTab('engines')}
            className={`pb-3 flex items-center space-x-2 transition border-b-2 shrink-0 ${
              activeTab === 'engines'
                ? 'border-slate-900 text-slate-900 font-bold'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            <Cpu className="w-4 h-4 text-blue-600" />
            <span>Parser Engine Selection</span>
          </button>
        )}

        {!hiddenTabs.includes('benchmark') && (
          <button
            onClick={() => setActiveTab('benchmark')}
            className={`pb-3 flex items-center space-x-2 transition border-b-2 shrink-0 ${
              activeTab === 'benchmark'
                ? 'border-slate-900 text-slate-900 font-bold'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            <Zap className="w-4 h-4 text-amber-500" />
            <span>Engine Benchmark Lab</span>
          </button>
        )}

        {!hiddenTabs.includes('market-prediction') && (
          <button
            onClick={() => setActiveTab('market-prediction')}
            className={`pb-3 flex items-center space-x-2 transition border-b-2 shrink-0 ${
              activeTab === 'market-prediction'
                ? 'border-slate-900 text-slate-900 font-bold'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            <TrendingUp className="w-4 h-4 text-emerald-600" />
            <span>Market Prediction Engine</span>
          </button>
        )}

        {!hiddenTabs.includes('linear-regression') && (
          <button
            onClick={() => setActiveTab('linear-regression')}
            className={`pb-3 flex items-center space-x-2 transition border-b-2 shrink-0 ${
              activeTab === 'linear-regression'
                ? 'border-slate-900 text-slate-900 font-bold'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            <Sigma className="w-4 h-4 text-blue-600" />
            <span>Linear Regression ML Lab</span>
          </button>
        )}

        {!hiddenTabs.includes('telemetry') && (
          <button
            onClick={() => setActiveTab('telemetry')}
            className={`pb-3 flex items-center space-x-2 transition border-b-2 shrink-0 ${
              activeTab === 'telemetry'
                ? 'border-slate-900 text-slate-900 font-bold'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            <BarChart3 className="w-4 h-4 text-slate-700" />
            <span>Platform Telemetry &amp; System Config</span>
          </button>
        )}

        {!hiddenTabs.includes('users') && (
          <button
            onClick={() => setActiveTab('users')}
            className={`pb-3 flex items-center space-x-2 transition border-b-2 shrink-0 ${
              activeTab === 'users'
                ? 'border-slate-900 text-slate-900 font-bold'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            <Users className="w-4 h-4 text-slate-700" />
            <span>User Accounts &amp; Roles</span>
          </button>
        )}

        {!hiddenTabs.includes('maintenance') && (
          <button
            onClick={() => setActiveTab('maintenance')}
            className={`pb-3 flex items-center space-x-2 transition border-b-2 shrink-0 ${
              activeTab === 'maintenance'
                ? 'border-slate-900 text-slate-900 font-bold'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            <Database className="w-4 h-4 text-slate-700" />
            <span>DB Maintenance &amp; Backup</span>
          </button>
        )}

        {!hiddenTabs.includes('audit') && (
          <button
            onClick={() => setActiveTab('audit')}
            className={`pb-3 flex items-center space-x-2 transition border-b-2 shrink-0 ${
              activeTab === 'audit'
                ? 'border-slate-900 text-slate-900 font-bold'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            <Activity className="w-4 h-4 text-slate-700" />
            <span>System Audit Log</span>
          </button>
        )}

        {!hiddenTabs.includes('developer') && (
          <button
            onClick={() => setActiveTab('developer')}
            className={`pb-3 flex items-center space-x-2 transition border-b-2 shrink-0 ${
              activeTab === 'developer'
                ? 'border-slate-900 text-slate-900 font-bold'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            <UserIcon className="w-4 h-4 text-blue-600" />
            <span>Core Engineering Team</span>
          </button>
        )}

        {!hiddenTabs.includes('ml-diagnostics') && (
          <button
            onClick={() => setActiveTab('ml-diagnostics')}
            className={`pb-3 flex items-center space-x-2 transition border-b-2 shrink-0 ${
              activeTab === 'ml-diagnostics'
                ? 'border-indigo-600 text-indigo-900 font-bold'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            <Brain className="w-4 h-4 text-indigo-600" />
            <span>Custom ONNX Models</span>
          </button>
        )}

        {onOpenPythonLab && !hiddenTabs.includes('python-lab') && (
          <button
            onClick={onOpenPythonLab}
            className="pb-3 flex items-center space-x-1.5 transition border-b-2 border-amber-600 text-amber-700 hover:text-amber-800 font-bold shrink-0 ml-auto"
            title="Open Research Pipeline, QLoRA & Ablation Suite (Admin Exclusive)"
          >
            <Terminal className="w-4 h-4 text-amber-600" />
            <span>Python AI Lab (Admin Only)</span>
          </button>
        )}
      </div>

      {/* Empty fallback if all workspace tabs were hidden */}
      {hiddenTabs.includes(activeTab) && (
        <div className="p-10 bg-white border border-slate-200 rounded-3xl text-center space-y-2 shadow-xs">
          <Lock className="w-8 h-8 text-slate-400 mx-auto" />
          <h3 className="text-sm font-bold text-slate-800">Workspace Modules Hidden</h3>
          <p className="text-xs text-slate-500">All admin navigation modules are currently hidden by global system policy.</p>
        </div>
      )}

      {/* TAB 1: PARSER ENGINE CONTROLLER */}
      {activeTab === 'engines' && !hiddenTabs.includes('engines') && (
        <div className="space-y-6">
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-between">
            <div className="flex items-center space-x-3 text-xs text-slate-700">
              <ShieldCheck className="w-5 h-5 text-blue-600 shrink-0" />
              <div>
                <strong className="text-slate-900 font-bold block">Invisible SaaS Multi-Engine Routing:</strong>
                <span>
                  Candidates and Recruiters cannot see or change engine settings. All uploads are processed instantly 
                  using the global active engine configured below.
                </span>
              </div>
            </div>

            <span className="px-3 py-1 bg-white border border-slate-200 text-slate-800 font-mono font-bold text-xs rounded-xl shrink-0">
              Active: {formatSafeEngineBadge(config.activeEngine)}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {engineDetails.map((eng) => {
              const Icon = eng.icon;
              const isActive = config.activeEngine === eng.id;

              return (
                <div
                  key={eng.id}
                  className={`p-6 rounded-2xl border transition-all space-y-4 relative ${
                    isActive
                      ? 'bg-white border-2 border-slate-900 shadow-xs ring-2 ring-slate-900/10'
                      : 'bg-white border-slate-200 hover:border-slate-300 shadow-xs'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-center space-x-3">
                      <div
                        className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                          isActive ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        <Icon className="w-6 h-6" />
                      </div>
                      <div>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase font-mono border ${eng.badgeColor}`}
                        >
                          {eng.badge}
                        </span>
                        <h3 className="font-bold text-slate-900 text-base mt-1">{eng.name}</h3>
                        <p className="text-xs text-slate-500">{eng.subtitle}</p>
                      </div>
                    </div>

                    {isActive && (
                      <span className="flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Active Default</span>
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-slate-600 leading-relaxed">{eng.description}</p>

                  <div className="grid grid-cols-2 gap-2 text-[11px] bg-slate-50 p-3 rounded-xl border border-slate-200 font-mono">
                    <div>
                      <span className="text-slate-500 block">Avg Latency:</span>
                      <span className="font-bold text-slate-800">{eng.speed}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Pricing / Usage:</span>
                      <span className="font-bold text-slate-800">{eng.cost}</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={isActive || updatingEngine}
                    onClick={() => handleSelectEngine(eng.id)}
                    className={`w-full py-2.5 rounded-xl font-bold text-xs transition flex items-center justify-center gap-2 ${
                      isActive
                        ? 'bg-slate-100 text-slate-400 cursor-default border border-slate-200'
                        : 'bg-slate-900 hover:bg-slate-800 text-white shadow-xs'
                    }`}
                  >
                    {isActive ? (
                      <span>Current System Default Engine</span>
                    ) : (
                      <>
                        <Zap className="w-4 h-4 text-amber-400" />
                        <span>Set as Global Parsing Engine</span>
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: LIVE MULTI-ENGINE BENCHMARK LAB */}
      {activeTab === 'benchmark' && !hiddenTabs.includes('benchmark') && (
        <div className="space-y-6">
          <div className="p-5 bg-white border border-slate-200 rounded-2xl shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                  <Zap className="w-5 h-5 text-indigo-600" />
                  <span>Comparative Resume Parser Benchmark Lab</span>
                </h3>
                <p className="text-xs text-slate-500">
                  Paste resume text below and execute native &amp; neural parser engines simultaneously to compare latency, skill extraction, and ATS health scores.
                </p>
              </div>

              <button
                type="button"
                disabled={isRunningBenchmark}
                onClick={handleRunBenchmark}
                className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-md flex items-center gap-2 shrink-0 transition"
              >
                {isRunningBenchmark ? (
                  <>
                    <Activity className="w-4 h-4 animate-spin text-indigo-200" />
                    <span>Running Benchmark...</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 fill-white" />
                    <span>Run Comparative Benchmark</span>
                  </>
                )}
              </button>
            </div>

            <div>
              <textarea
                rows={7}
                value={benchmarkText}
                onChange={(e) => setBenchmarkText(e.target.value)}
                placeholder="Paste raw resume text here to benchmark..."
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs font-mono text-slate-800 focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          {/* Benchmark Results Display */}
          {benchmarkResults && (
            <div className="space-y-4">
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-indigo-600" />
                <span>Side-by-Side Engine Performance Comparison</span>
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {benchmarkResults
                  .filter((res) => res.engine !== 'gemini' && res.engine !== 'grok')
                  .map((res) => (
                  <div
                    key={res.engine}
                    className="p-4 bg-white border border-slate-200 rounded-2xl shadow-sm space-y-3 font-sans text-xs"
                  >
                    <div className="border-b border-slate-100 pb-2">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold font-mono bg-indigo-50 text-indigo-700 border border-indigo-200 uppercase">
                        {res.engine}
                      </span>
                      <h4 className="font-bold text-slate-900 text-sm mt-1">{res.engineName}</h4>
                    </div>

                    <div className="grid grid-cols-2 gap-2 font-mono">
                      <div className="p-2 bg-slate-50 rounded-lg border border-slate-100">
                        <span className="text-[10px] text-slate-500 block">Latency</span>
                        <span className="font-bold text-emerald-600 text-sm">{res.latencyMs} ms</span>
                      </div>
                      <div className="p-2 bg-slate-50 rounded-lg border border-slate-100">
                        <span className="text-[10px] text-slate-500 block">ATS Score</span>
                        <span className="font-bold text-indigo-600 text-sm">{res.atsHealthScore}/100</span>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <span className="font-semibold text-slate-700 text-[11px] block">
                        Name & Contact Extracted:
                      </span>
                      <div className="p-2 bg-slate-50 rounded-lg text-slate-800 font-medium text-[11px]">
                        <div>{res.parsed.fullName}</div>
                        <div className="text-[10px] text-slate-500">{res.parsed.email}</div>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <span className="font-semibold text-slate-700 text-[11px] block">
                        Extracted Skills ({res.skillsCount}):
                      </span>
                      <div className="flex flex-wrap gap-1 max-h-24 overflow-y-auto">
                        {res.extractedSkills.map((s, idx) => (
                          <span
                            key={idx}
                            className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded text-[10px] font-medium"
                          >
                            {s}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB: MARKET PREDICTION & HIRING TRAJECTORY ENGINE */}
      {activeTab === 'market-prediction' && !hiddenTabs.includes('market-prediction') && (
        <MarketPredictionEngine
          jobs={effectiveJobs}
          candidates={effectiveCandidates}
          applications={effectiveApplications}
          minMatchThreshold={config.minMatchThreshold}
          onRefreshData={refreshLivePlatformData}
          isRefreshingData={isRefreshingLiveData}
          onShowToast={onShowToast}
        />
      )}

      {/* TAB: LINEAR REGRESSION ML MODEL LAB */}
      {activeTab === 'linear-regression' && !hiddenTabs.includes('linear-regression') && (
        <LinearRegressionLab
          jobs={effectiveJobs}
          candidates={effectiveCandidates}
          applications={effectiveApplications}
          onRefreshData={refreshLivePlatformData}
          isRefreshingData={isRefreshingLiveData}
          onShowToast={onShowToast}
        />
      )}

      {/* TAB 3: PLATFORM TELEMETRY & LIVE SYSTEM CONFIG */}
      {activeTab === 'telemetry' && !hiddenTabs.includes('telemetry') && (() => {
        const usersByRole = telemetryData?.usersByRole || {
          total: dbUsers.length,
          student: 0,
          recruiter: 0,
          institution: 0,
          admin: 0,
        };
        const jobsSummary = telemetryData?.jobsSummary || {
          total: effectiveJobs.length,
          active: effectiveJobs.filter((j) => j.status !== 'Closed').length,
          closed: effectiveJobs.filter((j) => j.status === 'Closed').length,
          withEmbeddings: effectiveJobs.filter((j) => Array.isArray(j.vectorEmbedding) && j.vectorEmbedding.length === 384).length,
          withSalary: effectiveJobs.filter((j) => Boolean(j.salaryRange)).length,
          avgMinExperience: 0,
        };
        const candsSummary = telemetryData?.candidatesSummary || {
          total: effectiveCandidates.length,
          withParsedResume: effectiveCandidates.filter((c: any) => Boolean(c?.resume || c?.parsedResume)).length,
          withVectorEmbedding: effectiveCandidates.filter((c: any) => Array.isArray(c?.vectorEmbedding) && c.vectorEmbedding.length === 384).length,
          openToWork: effectiveCandidates.length,
          alreadyWorking: 0,
          avgAtsHealthScore: 0,
        };
        const appsSummary = telemetryData?.applicationsSummary || {
          total: effectiveApplications.length,
          avgMatchScore: effectiveApplications.length > 0
            ? Math.round(effectiveApplications.reduce((s, a) => s + (a.matchScoreAtApplication || 0), 0) / effectiveApplications.length)
            : 0,
          byStatus: {
            Applied: effectiveApplications.filter((a) => a.status === 'Applied').length,
            'Under Review': effectiveApplications.filter((a) => a.status === 'Under Review').length,
            Shortlisted: effectiveApplications.filter((a) => a.status === 'Shortlisted').length,
            'Interview Scheduled': effectiveApplications.filter((a) => a.status === 'Interview Scheduled').length,
            Offered: effectiveApplications.filter((a) => a.status === 'Offered').length,
            Pass: effectiveApplications.filter((a) => a.status === 'Pass').length,
          },
        };
        const parserDist = telemetryData?.parserDistribution || {
          nativeSelf: config.engineStats.selfCount || 0,
          minilmV3: config.engineStats.minilmV3Count || 0,
          hybridEnsemble: config.engineStats.hybridCount || 0,
          adaptiveNeural: (config.engineStats.geminiCount || 0) + (config.engineStats.grokCount || 0),
          avgLatencyMs: config.engineStats.avgLatencyMs || 0,
          totalParsedResumes: config.totalParsedResumes || 0,
        };
        const runtime = telemetryData?.runtime;
        const mlModels = runtime?.mlModels;
        const totalParserRuns = Math.max(
          1,
          (parserDist.nativeSelf || 0) +
            (parserDist.minilmV3 || 0) +
            (parserDist.hybridEnsemble || 0) +
            (parserDist.adaptiveNeural || 0)
        );
        const pctShare = (val: number) => Math.round((val / totalParserRuns) * 100);
        const funnelStages: Array<{ label: string; count: number; color: string }> = [
          { label: 'Applied', count: appsSummary.byStatus?.Applied || 0, color: 'bg-slate-600' },
          { label: 'Under Review', count: appsSummary.byStatus?.['Under Review'] || 0, color: 'bg-blue-600' },
          { label: 'Shortlisted', count: appsSummary.byStatus?.Shortlisted || 0, color: 'bg-indigo-600' },
          { label: 'Interview Scheduled', count: appsSummary.byStatus?.['Interview Scheduled'] || 0, color: 'bg-purple-600' },
          { label: 'Offered', count: appsSummary.byStatus?.Offered || 0, color: 'bg-emerald-600' },
          { label: 'Pass', count: appsSummary.byStatus?.Pass || 0, color: 'bg-rose-500' },
        ];
        const maxStageCount = Math.max(1, ...funnelStages.map((s) => s.count));
        const vectorJobPct = jobsSummary.total > 0 ? Math.round((jobsSummary.withEmbeddings / jobsSummary.total) * 100) : 0;
        const vectorCandPct = candsSummary.total > 0 ? Math.round((candsSummary.withVectorEmbedding / candsSummary.total) * 100) : 0;

        const formatUptime = (secs?: number) => {
          if (!secs && secs !== 0) return '—';
          const h = Math.floor(secs / 3600);
          const m = Math.floor((secs % 3600) / 60);
          const s = secs % 60;
          return h > 0 ? `${h}h ${m}m` : m > 0 ? `${m}m ${s}s` : `${s}s`;
        };

        return (
          <div className="space-y-6">
            {/* Operational Header Bar */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold border ${
                    mongoHealthy
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-amber-50 text-amber-700 border-amber-200'
                  }`}>
                    {mongoHealthy ? '● MONGODB ATLAS CONNECTED' : '▲ IN-MEMORY RUNTIME STORE'}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-slate-100 text-slate-700 border border-slate-200">
                    MODE: {systemMode.toUpperCase()}
                  </span>
                  {runtime && (
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                      UPTIME: {formatUptime(runtime.uptimeSeconds)} • HEAP: {runtime.heapUsedMb} MB
                    </span>
                  )}
                </div>
                <h2 className="text-lg font-extrabold text-slate-900">
                  Live Platform Telemetry &amp; Global System Configuration
                </h2>
                <p className="text-xs text-slate-500">
                  Real-time health metrics queried from your live database collections paired with active ATS enforcement &amp; routing controls.
                </p>
              </div>

              <button
                type="button"
                onClick={() => refreshLivePlatformData()}
                disabled={isLoadingTelemetry || isRefreshingLiveData}
                className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white font-bold text-xs rounded-xl flex items-center gap-2 shrink-0 transition shadow-xs"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isLoadingTelemetry || isRefreshingLiveData ? 'animate-spin text-emerald-400' : 'text-emerald-400'}`} />
                <span>{isLoadingTelemetry || isRefreshingLiveData ? 'Syncing Telemetry...' : 'Refresh Live Telemetry'}</span>
              </button>
            </div>

            {/* 6 Live System KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="p-5 bg-white border border-slate-200 rounded-2xl shadow-sm space-y-2">
                <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
                  <span className="flex items-center gap-1.5"><Users className="w-4 h-4 text-indigo-600" /> Indexed Candidate Pool</span>
                  <span className="font-mono text-[10px] text-indigo-600 font-bold">{vectorCandPct}% 384-d Vectors</span>
                </div>
                <div className="text-2xl font-extrabold text-slate-900 font-mono">{candsSummary.total}</div>
                <p className="text-[11px] text-slate-500">
                  {candsSummary.withParsedResume} resumes parsed • Avg ATS Health: <strong>{candsSummary.avgAtsHealthScore || '—'}/100</strong> • {candsSummary.openToWork} open to work
                </p>
              </div>

              <div className="p-5 bg-white border border-slate-200 rounded-2xl shadow-sm space-y-2">
                <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
                  <span className="flex items-center gap-1.5"><Briefcase className="w-4 h-4 text-blue-600" /> Live Job Requisitions</span>
                  <span className="font-mono text-[10px] text-blue-600 font-bold">{vectorJobPct}% 384-d Vectors</span>
                </div>
                <div className="text-2xl font-extrabold text-slate-900 font-mono">
                  {jobsSummary.active} <span className="text-xs font-medium text-slate-500">Active / {jobsSummary.total} Total</span>
                </div>
                <p className="text-[11px] text-slate-500">
                  {jobsSummary.withSalary} with compensation listed • Avg req exp: <strong>{jobsSummary.avgMinExperience} yrs</strong>
                </p>
              </div>

              <div className="p-5 bg-white border border-slate-200 rounded-2xl shadow-sm space-y-2">
                <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
                  <span className="flex items-center gap-1.5"><FileText className="w-4 h-4 text-purple-600" /> Applications &amp; Avg Match</span>
                  <span className="font-mono text-[10px] text-purple-600 font-bold">{appsSummary.avgMatchScore}% Avg Match</span>
                </div>
                <div className="text-2xl font-extrabold text-slate-900 font-mono">{appsSummary.total}</div>
                <p className="text-[11px] text-slate-500">
                  {appsSummary.byStatus?.['Interview Scheduled'] || 0} interviews scheduled • {appsSummary.byStatus?.Offered || 0} offers issued
                </p>
              </div>

              <div className="p-5 bg-white border border-slate-200 rounded-2xl shadow-sm space-y-2">
                <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
                  <span className="flex items-center gap-1.5"><ShieldCheck className="w-4 h-4 text-emerald-600" /> Match Guard Policy (≥{config.minMatchThreshold}%)</span>
                  <span className="font-mono text-[10px] text-emerald-600 font-bold">ENFORCED</span>
                </div>
                <div className="text-2xl font-extrabold text-emerald-600 font-mono">
                  {liveMatchGuardPreview.qualificationPct}% <span className="text-xs font-medium text-slate-500">Pool Pass Rate</span>
                </div>
                <p className="text-[11px] text-slate-500">
                  {liveMatchGuardPreview.qualifyingCount} of {liveMatchGuardPreview.totalCount} candidates currently clear ≥{thresholdDraft}% on ≥1 job.
                </p>
              </div>

              <div className="p-5 bg-white border border-slate-200 rounded-2xl shadow-sm space-y-2">
                <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
                  <span className="flex items-center gap-1.5"><UserIcon className="w-4 h-4 text-amber-600" /> Registered Accounts</span>
                  <span className="font-mono text-[10px] text-slate-500">RBAC Directory</span>
                </div>
                <div className="text-2xl font-extrabold text-slate-900 font-mono">{usersByRole.total}</div>
                <p className="text-[11px] text-slate-500">
                  {usersByRole.student} Students • {usersByRole.recruiter} Recruiters • {usersByRole.institution} Institutions • {usersByRole.admin} Admins
                </p>
              </div>

              <div className="p-5 bg-white border border-slate-200 rounded-2xl shadow-sm space-y-2">
                <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
                  <span className="flex items-center gap-1.5"><Brain className="w-4 h-4 text-indigo-600" /> Local ONNX ML Runtime</span>
                  <span className="font-mono text-[10px] text-indigo-600 font-bold">{runtime?.nodeVersion || 'Node'}</span>
                </div>
                <div className="text-sm font-extrabold text-slate-900 font-mono pt-1">
                  Parser V3: {mlModels?.parserV3?.onnxWeightsPresent ? `ONNX (${mlModels.parserV3.precision?.toUpperCase() || 'FP32'})` : 'Native Fallback'} • Embed V1: {mlModels?.semanticV1?.onnxWeightsPresent ? `ONNX (${mlModels.semanticV1.precision?.toUpperCase() || 'FP32'})` : 'Harmonic 384d'}
                </div>
                <p className="text-[11px] text-slate-500">
                  DB: <strong>{runtime?.mongodbDatabase || 'auraats'}</strong> • Media: <strong>{runtime?.cloudinaryCloudName || 'dvuy2z4ka'}</strong>
                </p>
              </div>
            </div>

            {/* Middle 2-Col Analytics: Real Application Funnel + Parser Engine Usage */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="p-6 bg-white border border-slate-200 rounded-2xl shadow-sm space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                    <BarChart3 className="w-5 h-5 text-indigo-600" />
                    <span>Live Application Hiring Funnel ({appsSummary.total} Total)</span>
                  </h3>
                  <span className="text-[11px] font-mono text-slate-500">Real MongoDB Counts</span>
                </div>

                <div className="space-y-3 text-xs font-medium">
                  {funnelStages.map((stage) => {
                    const widthPct = appsSummary.total > 0 ? Math.round((stage.count / maxStageCount) * 100) : 0;
                    const sharePct = appsSummary.total > 0 ? Math.round((stage.count / appsSummary.total) * 100) : 0;
                    return (
                      <div key={stage.label}>
                        <div className="flex justify-between text-slate-700 mb-1">
                          <span>{stage.label}</span>
                          <span className="font-mono font-bold text-slate-900">
                            {stage.count} <span className="text-slate-400 font-normal">({sharePct}%)</span>
                          </span>
                        </div>
                        <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                          <div className={`${stage.color} h-2 rounded-full transition-all`} style={{ width: `${Math.max(stage.count > 0 ? 4 : 0, widthPct)}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="p-6 bg-white border border-slate-200 rounded-2xl shadow-sm space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                    <Activity className="w-5 h-5 text-emerald-600" />
                    <span>Parser Engine Telemetry ({parserDist.totalParsedResumes} Resumes)</span>
                  </h3>
                  <span className="text-[11px] font-mono text-slate-500 flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-slate-400" /> Avg {parserDist.avgLatencyMs}ms
                  </span>
                </div>

                <div className="space-y-3 text-xs font-medium">
                  <div>
                    <div className="flex justify-between text-slate-700 mb-1">
                      <span>In-House Native Self Engine ({parserDist.nativeSelf} parses)</span>
                      <span className="font-bold text-emerald-600">{pctShare(parserDist.nativeSelf)}%</span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-2">
                      <div className="bg-emerald-500 h-2 rounded-full transition-all" style={{ width: `${pctShare(parserDist.nativeSelf)}%` }} />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-slate-700 mb-1">
                      <span>Adaptive Neural Auto Router ({parserDist.adaptiveNeural} parses)</span>
                      <span className="font-bold text-blue-600">{pctShare(parserDist.adaptiveNeural)}%</span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-2">
                      <div className="bg-blue-600 h-2 rounded-full transition-all" style={{ width: `${pctShare(parserDist.adaptiveNeural)}%` }} />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-slate-700 mb-1">
                      <span>AuraATS MiniLM V3 ONNX ({parserDist.minilmV3} parses)</span>
                      <span className="font-bold text-teal-600">{pctShare(parserDist.minilmV3)}%</span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-2">
                      <div className="bg-teal-600 h-2 rounded-full transition-all" style={{ width: `${pctShare(parserDist.minilmV3)}%` }} />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-slate-700 mb-1">
                      <span>Hybrid Ensemble ({parserDist.hybridEnsemble} parses)</span>
                      <span className="font-bold text-purple-600">{pctShare(parserDist.hybridEnsemble)}%</span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-2">
                      <div className="bg-purple-600 h-2 rounded-full transition-all" style={{ width: `${pctShare(parserDist.hybridEnsemble)}%` }} />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Live Global System Configuration Panel (Persists to MongoDB + SSE Broadcast) */}
            <div className="p-6 bg-white border border-slate-200 rounded-2xl shadow-sm space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                    <SlidersHorizontal className="w-5 h-5 text-indigo-600" />
                    <span>Live System Configuration Controls (MongoDB + Real-Time Sync)</span>
                  </h3>
                  <p className="text-xs text-slate-500">
                    Changes saved here immediately enforce across Student job applications, Recruiter matching, and all active sessions.
                  </p>
                </div>

                <button
                  type="button"
                  disabled={isSavingParams}
                  onClick={handleSaveSettingsParams}
                  className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold text-xs rounded-xl flex items-center gap-2 shadow-sm shrink-0 transition"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{isSavingParams ? 'Saving to MongoDB...' : 'Save Live System Config'}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-xs">
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <label className="font-bold text-slate-800">Match Guard Minimum Threshold</label>
                    <span className="font-mono font-black text-sm text-indigo-700 bg-indigo-100 px-2 py-0.5 rounded-lg">
                      ≥ {thresholdDraft}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={50}
                    max={95}
                    step={5}
                    value={thresholdDraft}
                    onChange={(e) => setThresholdDraft(Number(e.target.value))}
                    className="w-full accent-indigo-600 cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] font-mono text-slate-400">
                    <span>50% (Permissive)</span>
                    <span>80% (Default)</span>
                    <span>95% (Strict)</span>
                  </div>
                  <p className="text-[11px] text-slate-600 pt-1 border-t border-slate-200">
                    Live Impact: <strong>{liveMatchGuardPreview.qualifyingCount}/{liveMatchGuardPreview.totalCount}</strong> candidates ({liveMatchGuardPreview.qualificationPct}%) qualify at ≥{thresholdDraft}%.
                  </p>
                </div>

                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <label className="font-bold text-slate-800">Auto-Fallback Resilience</label>
                    <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border ${
                      autoFallbackDraft
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-slate-100 text-slate-600 border-slate-200'
                    }`}>
                      {autoFallbackDraft ? 'ENABLED' : 'DISABLED'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAutoFallbackDraft((prev) => !prev)}
                    className={`w-full py-2.5 rounded-xl font-bold text-xs border transition ${
                      autoFallbackDraft
                        ? 'bg-emerald-600 text-white border-emerald-600 hover:bg-emerald-700'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                    }`}
                  >
                    {autoFallbackDraft ? 'Auto-Fallback Active (Click to Disable)' : 'Auto-Fallback Off (Click to Enable)'}
                  </button>
                  <p className="text-[11px] text-slate-500">
                    Automatically routes to the In-House Native Self Engine if neural inference times out or ONNX weights are absent.
                  </p>
                </div>

                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <label className="font-bold text-slate-800">Active Global Parser Engine</label>
                    <span className="text-[10px] font-mono font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                      {formatSafeEngineBadge(config.activeEngine)}
                    </span>
                  </div>
                  <select
                    value={['self', 'minilm-v3', 'hybrid', 'auto'].includes(config.activeEngine) ? config.activeEngine : 'auto'}
                    onChange={(e) => handleSelectEngine(e.target.value as ParserEngineType | 'auto')}
                    disabled={updatingEngine}
                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-bold text-slate-800 focus:outline-none focus:border-indigo-500"
                  >
                    <option value="auto">Adaptive Neural Auto Router</option>
                    <option value="self">In-House Native Self Engine</option>
                    <option value="minilm-v3">AuraATS MiniLM V3 (Local ONNX)</option>
                    <option value="hybrid">SaaS Hybrid Ensemble Engine</option>
                  </select>
                  <p className="text-[11px] text-slate-500">
                    Active system mode: <strong className="uppercase">{systemMode}</strong> • Updates immediately in MongoDB.
                  </p>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* TAB: USER ACCOUNTS & ROLE MANAGEMENT */}
      {activeTab === 'users' && !hiddenTabs.includes('users') && (() => {
        const computedCounts = usersMeta?.roleCounts || {
          total: dbUsers.length,
          student: dbUsers.filter((u) => (u.role || '').toLowerCase() === 'student').length,
          recruiter: dbUsers.filter((u) => (u.role || '').toLowerCase() === 'recruiter').length,
          institution: dbUsers.filter((u) => (u.role || '').toLowerCase() === 'institution').length,
          admin: dbUsers.filter((u) => (u.role || '').toLowerCase() === 'admin').length,
          active: dbUsers.filter((u) => u.status !== 'suspended').length,
          suspended: dbUsers.filter((u) => u.status === 'suspended').length,
        };

        const filteredUsers = dbUsers.filter((u) => {
          const q = userSearch.trim().toLowerCase();
          const matchesSearch =
            !q ||
            u.name?.toLowerCase().includes(q) ||
            u.email?.toLowerCase().includes(q) ||
            String(u.id || u._id || '').toLowerCase().includes(q) ||
            (u.details?.headline || '').toLowerCase().includes(q) ||
            (u.details?.location || '').toLowerCase().includes(q) ||
            (Array.isArray(u.details?.skills) && u.details.skills.some((s: string) => s.toLowerCase().includes(q)));
          const matchesRole = userRoleFilter === 'ALL' || (u.role || '').toUpperCase() === userRoleFilter;
          const userStatus = u.status === 'suspended' ? 'suspended' : 'active';
          const matchesStatus = userStatusFilter === 'ALL' || userStatus === userStatusFilter;
          return matchesSearch && matchesRole && matchesStatus;
        });

        const kpiCards = [
          { key: 'ALL', label: 'Total MongoDB Users', count: computedCounts.total, icon: Users, accent: 'border-slate-200 bg-slate-50 text-slate-900', iconColor: 'text-indigo-600' },
          { key: 'STUDENT', label: 'Students / Candidates', count: computedCounts.student, icon: GraduationCap, accent: 'border-emerald-200 bg-emerald-50/70 text-emerald-950', iconColor: 'text-emerald-600' },
          { key: 'RECRUITER', label: 'Recruiters / Employers', count: computedCounts.recruiter, icon: Briefcase, accent: 'border-indigo-200 bg-indigo-50/70 text-indigo-950', iconColor: 'text-indigo-600' },
          { key: 'INSTITUTION', label: 'Institutions', count: computedCounts.institution, icon: Building2, accent: 'border-violet-200 bg-violet-50/70 text-violet-950', iconColor: 'text-violet-600' },
          { key: 'ADMIN', label: 'Administrators', count: computedCounts.admin, icon: Shield, accent: 'border-amber-200 bg-amber-50/70 text-amber-950', iconColor: 'text-amber-600' },
        ];

        return (
          <div className="space-y-6">
            <div className="p-6 bg-white border border-slate-200 rounded-3xl shadow-sm space-y-5">
              {/* Header & Action Bar */}
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 pb-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h3 className="font-bold text-slate-900 text-lg flex items-center gap-2">
                      <Users className="w-5 h-5 text-indigo-600" />
                      <span>MongoDB User Accounts &amp; Role Management</span>
                    </h3>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase border flex items-center gap-1.5 ${
                        usersMeta?.mongodbAtlasConnected
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-amber-50 text-amber-700 border-amber-200'
                      }`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${usersMeta?.mongodbAtlasConnected ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                      {usersMeta?.mongodbAtlasConnected
                        ? `Atlas Connected • ${usersMeta.databaseName}`
                        : 'Connecting / Fallback'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    Inspect full MongoDB user profiles, skills, ATS resume scores, job/application activity, create accounts, reset passwords, suspend/activate access, and manage RBAC roles.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={openCreateUserModal}
                    className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 shadow-xs transition"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Create User</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleExportUsersJson}
                    disabled={dbUsers.length === 0}
                    className="px-3 py-2 bg-white hover:bg-slate-50 border border-slate-200 disabled:opacity-50 text-slate-700 font-bold text-xs rounded-xl flex items-center gap-1.5 transition"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Export JSON</span>
                  </button>
                  <button
                    type="button"
                    onClick={fetchDbUsers}
                    disabled={loadingUsers}
                    className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl flex items-center gap-1.5 transition"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${loadingUsers ? 'animate-spin' : ''}`} />
                    <span>Refresh</span>
                  </button>
                </div>
              </div>

              {/* Clickable Role Summary KPI Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                {kpiCards.map((card) => {
                  const Icon = card.icon;
                  const isSelected = userRoleFilter === card.key;
                  return (
                    <button
                      key={card.key}
                      type="button"
                      onClick={() => setUserRoleFilter(card.key)}
                      className={`p-3.5 rounded-2xl border text-left transition ${card.accent} ${
                        isSelected ? 'ring-2 ring-indigo-500 shadow-xs' : 'hover:shadow-xs opacity-90 hover:opacity-100'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <Icon className={`w-4 h-4 ${card.iconColor}`} />
                        <span className="text-[10px] font-mono uppercase font-bold text-slate-500">
                          {isSelected ? 'Filtered' : 'Filter'}
                        </span>
                      </div>
                      <div className="mt-2 text-2xl font-extrabold font-mono">{card.count}</div>
                      <div className="text-[11px] font-bold text-slate-700 truncate">{card.label}</div>
                    </button>
                  );
                })}
              </div>

              {/* Search, Role & Status Filters */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <div className="relative md:col-span-2">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    placeholder="Search by name, email, ID, headline, location, or skill..."
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <select
                    value={userRoleFilter}
                    onChange={(e) => setUserRoleFilter(e.target.value)}
                    className="w-full py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:outline-none focus:border-indigo-500"
                  >
                    <option value="ALL">All Roles ({computedCounts.total})</option>
                    <option value="STUDENT">Student ({computedCounts.student})</option>
                    <option value="RECRUITER">Recruiter ({computedCounts.recruiter})</option>
                    <option value="INSTITUTION">Institution ({computedCounts.institution})</option>
                    <option value="ADMIN">Admin ({computedCounts.admin})</option>
                  </select>
                </div>

                <div>
                  <select
                    value={userStatusFilter}
                    onChange={(e) => setUserStatusFilter(e.target.value as 'ALL' | 'active' | 'suspended')}
                    className="w-full py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:outline-none focus:border-indigo-500"
                  >
                    <option value="ALL">All Statuses ({computedCounts.total})</option>
                    <option value="active">Active Only ({computedCounts.active})</option>
                    <option value="suspended">Suspended Only ({computedCounts.suspended})</option>
                  </select>
                </div>
              </div>

              {/* Users Directory Table */}
              <div className="overflow-x-auto border border-slate-200 rounded-2xl">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[10px]">
                      <th className="p-3">Account Identity</th>
                      <th className="p-3">Role &amp; Status</th>
                      <th className="p-3">MongoDB Profile &amp; Platform Activity</th>
                      <th className="p-3">Timestamps</th>
                      <th className="p-3 text-right">Admin Controls</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                    {filteredUsers.map((u, uIdx) => {
                      const uid = u.id || u._id;
                      const d = u.details || {};
                      const roleUpper = (u.role || 'student').toUpperCase();
                      const isSuspended = u.status === 'suspended';

                      return (
                        <tr key={`${uid}_${uIdx}`} className={`transition ${isSuspended ? 'bg-rose-50/40' : 'hover:bg-slate-50/80'}`}>
                          <td className="p-3">
                            <div className="flex items-center space-x-3">
                              <img
                                src={u.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=150'}
                                alt={u.name}
                                className="w-9 h-9 rounded-full object-cover ring-1 ring-slate-200 shrink-0"
                              />
                              <div className="min-w-0">
                                <div className="font-bold text-slate-900 truncate">{u.name || 'Anonymous User'}</div>
                                <div className="text-[11px] font-mono text-slate-600 truncate">{u.email}</div>
                                <div className="text-[10px] text-slate-400 font-mono truncate">
                                  ID: {u.id} {u._id ? `• _id:${String(u._id).slice(-6)}` : ''}
                                </div>
                              </div>
                            </div>
                          </td>

                          <td className="p-3">
                            <div className="flex flex-col items-start gap-1.5">
                              <span
                                className={`px-2 py-0.5 rounded-md text-[10px] font-bold font-mono uppercase border ${
                                  roleUpper === 'ADMIN'
                                    ? 'bg-amber-50 text-amber-800 border-amber-200'
                                    : roleUpper === 'RECRUITER'
                                    ? 'bg-indigo-50 text-indigo-800 border-indigo-200'
                                    : roleUpper === 'INSTITUTION'
                                    ? 'bg-violet-50 text-violet-800 border-violet-200'
                                    : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                }`}
                              >
                                {u.role || 'student'}
                              </span>
                              <span
                                className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-bold uppercase border ${
                                  isSuspended
                                    ? 'bg-rose-50 text-rose-700 border-rose-200'
                                    : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                }`}
                              >
                                {isSuspended ? 'Suspended' : 'Active'}
                              </span>
                            </div>
                          </td>

                          <td className="p-3 max-w-xs">
                            <div className="space-y-1">
                              {(d.headline || d.companyName || d.organizationName) && (
                                <div className="font-semibold text-slate-800 truncate">
                                  {d.headline || d.companyName || d.organizationName}
                                </div>
                              )}
                              {d.location && (
                                <div className="text-[11px] text-slate-500 flex items-center gap-1 truncate">
                                  <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                                  <span>{d.location}</span>
                                </div>
                              )}
                              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                                {d.skillsCount > 0 && (
                                  <span className="px-1.5 py-0.5 bg-slate-100 text-slate-700 rounded text-[10px] font-mono">
                                    {d.skillsCount} skills
                                  </span>
                                )}
                                {typeof d.atsHealthScore === 'number' && (
                                  <span className="px-1.5 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded text-[10px] font-mono font-bold">
                                    ATS {d.atsHealthScore}%
                                  </span>
                                )}
                                {d.hasVectorEmbedding && (
                                  <span className="px-1.5 py-0.5 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded text-[10px] font-mono">
                                    384d Vec
                                  </span>
                                )}
                                {d.postedJobsCount > 0 && (
                                  <span className="px-1.5 py-0.5 bg-blue-50 text-blue-700 border border-blue-200 rounded text-[10px] font-mono">
                                    {d.postedJobsCount} jobs
                                  </span>
                                )}
                                {d.applicationsCount > 0 && (
                                  <span className="px-1.5 py-0.5 bg-violet-50 text-violet-700 border border-violet-200 rounded text-[10px] font-mono">
                                    {d.applicationsCount} apps
                                  </span>
                                )}
                                {!d.headline && !d.location && d.skillsCount === 0 && d.postedJobsCount === 0 && d.applicationsCount === 0 && (
                                  <span className="text-[11px] text-slate-400 italic">Standard profile • click Inspect for full doc</span>
                                )}
                              </div>
                            </div>
                          </td>

                          <td className="p-3 text-slate-500 text-[11px] whitespace-nowrap">
                            <div>Joined: {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : 'N/A'}</div>
                            {u.updatedAt && (
                              <div className="text-[10px] text-slate-400">
                                Synced: {new Date(u.updatedAt).toLocaleDateString()}
                              </div>
                            )}
                          </td>

                          <td className="p-3 text-right">
                            <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                              <select
                                value={(u.role || 'student').toLowerCase()}
                                onChange={(e) => handleUpdateUserRole(uid, e.target.value)}
                                className="bg-white border border-slate-200 rounded-lg px-2 py-1 text-[11px] font-bold text-slate-700 focus:outline-none focus:border-indigo-500"
                                title="Quick Change Role"
                              >
                                <option value="student">Student</option>
                                <option value="recruiter">Recruiter</option>
                                <option value="institution">Institution</option>
                                <option value="admin">Admin</option>
                              </select>

                              <button
                                type="button"
                                onClick={() => setInspectingUser(u)}
                                className="p-1.5 bg-slate-100 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 rounded-lg border border-slate-200 transition"
                                title="Inspect Full MongoDB Details"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>

                              <button
                                type="button"
                                onClick={() => openEditUserModal(u)}
                                className="p-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg border border-indigo-200 transition"
                                title="Edit User, Profile or Reset Password"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>

                              <button
                                type="button"
                                onClick={() => handleToggleUserStatus(u)}
                                className={`p-1.5 rounded-lg border transition ${
                                  isSuspended
                                    ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200'
                                    : 'bg-amber-50 hover:bg-amber-100 text-amber-700 border-amber-200'
                                }`}
                                title={isSuspended ? 'Reactivate Account' : 'Suspend Account'}
                              >
                                {isSuspended ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Ban className="w-3.5 h-3.5" />}
                              </button>

                              {confirmDeleteUserId === uid ? (
                                <span className="inline-flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteUser(uid, u.name)}
                                    className="px-2 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-[11px] font-bold transition"
                                  >
                                    Confirm
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteUserId(null)}
                                    className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-[11px] font-bold transition"
                                  >
                                    Cancel
                                  </button>
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteUserId(uid)}
                                  className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-lg border border-rose-200 transition"
                                  title="Delete User Account"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}

                    {filteredUsers.length === 0 && (
                      <tr>
                        <td colSpan={5} className="p-8 text-center text-slate-400 font-medium">
                          {loadingUsers
                            ? 'Loading user records from MongoDB Atlas...'
                            : dbUsers.length === 0
                            ? 'No registered users found in MongoDB.'
                            : 'No users match the active search or filter criteria.'}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* USER DETAIL INSPECTOR MODAL */}
            {inspectingUser && (
              <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
                <div className="bg-white border border-slate-200 rounded-3xl shadow-2xl w-full max-w-2xl max-h-[88vh] flex flex-col overflow-hidden">
                  <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between shrink-0">
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={inspectingUser.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=150'}
                        alt={inspectingUser.name}
                        className="w-10 h-10 rounded-full object-cover ring-2 ring-indigo-400/50"
                      />
                      <div className="min-w-0">
                        <h4 className="font-bold text-sm truncate">{inspectingUser.name}</h4>
                        <p className="text-[11px] font-mono text-slate-300 truncate">{inspectingUser.email}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setInspectingUser(null)}
                      className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white transition"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="p-6 overflow-y-auto space-y-5 text-xs">
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                        <div className="text-[10px] font-bold uppercase text-slate-400">Role</div>
                        <div className="font-bold text-slate-900 uppercase mt-0.5">{inspectingUser.role}</div>
                      </div>
                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                        <div className="text-[10px] font-bold uppercase text-slate-400">Account Status</div>
                        <div className={`font-bold uppercase mt-0.5 ${inspectingUser.status === 'suspended' ? 'text-rose-600' : 'text-emerald-600'}`}>
                          {inspectingUser.status || 'active'}
                        </div>
                      </div>
                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                        <div className="text-[10px] font-bold uppercase text-slate-400">ATS Score</div>
                        <div className="font-bold font-mono text-indigo-700 mt-0.5">
                          {typeof inspectingUser.details?.atsHealthScore === 'number' ? `${inspectingUser.details.atsHealthScore}%` : 'Not Parsed'}
                        </div>
                      </div>
                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                        <div className="text-[10px] font-bold uppercase text-slate-400">DB Activity</div>
                        <div className="font-bold font-mono text-slate-900 mt-0.5">
                          {inspectingUser.details?.postedJobsCount || 0} jobs / {inspectingUser.details?.applicationsCount || 0} apps
                        </div>
                      </div>
                    </div>

                    <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                      <h5 className="font-bold text-slate-900 text-xs uppercase tracking-wider">MongoDB Document Metadata</h5>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 font-mono text-[11px] text-slate-700">
                        <div><span className="text-slate-400">User ID:</span> {inspectingUser.id}</div>
                        <div><span className="text-slate-400">Object _id:</span> {inspectingUser._id || 'N/A'}</div>
                        <div><span className="text-slate-400">Tenant ID:</span> {inspectingUser.tenantId || 'tenant_default'}</div>
                        <div><span className="text-slate-400">Vector Indexed:</span> {inspectingUser.details?.hasVectorEmbedding ? 'Yes (384-dim)' : 'No'}</div>
                        <div><span className="text-slate-400">Created:</span> {inspectingUser.createdAt ? new Date(inspectingUser.createdAt).toLocaleString() : 'N/A'}</div>
                        <div><span className="text-slate-400">Updated:</span> {inspectingUser.updatedAt ? new Date(inspectingUser.updatedAt).toLocaleString() : 'N/A'}</div>
                      </div>
                    </div>

                    {(inspectingUser.details?.headline || inspectingUser.details?.location || inspectingUser.details?.companyName || inspectingUser.details?.organizationName) && (
                      <div className="p-4 rounded-2xl bg-white border border-slate-200 space-y-2">
                        <h5 className="font-bold text-slate-900 text-xs uppercase tracking-wider">Profile Summary</h5>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-slate-700">
                          {inspectingUser.details?.headline && <div><span className="font-bold">Headline:</span> {inspectingUser.details.headline}</div>}
                          {inspectingUser.details?.location && <div><span className="font-bold">Location:</span> {inspectingUser.details.location}</div>}
                          {inspectingUser.details?.companyName && <div><span className="font-bold">Company:</span> {inspectingUser.details.companyName}</div>}
                          {inspectingUser.details?.organizationName && <div><span className="font-bold">Institution:</span> {inspectingUser.details.organizationName}</div>}
                          {inspectingUser.details?.workStatus && <div><span className="font-bold">Work Status:</span> {inspectingUser.details.workStatus}</div>}
                          {inspectingUser.details?.website && <div><span className="font-bold">Website:</span> {inspectingUser.details.website}</div>}
                        </div>
                      </div>
                    )}

                    {Array.isArray(inspectingUser.details?.skills) && inspectingUser.details.skills.length > 0 && (
                      <div className="p-4 rounded-2xl bg-white border border-slate-200 space-y-2">
                        <h5 className="font-bold text-slate-900 text-xs uppercase tracking-wider">
                          Extracted &amp; Profile Skills ({inspectingUser.details.skills.length})
                        </h5>
                        <div className="flex flex-wrap gap-1.5">
                          {inspectingUser.details.skills.map((sk: string, idx: number) => (
                            <span key={idx} className="px-2 py-0.5 bg-indigo-50 text-indigo-800 border border-indigo-200 rounded-md text-[11px] font-mono">
                              {sk}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        const target = inspectingUser;
                        setInspectingUser(null);
                        openEditUserModal(target);
                      }}
                      className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 transition"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Edit Account &amp; Permissions</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setInspectingUser(null)}
                      className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl transition"
                    >
                      Close
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* CREATE / EDIT USER MODAL */}
            {userModalMode && (
              <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
                <form
                  onSubmit={handleSaveUserForm}
                  className="bg-white border border-slate-200 rounded-3xl shadow-2xl w-full max-w-xl max-h-[90vh] flex flex-col overflow-hidden"
                >
                  <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between shrink-0">
                    <div className="flex items-center gap-2.5">
                      {userModalMode === 'create' ? <UserPlus className="w-5 h-5 text-indigo-400" /> : <Edit3 className="w-5 h-5 text-indigo-400" />}
                      <div>
                        <h4 className="font-bold text-sm">
                          {userModalMode === 'create' ? 'Create New MongoDB User Account' : 'Edit User Account & Credentials'}
                        </h4>
                        <p className="text-[11px] text-slate-300">
                          Persists directly to MongoDB Atlas and logs governance audit trail.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setUserModalMode(null)}
                      className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white transition"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="p-6 overflow-y-auto space-y-4 text-xs">
                    {userFormError && (
                      <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl font-bold">
                        {userFormError}
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Full Name *</label>
                        <input
                          type="text"
                          required
                          value={userForm.name}
                          onChange={(e) => setUserForm((p) => ({ ...p, name: e.target.value }))}
                          className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:border-indigo-500"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Email Address *</label>
                        <input
                          type="email"
                          required
                          value={userForm.email}
                          onChange={(e) => setUserForm((p) => ({ ...p, email: e.target.value }))}
                          className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:border-indigo-500"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Role</label>
                        <select
                          value={userForm.role}
                          onChange={(e) => setUserForm((p) => ({ ...p, role: e.target.value }))}
                          className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 focus:outline-none focus:border-indigo-500"
                        >
                          <option value="student">Student</option>
                          <option value="recruiter">Recruiter</option>
                          <option value="institution">Institution</option>
                          <option value="admin">Admin</option>
                        </select>
                      </div>
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Account Status</label>
                        <select
                          value={userForm.status}
                          onChange={(e) => setUserForm((p) => ({ ...p, status: e.target.value as 'active' | 'suspended' }))}
                          className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 focus:outline-none focus:border-indigo-500"
                        >
                          <option value="active">Active</option>
                          <option value="suspended">Suspended</option>
                        </select>
                      </div>
                      <div>
                        <label className="block font-bold text-slate-700 mb-1 flex items-center gap-1">
                          <KeyRound className="w-3 h-3 text-slate-400" />
                          <span>{userModalMode === 'create' ? 'Password *' : 'Reset Password'}</span>
                        </label>
                        <input
                          type="password"
                          required={userModalMode === 'create'}
                          placeholder={userModalMode === 'create' ? 'Min 6 chars' : 'Leave blank to keep'}
                          value={userForm.password}
                          onChange={(e) => setUserForm((p) => ({ ...p, password: e.target.value }))}
                          className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:border-indigo-500"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Location</label>
                        <input
                          type="text"
                          placeholder="e.g., Islamabad, PK / Remote"
                          value={userForm.location}
                          onChange={(e) => setUserForm((p) => ({ ...p, location: e.target.value }))}
                          className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:border-indigo-500"
                        />
                      </div>

                      {userForm.role === 'student' && (
                        <div>
                          <label className="block font-bold text-slate-700 mb-1">Headline / Target Role</label>
                          <input
                            type="text"
                            placeholder="e.g., Full-Stack ML Engineer"
                            value={userForm.headline}
                            onChange={(e) => setUserForm((p) => ({ ...p, headline: e.target.value }))}
                            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:border-indigo-500"
                          />
                        </div>
                      )}

                      {userForm.role === 'recruiter' && (
                        <div>
                          <label className="block font-bold text-slate-700 mb-1">Company Name</label>
                          <input
                            type="text"
                            placeholder="e.g., CloudSystems Corp"
                            value={userForm.companyName}
                            onChange={(e) => setUserForm((p) => ({ ...p, companyName: e.target.value }))}
                            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:border-indigo-500"
                          />
                        </div>
                      )}

                      {userForm.role === 'institution' && (
                        <div>
                          <label className="block font-bold text-slate-700 mb-1">Organization / University</label>
                          <input
                            type="text"
                            placeholder="e.g., Abasyn University"
                            value={userForm.organizationName}
                            onChange={(e) => setUserForm((p) => ({ ...p, organizationName: e.target.value }))}
                            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:border-indigo-500"
                          />
                        </div>
                      )}
                    </div>

                    {userForm.role === 'student' && (
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Skills (comma-separated)</label>
                        <input
                          type="text"
                          placeholder="Python, React, TypeScript, PyTorch..."
                          value={userForm.skillsText}
                          onChange={(e) => setUserForm((p) => ({ ...p, skillsText: e.target.value }))}
                          className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:border-indigo-500"
                        />
                      </div>
                    )}

                    {(userForm.role === 'recruiter' || userForm.role === 'institution') && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {userForm.role === 'recruiter' && (
                          <div>
                            <label className="block font-bold text-slate-700 mb-1">Industry</label>
                            <input
                              type="text"
                              placeholder="e.g., Enterprise SaaS & AI"
                              value={userForm.industry}
                              onChange={(e) => setUserForm((p) => ({ ...p, industry: e.target.value }))}
                              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:border-indigo-500"
                            />
                          </div>
                        )}
                        <div>
                          <label className="block font-bold text-slate-700 mb-1">Website URL</label>
                          <input
                            type="text"
                            placeholder="https://..."
                            value={userForm.website}
                            onChange={(e) => setUserForm((p) => ({ ...p, website: e.target.value }))}
                            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:border-indigo-500"
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setUserModalMode(null)}
                      className="px-4 py-2 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 font-bold text-xs rounded-xl transition"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={savingUserForm}
                      className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 transition"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>{savingUserForm ? 'Saving...' : userModalMode === 'create' ? 'Create Account' : 'Save Changes'}</span>
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        );
      })()}

      {/* TAB: DATABASE MAINTENANCE & BACKUP */}
      {activeTab === 'maintenance' && !hiddenTabs.includes('maintenance') && (
        <div className="space-y-6">
          <div className="p-6 bg-white border border-slate-200 rounded-3xl shadow-sm space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <h3 className="font-bold text-slate-900 text-lg flex items-center gap-2">
                  <Database className="w-5 h-5 text-indigo-600" />
                  MongoDB Database Maintenance & Backup Tools
                </h3>
                <p className="text-xs text-slate-500">
                  Monitor MongoDB Atlas collection records, trigger database cleanup, and export full JSON database backups.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={exportDatabaseSnapshot}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl flex items-center gap-2 shadow-sm transition"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export DB Snapshot (JSON)</span>
                </button>

                <button
                  onClick={handleVacuumDatabase}
                  disabled={isVacuuming}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs rounded-xl flex items-center gap-2 transition"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isVacuuming ? 'animate-spin' : ''}`} />
                  <span>Run DB Vacuum & Clean</span>
                </button>
              </div>
            </div>

            {/* Collection Stats Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-1">
                <div className="text-slate-500 font-medium text-xs">Users Collection</div>
                <div className="text-2xl font-bold text-slate-900 font-mono">
                  {dbCollectionStats?.usersCount ?? dbUsers.length ?? 0}
                </div>
                <div className="text-[10px] text-emerald-600 font-bold">● {dbCollectionStats?.databaseStatus || 'Live Count'}</div>
              </div>

              <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-1">
                <div className="text-slate-500 font-medium text-xs">Jobs Collection</div>
                <div className="text-2xl font-bold text-slate-900 font-mono">
                  {dbCollectionStats?.jobsCount ?? jobs.length ?? 0}
                </div>
                <div className="text-[10px] text-emerald-600 font-bold">● {dbCollectionStats?.databaseName || 'ATS DB'}</div>
              </div>

              <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-1">
                <div className="text-slate-500 font-medium text-xs">Applications / Candidates</div>
                <div className="text-2xl font-bold text-slate-900 font-mono">
                  {dbCollectionStats?.candidatesCount ?? candidates.length ?? 0}
                </div>
                <div className="text-[10px] text-emerald-600 font-bold">● Synced with State</div>
              </div>

              <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-1">
                <div className="text-slate-500 font-medium text-xs">Audit Event Logs</div>
                <div className="text-2xl font-bold text-slate-900 font-mono">
                  {dbCollectionStats?.auditLogsCount ?? auditLogs.length ?? 0}
                </div>
                <div className="text-[10px] text-emerald-600 font-bold">● Live Log Tracker</div>
              </div>
            </div>
          </div>

          {/* MONGODB ATLAS VECTOR SEARCH & 384-D EMBEDDING SINGLE SOURCE OF TRUTH */}
          <div className="p-6 bg-white border border-slate-200 rounded-3xl shadow-sm space-y-6">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <h3 className="font-bold text-slate-900 text-lg flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-emerald-600" />
                  MongoDB Atlas Vector Search & 384-d Embedding Store
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Single Source of Truth: Every Job, Candidate Resume, and Student Profile stores 384-d <code className="bg-slate-100 px-1 rounded">embedding</code> &amp; <code className="bg-slate-100 px-1 rounded">skillsEmbedding</code> inside MongoDB Atlas with automatic cosine fallback.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={fetchVectorStatus}
                  disabled={loadingVectorStats}
                  className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl flex items-center gap-1.5 transition"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingVectorStats ? 'animate-spin' : ''}`} />
                  <span>Refresh Status</span>
                </button>
                <button
                  onClick={handleEnsureVectorIndexes}
                  disabled={provisioningIndexes}
                  className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 transition"
                >
                  <Layers className={`w-3.5 h-3.5 ${provisioningIndexes ? 'animate-pulse' : ''}`} />
                  <span>{provisioningIndexes ? 'Provisioning...' : 'Verify / Create Atlas Indexes'}</span>
                </button>
                <button
                  onClick={handleSyncAllVectors}
                  disabled={syncingVectors}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 shadow-sm transition"
                >
                  <Zap className={`w-3.5 h-3.5 ${syncingVectors ? 'animate-spin' : ''}`} />
                  <span>{syncingVectors ? 'Syncing Embeddings...' : 'Sync Missing 384-d Vectors'}</span>
                </button>
              </div>
            </div>

            {/* Atlas Search Index Status Pills + Coverage Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
              <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50 space-y-1">
                <div className="text-[11px] font-bold text-slate-500 uppercase">Candidates Index</div>
                <div className="font-mono text-xs font-bold text-slate-900">candidate_vector_index</div>
                <div className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                  vectorStats?.indexes?.candidatesIndex?.queryable
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : vectorStats?.indexes?.candidatesIndex?.exists
                    ? 'bg-amber-50 text-amber-700 border-amber-200'
                    : 'bg-slate-100 text-slate-600 border-slate-200'
                }`}>
                  ● {vectorStats?.indexes?.candidatesIndex?.status || 'Checking...'}
                </div>
              </div>

              <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50 space-y-1">
                <div className="text-[11px] font-bold text-slate-500 uppercase">Jobs Index</div>
                <div className="font-mono text-xs font-bold text-slate-900">job_vector_index</div>
                <div className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                  vectorStats?.indexes?.jobsIndex?.queryable
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : vectorStats?.indexes?.jobsIndex?.exists
                    ? 'bg-amber-50 text-amber-700 border-amber-200'
                    : 'bg-slate-100 text-slate-600 border-slate-200'
                }`}>
                  ● {vectorStats?.indexes?.jobsIndex?.status || 'Checking...'}
                </div>
              </div>

              <div className="p-4 rounded-2xl border border-emerald-200 bg-emerald-50/40 space-y-1">
                <div className="text-[11px] font-bold text-slate-500 uppercase">Jobs Vectorized</div>
                <div className="text-xl font-bold font-mono text-slate-900">
                  {vectorStats?.coverage?.jobs?.withEmbedding ?? 0} / {vectorStats?.coverage?.jobs?.total ?? 0}
                </div>
                <div className="text-[10px] text-emerald-700 font-semibold">
                  Skills Vec: {vectorStats?.coverage?.jobs?.withSkillsEmbedding ?? 0} • {vectorStats?.coverage?.jobs?.pct ?? 0}%
                </div>
              </div>

              <div className="p-4 rounded-2xl border border-indigo-200 bg-indigo-50/40 space-y-1">
                <div className="text-[11px] font-bold text-slate-500 uppercase">Candidates &amp; Resumes</div>
                <div className="text-xl font-bold font-mono text-slate-900">
                  {vectorStats?.coverage?.candidates?.withEmbedding ?? 0} / {vectorStats?.coverage?.candidates?.total ?? 0}
                </div>
                <div className="text-[10px] text-indigo-700 font-semibold">
                  Skills Vec: {vectorStats?.coverage?.candidates?.withSkillsEmbedding ?? 0} • {vectorStats?.coverage?.candidates?.pct ?? 0}%
                </div>
              </div>

              <div className="p-4 rounded-2xl border border-violet-200 bg-violet-50/40 space-y-1">
                <div className="text-[11px] font-bold text-slate-500 uppercase">Student Profiles</div>
                <div className="text-xl font-bold font-mono text-slate-900">
                  {vectorStats?.coverage?.students?.withEmbedding ?? 0} / {vectorStats?.coverage?.students?.total ?? 0}
                </div>
                <div className="text-[10px] text-violet-700 font-semibold">
                  Skills Vec: {vectorStats?.coverage?.students?.withSkillsEmbedding ?? 0} • {vectorStats?.coverage?.students?.pct ?? 0}%
                </div>
              </div>
            </div>

            {/* Live Vector Search Tester */}
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <Search className="w-4 h-4 text-emerald-600" />
                  Live Atlas $vectorSearch Verification Query
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <select
                    value={vectorTestTarget}
                    onChange={(e) => setVectorTestTarget(e.target.value as 'candidates' | 'jobs')}
                    className="bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 font-semibold text-slate-700 text-xs"
                  >
                    <option value="candidates">Search Candidates / Resumes</option>
                    <option value="jobs">Search Active Jobs</option>
                  </select>
                  <select
                    value={vectorTestPath}
                    onChange={(e) => setVectorTestPath(e.target.value as 'embedding' | 'skillsEmbedding')}
                    className="bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 font-semibold text-slate-700 text-xs"
                  >
                    <option value="embedding">Path: embedding (Full Profile/Doc)</option>
                    <option value="skillsEmbedding">Path: skillsEmbedding (Isolated Skills)</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={vectorTestQuery}
                  onChange={(e) => setVectorTestQuery(e.target.value)}
                  placeholder="Enter role, resume skills, or job description query..."
                  className="flex-1 bg-white border border-slate-300 rounded-xl px-3.5 py-2 text-xs text-slate-800 focus:outline-none focus:border-emerald-500"
                />
                <button
                  onClick={handleRunAdminVectorTest}
                  disabled={runningVectorTest}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>{runningVectorTest ? 'Searching...' : 'Run $vectorSearch'}</span>
                </button>
              </div>

              {vectorTestResults && (
                <div className="space-y-3 pt-2 border-t border-slate-200">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold">Execution Engine:</span>
                      <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-mono font-bold">
                        {vectorTestResults.source}
                      </span>
                      <span>• Index: <strong className="font-mono">{vectorTestResults.indexName}</strong></span>
                      <span>• Active: <strong>{vectorTestResults.atlas_index_active ? 'Atlas HNSW' : 'Cosine Fallback'}</strong></span>
                    </div>
                    {Array.isArray(vectorTestResults.query_vector_preview) && (
                      <span className="font-mono text-[10px] text-slate-500">
                        Query 384-d Head: [{vectorTestResults.query_vector_preview.slice(0, 4).map((n: number) => n.toFixed(3)).join(', ')}, ...]
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {(vectorTestResults.candidates || vectorTestResults.jobs || []).map((item: any, idx: number) => (
                      <div key={item.id || idx} className="p-3 bg-white border border-slate-200 rounded-xl flex flex-col justify-between gap-2">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-slate-900 truncate">
                              #{idx + 1} {item.fullName || item.title}
                            </div>
                            <div className="text-[11px] text-slate-500 truncate">
                              {item.companyName || item.title || item.email}
                            </div>
                          </div>
                          <span className="px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-700 font-mono text-[11px] font-bold shrink-0">
                            {Math.round((item.score ?? item.vectorScore ?? 0) * 100)}%
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {(item.skills || item.requiredSkills || []).slice(0, 4).map((sk: string, si: number) => (
                            <span key={si} className="px-1.5 py-0.5 bg-slate-100 text-slate-600 rounded text-[10px]">
                              {sk}
                            </span>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Live MongoDB Stored Embedding Samples (for Supervisor Verification) */}
            {vectorStats?.sampleVectors && (
              <div className="space-y-2">
                <div className="text-xs font-bold text-slate-700 flex items-center justify-between">
                  <span>Sample Stored 384-d Vectors in MongoDB Atlas (<code className="font-mono">{vectorStats.database}</code>)</span>
                  <span className="text-[11px] font-normal text-slate-500">Ready to inspect in Atlas Collections: jobs, candidates, users</span>
                </div>
                <div className="overflow-x-auto border border-slate-200 rounded-2xl">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase text-slate-500">
                        <th className="p-2.5">Collection</th>
                        <th className="p-2.5">Record</th>
                        <th className="p-2.5">Dims</th>
                        <th className="p-2.5">Skills Vector</th>
                        <th className="p-2.5">Vector Model</th>
                        <th className="p-2.5">Stored embedding[0..4]</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-[11px]">
                      {[
                        ...(vectorStats.sampleVectors.jobs || []).map((r: any) => ({ ...r, col: 'jobs', label: r.title })),
                        ...(vectorStats.sampleVectors.candidates || []).map((r: any) => ({ ...r, col: 'candidates', label: `${r.fullName} (${r.title})` })),
                        ...(vectorStats.sampleVectors.students || []).map((r: any) => ({ ...r, col: 'users', label: `${r.name} (${r.email})` })),
                      ].map((row: any, i: number) => (
                        <tr key={`${row.col}_${row.id}_${i}`} className="hover:bg-slate-50">
                          <td className="p-2.5 font-mono font-bold text-indigo-700">{row.col}</td>
                          <td className="p-2.5 font-semibold text-slate-800 max-w-xs truncate">{row.label}</td>
                          <td className="p-2.5 font-mono text-slate-700">{row.dimensions}d</td>
                          <td className="p-2.5">
                            <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${row.hasSkillsEmbedding ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                              {row.hasSkillsEmbedding ? '384d Stored' : 'Missing'}
                            </span>
                          </td>
                          <td className="p-2.5 font-mono text-slate-600">{row.vectorModel}</td>
                          <td className="p-2.5 font-mono text-slate-500">
                            {row.embeddingHead?.length ? `[${row.embeddingHead.join(', ')}, ...]` : 'Pending Sync'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB: SYSTEM ACTIVITY AUDIT LOG */}
      {activeTab === 'audit' && !hiddenTabs.includes('audit') && (
        <div className="space-y-6">
          <div className="p-6 bg-white border border-slate-200 rounded-3xl shadow-sm space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <h3 className="font-bold text-slate-900 text-lg flex items-center gap-2">
                  <Activity className="w-5 h-5 text-indigo-600" />
                  Real-Time System Activity Audit Log
                </h3>
                <p className="text-xs text-slate-500">
                  Track all platform events including user registrations, job postings, resume uploads, and status updates.
                </p>
              </div>

              <button
                onClick={fetchAuditLogs}
                disabled={loadingLogs}
                className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl flex items-center gap-1.5 transition"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingLogs ? 'animate-spin' : ''}`} />
                <span>Refresh Audit Logs</span>
              </button>
            </div>

            {/* Search */}
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                placeholder="Search logs by event, user, or details..."
                value={auditSearch}
                onChange={(e) => setAuditSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:outline-none focus:border-indigo-500"
              />
            </div>

            {/* Audit Logs Table */}
            <div className="overflow-x-auto border border-slate-200 rounded-2xl">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[10px]">
                    <th className="p-3">Timestamp</th>
                    <th className="p-3">Event Action</th>
                    <th className="p-3">Performed By</th>
                    <th className="p-3">Target Resource</th>
                    <th className="p-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                  {auditLogs
                    .filter((log) => {
                      if (!auditSearch) return true;
                      const term = auditSearch.toLowerCase();
                      return (
                        log.action?.toLowerCase().includes(term) ||
                        log.performedBy?.toLowerCase().includes(term) ||
                        log.userEmail?.toLowerCase().includes(term) ||
                        log.details?.toLowerCase().includes(term) ||
                        log.category?.toLowerCase().includes(term)
                      );
                    })
                    .map((log, idx) => (
                      <tr key={log._id || log.id || idx} className="hover:bg-slate-50/80 transition">
                        <td className="p-3 text-[11px] font-mono text-slate-500">
                          {log.createdAt || log.timestamp ? new Date(log.createdAt || log.timestamp).toLocaleString() : 'Unknown'}
                        </td>

                        <td className="p-3 font-bold text-slate-900">
                          <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200 font-mono text-[10px]">
                            {log.action}
                          </span>
                        </td>

                        <td className="p-3 text-slate-800 font-semibold">{log.performedBy || log.userEmail || 'System'}</td>

                        <td className="p-3 text-slate-600 text-[11px] font-mono max-w-xs truncate" title={log.target || log.details || ''}>
                          {log.target || log.details || log.category || 'N/A'}
                        </td>

                        <td className="p-3">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                            log.status === 'Error'
                              ? 'bg-rose-50 text-rose-700 border-rose-200'
                              : log.status === 'Warning'
                              ? 'bg-amber-50 text-amber-700 border-amber-200'
                              : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          }`}>
                            {log.status || 'Success'}
                          </span>
                        </td>
                      </tr>
                    ))}

                  {auditLogs.length === 0 && (
                    <tr>
                      <td colSpan={5} className="p-8 text-center text-slate-400 font-medium">
                        No system audit log events recorded yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Remote ML FastAPI API Call Audit Buffer */}
          <div className="p-6 bg-white border border-slate-200 rounded-3xl shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <h4 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                  <Server className="w-4 h-4 text-emerald-600" />
                  Remote Kaggle FastAPI ML Call Audit Trail
                </h4>
                <p className="text-[11px] text-slate-500">
                  Zero-PII telemetry of <code className="bg-slate-100 px-1 rounded">/health</code>, <code className="bg-slate-100 px-1 rounded">/v1/parse-resume</code>, <code className="bg-slate-100 px-1 rounded">/v1/embed</code>, and <code className="bg-slate-100 px-1 rounded">/v1/match</code> calls &amp; fallback triggers.
                </p>
              </div>
              <span className="text-[11px] font-mono text-slate-500">
                {remoteAuditCalls.length} recent call(s)
              </span>
            </div>

            <div className="overflow-x-auto border border-slate-200 rounded-2xl">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[10px]">
                    <th className="p-3">Time</th>
                    <th className="p-3">Endpoint</th>
                    <th className="p-3">Version</th>
                    <th className="p-3">HTTP</th>
                    <th className="p-3">Latency</th>
                    <th className="p-3">Outcome</th>
                    <th className="p-3">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {remoteAuditCalls.map((entry: any) => (
                    <tr key={entry.id} className="hover:bg-slate-50/80 transition">
                      <td className="p-3 text-[11px] font-mono text-slate-500 whitespace-nowrap">
                        {entry.timestamp ? new Date(entry.timestamp).toLocaleTimeString() : '-'}
                      </td>
                      <td className="p-3 font-mono font-bold text-slate-900 text-[11px]">
                        {entry.method} {entry.endpoint}
                      </td>
                      <td className="p-3 font-mono text-[11px] uppercase">{entry.modelVersion || '-'}</td>
                      <td className="p-3 font-mono text-[11px]">{entry.statusCode ?? 'NET'}</td>
                      <td className="p-3 font-mono text-[11px]">{entry.latencyMs ?? 0}ms</td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                          entry.outcome === 'success' || entry.outcome === 'health_ok'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : entry.outcome === 'auth_error'
                            ? 'bg-amber-50 text-amber-800 border-amber-200'
                            : 'bg-rose-50 text-rose-700 border-rose-200'
                        }`}>
                          {entry.outcome}
                        </span>
                      </td>
                      <td className="p-3 text-[11px] font-mono text-slate-600 max-w-sm truncate" title={entry.detail}>
                        {entry.detail}
                      </td>
                    </tr>
                  ))}
                  {remoteAuditCalls.length === 0 && (
                    <tr>
                      <td colSpan={7} className="p-6 text-center text-slate-400">
                        No Remote FastAPI calls recorded yet in this session. Probe /health or run Sandbox Test in Custom ONNX Models.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: CORE ENGINEERING TEAM PROFILE SETTINGS (SANAULLAH & KHAWAJA TOUSEEQ) */}
      {activeTab === 'developer' && !hiddenTabs.includes('developer') && (
        <form onSubmit={handleSaveDevProfile} className="space-y-6">
          <div className="p-6 bg-white border border-slate-200 rounded-3xl shadow-sm space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-5">
              <div>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold font-mono uppercase bg-indigo-100 text-indigo-800 border border-indigo-200">
                  CORE SYSTEM DEVELOPMENT & ENGINEERING TEAM
                </span>
                <h2 className="text-xl font-extrabold text-slate-900 tracking-tight mt-1">
                  Engineering Team Profiles & Homepage Spotlight
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Configure profiles, avatars, roles, repository links, and skill badges for Sanaullah and Khawaja Touseeq.
                </p>
              </div>

              <button
                type="submit"
                className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-md flex items-center gap-2 transition shrink-0"
              >
                <Save className="w-4 h-4" />
                <span>Save & Publish Team Profiles</span>
              </button>
            </div>

            {/* Member Switcher Tabs */}
            <div className="flex flex-wrap items-center gap-3 p-2 bg-slate-100/80 rounded-2xl border border-slate-200">
              <button
                type="button"
                onClick={() => setSelectedDevMember('sanaullah')}
                className={`flex items-center gap-2.5 px-4 py-2 rounded-xl text-xs font-bold transition flex-1 sm:flex-initial ${
                  selectedDevMember === 'sanaullah'
                    ? 'bg-white text-indigo-700 shadow-sm border border-slate-200'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <img
                  src={sanaAvatar}
                  alt={sanaName}
                  className="w-6 h-6 rounded-full object-cover ring-2 ring-indigo-500/30"
                />
                <div className="text-left">
                  <div>{sanaName || 'Sanaullah'}</div>
                  <div className="text-[10px] text-slate-400 font-normal">Lead AI / ML Engineer</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setSelectedDevMember('toseeq')}
                className={`flex items-center gap-2.5 px-4 py-2 rounded-xl text-xs font-bold transition flex-1 sm:flex-initial ${
                  selectedDevMember === 'toseeq'
                    ? 'bg-white text-indigo-700 shadow-sm border border-slate-200'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <img
                  src={toseeqAvatar}
                  alt={toseeqName}
                  className="w-6 h-6 rounded-full object-cover ring-2 ring-indigo-500/30"
                />
                <div className="text-left">
                  <div>{toseeqName || 'Khawaja Touseeq'}</div>
                  <div className="text-[10px] text-slate-400 font-normal">Lead Web Developer</div>
                </div>
              </button>
            </div>

            {/* Selected Member Form Section */}
            {selectedDevMember === 'sanaullah' ? (
              <div className="space-y-6">
                {/* Profile Picture Upload Section: Sanaullah */}
                <div className="p-5 bg-slate-50 border border-slate-200/80 rounded-2xl space-y-4">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-bold text-slate-800">
                      Sanaullah — Avatar / Profile Photo
                    </label>
                    <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 font-mono text-[10px] font-bold rounded">
                      LEAD AI / ML ENGINEER
                    </span>
                  </div>

                  <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                    <div className="relative group shrink-0">
                      <img
                        src={sanaAvatar}
                        alt={sanaName}
                        className="w-24 h-24 rounded-2xl object-cover ring-4 ring-indigo-500/20 border border-slate-200 shadow-md"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src =
                            'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=400&auto=format&fit=crop&q=80';
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => devFileInputRef.current?.click()}
                        className="absolute inset-0 bg-slate-900/60 text-white rounded-2xl opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center text-[10px] font-bold transition gap-1"
                      >
                        <Camera className="w-5 h-5" />
                        <span>Change Photo</span>
                      </button>
                    </div>

                    <div className="space-y-2 flex-1 w-full">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => devFileInputRef.current?.click()}
                          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs flex items-center gap-2 transition shadow-sm"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          <span>Upload Image to Cloudinary</span>
                        </button>
                        <input
                          ref={devFileInputRef}
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={handleDevAvatarFileUpload}
                        />
                        <span className="text-[11px] text-slate-400">Supports PNG, JPG, WEBP, SVG</span>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[11px] font-semibold text-slate-500 block">Or enter image URL directly:</label>
                        <input
                          type="text"
                          value={sanaAvatar}
                          onChange={(e) => setSanaAvatar(e.target.value)}
                          placeholder="https://..."
                          className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono text-slate-800 focus:outline-none focus:border-indigo-600"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Form Fields: Sanaullah */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
                  <div className="space-y-1">
                    <label className="font-bold text-slate-700 block">Full Name *</label>
                    <div className="relative">
                      <UserIcon className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                      <input
                        type="text"
                        required
                        value={sanaName}
                        onChange={(e) => setSanaName(e.target.value)}
                        placeholder="Sanaullah"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-xs font-semibold text-slate-900 focus:outline-none focus:border-indigo-600"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="font-bold text-slate-700 block">Professional Title / Role *</label>
                    <div className="relative">
                      <Code2 className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                      <input
                        type="text"
                        required
                        value={sanaTitle}
                        onChange={(e) => setSanaTitle(e.target.value)}
                        placeholder="Lead AI / ML Systems Engineer"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-xs font-semibold text-slate-900 focus:outline-none focus:border-indigo-600"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="font-bold text-slate-700 block">GitHub Profile Repository URL *</label>
                    <div className="relative">
                      <Github className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                      <input
                        type="url"
                        required
                        value={sanaGithub}
                        onChange={(e) => setSanaGithub(e.target.value)}
                        placeholder="https://github.com/sanaullah-ai"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-xs font-mono text-slate-900 focus:outline-none focus:border-indigo-600"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="font-bold text-slate-700 block">HuggingFace Model Hub Profile URL *</label>
                    <div className="relative">
                      <Brain className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                      <input
                        type="url"
                        required
                        value={sanaHuggingface}
                        onChange={(e) => setSanaHuggingface(e.target.value)}
                        placeholder="https://huggingface.co/sanaullah7964"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-xs font-mono text-slate-900 focus:outline-none focus:border-indigo-600"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="font-bold text-slate-700 block">Contact Email Address *</label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                      <input
                        type="email"
                        required
                        value={sanaEmail}
                        onChange={(e) => setSanaEmail(e.target.value)}
                        placeholder="sanaullah786shah92@gmail.com"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-xs font-medium text-slate-900 focus:outline-none focus:border-indigo-600"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="font-bold text-slate-700 block">Key Technical Skills (Comma-Separated)</label>
                    <input
                      type="text"
                      value={sanaSkills}
                      onChange={(e) => setSanaSkills(e.target.value)}
                      placeholder="Python, PyTorch, Generative AI, LLMs & SLMs, Dense Vector Search"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono text-slate-900 focus:outline-none focus:border-indigo-600"
                    />
                  </div>

                  <div className="space-y-1 md:col-span-2">
                    <label className="font-bold text-slate-700 block">Engineering Bio / Profile Summary</label>
                    <textarea
                      rows={3}
                      value={sanaBio}
                      onChange={(e) => setSanaBio(e.target.value)}
                      placeholder="Specialized in deep learning architectures, small language models (SLMs)..."
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs font-medium text-slate-900 focus:outline-none focus:border-indigo-600"
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Profile Picture Upload Section: Khawaja Touseeq */}
                <div className="p-5 bg-slate-50 border border-slate-200/80 rounded-2xl space-y-4">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-bold text-slate-800">
                      Khawaja Touseeq — Avatar / Profile Photo
                    </label>
                    <span className="px-2 py-0.5 bg-indigo-100 text-indigo-800 font-mono text-[10px] font-bold rounded">
                      LEAD WEB DEVELOPER
                    </span>
                  </div>

                  <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                    <div className="relative group shrink-0">
                      <img
                        src={toseeqAvatar}
                        alt={toseeqName}
                        className="w-24 h-24 rounded-2xl object-cover ring-4 ring-indigo-500/20 border border-slate-200 shadow-md"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src =
                            'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&auto=format&fit=crop&q=80';
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => devFileInputRef.current?.click()}
                        className="absolute inset-0 bg-slate-900/60 text-white rounded-2xl opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center text-[10px] font-bold transition gap-1"
                      >
                        <Camera className="w-5 h-5" />
                        <span>Change Photo</span>
                      </button>
                    </div>

                    <div className="space-y-2 flex-1 w-full">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => devFileInputRef.current?.click()}
                          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs flex items-center gap-2 transition shadow-sm"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          <span>Upload Image to Cloudinary</span>
                        </button>
                        <input
                          ref={devFileInputRef}
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={handleDevAvatarFileUpload}
                        />
                        <span className="text-[11px] text-slate-400">Supports PNG, JPG, WEBP, SVG</span>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[11px] font-semibold text-slate-500 block">Or enter image URL directly:</label>
                        <input
                          type="text"
                          value={toseeqAvatar}
                          onChange={(e) => setToseeqAvatar(e.target.value)}
                          placeholder="https://..."
                          className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono text-slate-800 focus:outline-none focus:border-indigo-600"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Form Fields: Khawaja Touseeq */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
                  <div className="space-y-1">
                    <label className="font-bold text-slate-700 block">Full Name *</label>
                    <div className="relative">
                      <UserIcon className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                      <input
                        type="text"
                        required
                        value={toseeqName}
                        onChange={(e) => setToseeqName(e.target.value)}
                        placeholder="Khawaja Touseeq"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-xs font-semibold text-slate-900 focus:outline-none focus:border-indigo-600"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="font-bold text-slate-700 block">Professional Title / Role *</label>
                    <div className="relative">
                      <Code2 className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                      <input
                        type="text"
                        required
                        value={toseeqTitle}
                        onChange={(e) => setToseeqTitle(e.target.value)}
                        placeholder="Lead Full-Stack Web Developer & UI/UX Architect"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-xs font-semibold text-slate-900 focus:outline-none focus:border-indigo-600"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="font-bold text-slate-700 block">GitHub Profile Repository URL *</label>
                    <div className="relative">
                      <Github className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                      <input
                        type="url"
                        required
                        value={toseeqGithub}
                        onChange={(e) => setToseeqGithub(e.target.value)}
                        placeholder="https://github.com/khawaja-touseeq"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-xs font-mono text-slate-900 focus:outline-none focus:border-indigo-600"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="font-bold text-slate-700 block">HuggingFace Model Hub Profile URL *</label>
                    <div className="relative">
                      <Brain className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                      <input
                        type="url"
                        required
                        value={toseeqHuggingface}
                        onChange={(e) => setToseeqHuggingface(e.target.value)}
                        placeholder="https://huggingface.co/khawajatoseeq"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-xs font-mono text-slate-900 focus:outline-none focus:border-indigo-600"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="font-bold text-slate-700 block">Contact Email Address *</label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                      <input
                        type="email"
                        required
                        value={toseeqEmail}
                        onChange={(e) => setToseeqEmail(e.target.value)}
                        placeholder="khawajatouseeq@gmail.com"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-xs font-medium text-slate-900 focus:outline-none focus:border-indigo-600"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="font-bold text-slate-700 block">Key Technical Skills (Comma-Separated)</label>
                    <input
                      type="text"
                      value={toseeqSkills}
                      onChange={(e) => setToseeqSkills(e.target.value)}
                      placeholder="React 18, TypeScript, Node.js, Express, Tailwind CSS, MongoDB Atlas"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono text-slate-900 focus:outline-none focus:border-indigo-600"
                    />
                  </div>

                  <div className="space-y-1 md:col-span-2">
                    <label className="font-bold text-slate-700 block">Engineering Bio / Profile Summary</label>
                    <textarea
                      rows={3}
                      value={toseeqBio}
                      onChange={(e) => setToseeqBio(e.target.value)}
                      placeholder="Specialized in modern full-stack web engineering, scalable React & TypeScript..."
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs font-medium text-slate-900 focus:outline-none focus:border-indigo-600"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Live Homepage Preview Box (Both Engineers Side-by-Side) */}
            <div className="p-5 bg-slate-50 text-slate-800 rounded-2xl border border-slate-200 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
                <span className="text-[11px] font-mono text-blue-700 font-bold uppercase flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-blue-600" /> Live Engineering Team Homepage Preview
                </span>
                <span className="text-[10px] text-slate-500">Updates live when saved</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Sanaullah Card Preview */}
                <div className="p-4 bg-white rounded-xl border border-slate-200 flex items-start gap-3 shadow-xs">
                  <img
                    src={sanaAvatar}
                    alt={sanaName}
                    className="w-14 h-14 rounded-xl object-cover ring-1 ring-slate-200 shrink-0"
                  />
                  <div className="space-y-1">
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-slate-900 text-xs">{sanaName || 'Sanaullah'}</span>
                      <span className="px-1.5 py-0.2 bg-emerald-50 text-emerald-700 text-[8px] font-mono rounded border border-emerald-200">
                        LEAD AI / ML
                      </span>
                    </div>
                    <p className="text-[11px] text-blue-700 font-medium">{sanaTitle}</p>
                    <p className="text-[10px] text-slate-600 line-clamp-2">{sanaBio}</p>
                    <div className="pt-1 flex flex-wrap gap-2 text-[10px] font-mono text-slate-500">
                      <span className="text-blue-600">{sanaGithub.replace(/^https?:\/\//, '')}</span>
                      <span>•</span>
                      <span>{sanaEmail}</span>
                    </div>
                  </div>
                </div>

                {/* Khawaja Touseeq Card Preview */}
                <div className="p-4 bg-white rounded-xl border border-slate-200 flex items-start gap-3 shadow-xs">
                  <img
                    src={toseeqAvatar}
                    alt={toseeqName}
                    className="w-14 h-14 rounded-xl object-cover ring-1 ring-slate-200 shrink-0"
                  />
                  <div className="space-y-1">
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-slate-900 text-xs">{toseeqName || 'Khawaja Touseeq'}</span>
                      <span className="px-1.5 py-0.2 bg-indigo-50 text-indigo-700 text-[8px] font-mono rounded border border-indigo-200">
                        LEAD WEB
                      </span>
                    </div>
                    <p className="text-[11px] text-blue-700 font-medium">{toseeqTitle}</p>
                    <p className="text-[10px] text-slate-600 line-clamp-2">{toseeqBio}</p>
                    <div className="pt-1 flex flex-wrap gap-2 text-[10px] font-mono text-slate-500">
                      <span className="text-blue-600">{toseeqGithub.replace(/^https?:\/\//, '')}</span>
                      <span>•</span>
                      <span>{toseeqEmail}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                className="px-6 py-3 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl shadow-xs flex items-center gap-2 transition"
              >
                <Check className="w-4 h-4" />
                <span>Save &amp; Publish Engineering Team Profiles</span>
              </button>
            </div>
          </div>
        </form>
      )}

      {/* TAB 10: CUSTOM HUGGING FACE ONNX MODELS & HEALTH DIAGNOSTICS */}
      {activeTab === 'ml-diagnostics' && !hiddenTabs.includes('ml-diagnostics') && (
        <div className="space-y-6 animate-fade-in">
          {/* Header Card */}
          <div className="p-6 bg-slate-900 rounded-3xl text-white border border-slate-800 shadow-xs relative overflow-hidden">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <Brain className="w-6 h-6 text-indigo-400" />
                  <h2 className="text-xl font-bold tracking-tight">AuraATS Hugging Face Models &amp; ONNX Diagnostics</h2>
                </div>
                <p className="text-xs text-slate-300 max-w-3xl leading-relaxed">
                  Verified model cards, architecture specs, and live runtime inspection for custom fine-tuned repositories:{' '}
                  <a
                    href="https://huggingface.co/sanaullah7964/AuraATS-Resume-Parser-MiniLM-V3"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-indigo-300 hover:text-indigo-200 underline font-mono"
                  >
                    sanaullah7964/AuraATS-Resume-Parser-MiniLM-V3
                  </a>{' '}
                  and{' '}
                  <a
                    href="https://huggingface.co/sanaullah7964/AuraATS-Semantic-MiniLM-V1"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-indigo-300 hover:text-indigo-200 underline font-mono"
                  >
                    sanaullah7964/AuraATS-Semantic-MiniLM-V1
                  </a>.
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => fetchMlHealth(true)}
                  disabled={isLoadingMlHealth}
                  className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold rounded-xl border border-slate-700 flex items-center gap-1.5 transition"
                >
                  <RefreshCw className={`w-3.5 h-3.5 text-indigo-400 ${isLoadingMlHealth ? 'animate-spin' : ''}`} />
                  <span>Refresh Runtime Health</span>
                </button>
              </div>
            </div>

            {mlHealth && (!mlHealth.models?.parserV3?.onnxWeightsPresent || !mlHealth.models?.semanticV1?.onnxWeightsPresent) && (
              <div className="mt-4 p-3 rounded-xl bg-amber-950/60 border border-amber-700/60 text-[11px] text-amber-200 flex flex-wrap items-center justify-between gap-2">
                <span>
                  <strong>Runtime Notice:</strong> Configs, tokenizers, and manifests are present locally, while large <code>.onnx</code> binary weights are not downloaded in this container — requests cascade through Remote Kaggle FastAPI (if configured) and Native/Deterministic fallback.
                </span>
                <span className="font-mono text-amber-300">
                  {mlHealth.remoteInference?.inferenceAuthorized
                    ? 'Remote FastAPI Ready'
                    : mlHealth.remoteInference?.reachable
                    ? 'Tunnel Online • Fallback Guard Active'
                    : 'Fallback Active'}
                </span>
              </div>
            )}
          </div>

          {/* Two Model Diagnostic Cards Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Model 1: Parser MiniLM V3-A */}
            {(() => {
              const pInfo = mlHealth?.models?.parserV3;
              const statusBadge =
                pInfo?.status === 'ready'
                  ? { label: 'ONNX SESSION READY', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' }
                  : pInfo?.onnxWeightsPresent
                  ? { label: 'ONNX STANDBY (ON DISK)', cls: 'bg-indigo-50 text-indigo-700 border-indigo-200' }
                  : pInfo?.status === 'remote_ready'
                  ? { label: 'REMOTE FASTAPI READY', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' }
                  : pInfo?.status === 'disabled'
                  ? { label: 'DISABLED BY FLAG', cls: 'bg-slate-100 text-slate-600 border-slate-200' }
                  : { label: 'MANIFEST ONLY • FALLBACK ACTIVE', cls: 'bg-amber-50 text-amber-800 border-amber-200' };
              return (
                <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
                  <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-bold text-slate-900 text-sm">AuraATS Resume Parser — MiniLM V3-A</h3>
                        <span className="px-2 py-0.5 bg-indigo-50 text-indigo-700 text-[10px] font-mono font-bold rounded-md border border-indigo-200">
                          BertForTokenClassification
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        12 Layers • Hidden: 384 • 12 Heads • 33,222,555 Params • 27 BIO Labels / 13 Entities
                      </p>
                      <a
                        href="https://huggingface.co/sanaullah7964/AuraATS-Resume-Parser-MiniLM-V3"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[11px] text-indigo-600 hover:underline font-mono mt-0.5 inline-block"
                      >
                        huggingface.co/sanaullah7964/AuraATS-Resume-Parser-MiniLM-V3
                      </a>
                    </div>
                    <span className={`px-2.5 py-1 text-[10px] font-bold rounded-lg border font-mono shrink-0 ${statusBadge.cls}`}>
                      {statusBadge.label}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                    <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200/60">
                      <span className="text-[10px] text-slate-400 block font-medium">FP32 ONNX (1,024 nodes)</span>
                      <span className="font-bold text-slate-800 font-mono">126.97 MiB</span>
                    </div>
                    <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200/60">
                      <span className="text-[10px] text-slate-400 block font-medium">Dynamic INT8 (-74.58%)</span>
                      <span className="font-bold text-slate-800 font-mono">32.28 MiB</span>
                    </div>
                    <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200/60">
                      <span className="text-[10px] text-slate-400 block font-medium">CPU Mean / Window (B1)</span>
                      <span className="font-bold text-emerald-600 font-mono">46.84 / 39.97 ms</span>
                    </div>
                  </div>

                  <div className="space-y-1.5 text-slate-600 font-mono text-[11px] bg-slate-50 p-3 rounded-xl border border-slate-200/60">
                    <div><strong>Init Base:</strong> sanaullah7964/AuraATS-Resume-Parser-MiniLM-V2 (Exp A, 4 epochs, LR 1e-5)</div>
                    <div><strong>Tensors:</strong> [{pInfo?.inputNames?.join(', ') || 'input_ids, attention_mask'}] → [{pInfo?.outputNames?.join(', ') || 'logits'}] ([1, seq, 27])</div>
                    <div>
                      <strong>Dev-Val Strict F1 (oksomu/resume-ner, 652 docs / 14,596 spans):</strong>{' '}
                      <span className="text-emerald-700 font-bold">FP32 97.08%</span> (P 96.87% / R 97.29%) •{' '}
                      <span className="text-indigo-700 font-bold">INT8 96.86%</span> (-0.22 pp)
                    </div>
                    <div>
                      <strong>Local Weight File ({pInfo?.modelFile || 'onnx/model.onnx'}):</strong>{' '}
                      {pInfo?.onnxWeightsPresent
                        ? <span className="text-emerald-700 font-bold">Present ({(pInfo.modelBytes / (1024 * 1024)).toFixed(2)} MiB on disk)</span>
                        : <span className="text-amber-700 font-bold">Not downloaded on disk (expected {( (pInfo?.expectedBytes || 133132845) / (1024 * 1024) ).toFixed(2)} MiB)</span>}
                    </div>
                    <div className="truncate"><strong>Manifest SHA-256:</strong> {pInfo?.sha256 || '179daf971e71fe31fb91f8d87161f1a20eae8820d274abec2cd19655405faaa3'}</div>
                    <div className="text-[10px] text-slate-500">
                      Caveats: LANGUAGE has 1 gold span (0% F1); independent external test &amp; full browser JSON parity are PENDING.
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-700">Precision:</span>
                      <button
                        type="button"
                        onClick={() => handleToggleMlPrecision('parser', 'fp32')}
                        className={`px-2.5 py-1 text-xs rounded-md font-mono font-bold transition ${
                          pInfo?.precision === 'fp32'
                            ? 'bg-indigo-600 text-white'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        FP32 (97.08% F1)
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleMlPrecision('parser', 'int8')}
                        className={`px-2.5 py-1 text-xs rounded-md font-mono font-bold transition ${
                          pInfo?.precision === 'int8'
                            ? 'bg-indigo-600 text-white'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        INT8 (96.86% F1)
                      </button>
                    </div>

                    <span className="text-[11px] text-slate-400 font-mono">Fallback: Self Engine</span>
                  </div>
                </div>
              );
            })()}

            {/* Model 2: Semantic MiniLM V1 */}
            {(() => {
              const sInfo = mlHealth?.models?.semanticV1;
              const statusBadge =
                sInfo?.status === 'ready'
                  ? { label: 'ONNX SESSION READY', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' }
                  : sInfo?.onnxWeightsPresent
                  ? { label: 'ONNX STANDBY (ON DISK)', cls: 'bg-blue-50 text-blue-700 border-blue-200' }
                  : sInfo?.status === 'remote_ready'
                  ? { label: 'REMOTE FASTAPI BRIDGE READY', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' }
                  : sInfo?.status === 'disabled'
                  ? { label: 'DISABLED BY FLAG', cls: 'bg-slate-100 text-slate-600 border-slate-200' }
                  : { label: 'MANIFEST ONLY • FALLBACK ACTIVE', cls: 'bg-amber-50 text-amber-800 border-amber-200' };
              return (
                <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
                  <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-bold text-slate-900 text-sm">AuraATS Semantic MiniLM V1</h3>
                        <span className="px-2 py-0.5 bg-blue-50 text-blue-700 text-[10px] font-mono font-bold rounded-md border border-blue-200">
                          MiniLM-L6 SENTENCE EMBEDDER
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        6 Layers • Hidden: 384 • 12 Heads • Mean Pooling • L2 Norm • Max 256 Tokens • Opset 17
                      </p>
                      <a
                        href="https://huggingface.co/sanaullah7964/AuraATS-Semantic-MiniLM-V1"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[11px] text-blue-600 hover:underline font-mono mt-0.5 inline-block"
                      >
                        huggingface.co/sanaullah7964/AuraATS-Semantic-MiniLM-V1
                      </a>
                    </div>
                    <span className={`px-2.5 py-1 text-[10px] font-bold rounded-lg border font-mono shrink-0 ${statusBadge.cls}`}>
                      {statusBadge.label}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                    <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200/60">
                      <span className="text-[10px] text-slate-400 block font-medium">FP32 ONNX Binary</span>
                      <span className="font-bold text-slate-800 font-mono">86.19 MiB</span>
                    </div>
                    <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200/60">
                      <span className="text-[10px] text-slate-400 block font-medium">Per-Ch INT8 (-35.02%)</span>
                      <span className="font-bold text-slate-800 font-mono">56.01 MiB</span>
                    </div>
                    <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200/60">
                      <span className="text-[10px] text-slate-400 block font-medium">CPU Median (64 / 256 tok)</span>
                      <span className="font-bold text-emerald-600 font-mono">14.35 / 65.51 ms</span>
                    </div>
                  </div>

                  <div className="space-y-1.5 text-slate-600 font-mono text-[11px] bg-slate-50 p-3 rounded-xl border border-slate-200/60">
                    <div><strong>Fine-Tuning:</strong> Triplet Margin Loss (m=0.15) on cnamuangtoun/resume-job-description-fit (5,330 train / 898 val, Ep 3, 88.82% triplet acc)</div>
                    <div>
                      <strong>Dev Eval (898 pairs):</strong>{' '}
                      <span className="text-emerald-700 font-bold">MRR 0.7896</span> •{' '}
                      <span className="text-blue-700 font-bold">nDCG@5 0.8174</span> •{' '}
                      <span className="text-indigo-700 font-bold">R@5 0.8266</span> • ROC-AUC 0.7966
                    </div>
                    <div>
                      <strong>Mean Cosine Fit:</strong> Good Fit <span className="text-emerald-700 font-bold">0.4062</span> | Potential 0.2859 | No Fit 0.1663
                    </div>
                    <div>
                      <strong>Local Weight File ({sInfo?.modelFile || 'onnx/model.onnx'}):</strong>{' '}
                      {sInfo?.onnxWeightsPresent
                        ? <span className="text-emerald-700 font-bold">Present ({(sInfo.modelBytes / (1024 * 1024)).toFixed(2)} MiB on disk)</span>
                        : <span className="text-amber-700 font-bold">Not downloaded on disk (harmonic hash fallback active)</span>}
                    </div>
                    <div className="text-[10px] text-slate-500">
                      Limitation: External rahulrajpu676 benchmark (122,560 pairs) showed domain shift (Spearman 0.1393 vs 0.1982 pretrained); Node.js WASM passed, browser eval Pending.
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-700">Precision:</span>
                      <button
                        type="button"
                        onClick={() => handleToggleMlPrecision('embedder', 'fp32')}
                        className={`px-2.5 py-1 text-xs rounded-md font-mono font-bold transition ${
                          sInfo?.precision === 'fp32'
                            ? 'bg-blue-600 text-white'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        FP32 (MRR 0.7897)
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleMlPrecision('embedder', 'int8')}
                        className={`px-2.5 py-1 text-xs rounded-md font-mono font-bold transition ${
                          sInfo?.precision === 'int8'
                            ? 'bg-blue-600 text-white'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        INT8 (MRR 0.7859)
                      </button>
                    </div>

                    <span className="text-[11px] text-slate-400 font-mono">Fallback: Harmonic 384-d</span>
                  </div>
                </div>
              );
            })()}
          </div>

          {/* Remote Kaggle FastAPI Fallback Bridge Panel */}
          {(() => {
            const remote = mlHealth?.remoteInference || mlHealth?.models?.remoteInference;
            const svc = remote?.serviceHealth;
            const auditRows = (remoteAuditCalls.length > 0 ? remoteAuditCalls : remote?.recentAudit) || [];

            return (
              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-5">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 pb-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Server className="w-5 h-5 text-emerald-600" />
                      <h3 className="font-bold text-slate-900 text-sm sm:text-base">
                        Remote Kaggle FastAPI Fallback Bridge
                      </h3>
                      <span
                        className={`px-2 py-0.5 text-[10px] font-mono font-bold rounded border ${
                          !remote?.configured
                            ? 'bg-slate-100 text-slate-600 border-slate-200'
                            : remote?.reachable && remote?.inferenceAuthorized === true
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : remote?.reachable && remote?.inferenceAuthorized === false
                            ? 'bg-amber-50 text-amber-800 border-amber-200'
                            : remote?.reachable
                            ? 'bg-blue-50 text-blue-700 border-blue-200'
                            : 'bg-rose-50 text-rose-700 border-rose-200'
                        }`}
                      >
                        {!remote?.configured
                          ? 'NOT CONFIGURED IN .ENV'
                          : remote?.reachable && remote?.inferenceAuthorized === true
                          ? 'HEALTHY & AUTHORIZED'
                          : remote?.reachable && remote?.inferenceAuthorized === false
                          ? 'HEALTH OK • API KEY REJECTED (401/403)'
                          : remote?.reachable
                          ? 'HEALTHY (/health 200 OK)'
                          : 'OFFLINE / TUNNEL EXPIRED'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500">
                      Configured via server <code className="bg-slate-100 px-1 rounded">.env</code> (<code className="bg-slate-100 px-1 rounded">AURAATS_REMOTE_ML_URL</code> &amp; <code className="bg-slate-100 px-1 rounded">AURAATS_REMOTE_ML_API_KEY</code>). Runs directly as a remote inference fallback tier alongside local ONNX, LLMs, and Native NLP without affecting existing pipelines.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {remote?.docsUrl && (
                      <a
                        href={remote.docsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl border border-slate-200 flex items-center gap-1.5 transition"
                      >
                        <Globe className="w-3.5 h-3.5 text-indigo-600" />
                        <span>Open FastAPI /docs</span>
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={handleProbeRemoteMlHealth}
                      disabled={isProbingRemoteHealth}
                      className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 transition"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 text-emerald-400 ${isProbingRemoteHealth ? 'animate-spin' : ''}`} />
                      <span>{isProbingRemoteHealth ? 'Probing /health...' : 'Probe Live /health'}</span>
                    </button>
                  </div>
                </div>

                {/* Auth / Circuit Breaker Alert Banner */}
                {remote?.authErrorDetail && (
                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <strong>Remote Inference Notice:</strong>{' '}
                      <span className="font-mono text-[11px]">{remote.authErrorDetail}</span>
                      <div className="text-[11px] text-amber-800 mt-0.5">
                        Primary pipeline continues working uninterrupted on Native/Deterministic &amp; LLM engines. Update <code>AURAATS_REMOTE_ML_URL</code> / <code>AURAATS_REMOTE_ML_API_KEY</code> in <code>.env</code> whenever Kaggle restarts.
                      </div>
                    </div>
                    {remote?.circuitBreaker?.active && (
                      <span className="px-2.5 py-1 bg-white border border-amber-300 rounded-lg font-mono text-[10px] font-bold shrink-0">
                        Cooldown: {remote.circuitBreaker.remainingSeconds}s
                      </span>
                    )}
                  </div>
                )}

                {/* Remote Health & Metrics Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                    <span className="text-[10px] text-slate-400 block font-medium">GET /health</span>
                    <span className={`font-bold font-mono ${remote?.reachable ? 'text-emerald-700' : 'text-rose-700'}`}>
                      {remote?.reachable ? `OK (${remote?.lastHealthLatencyMs ?? 0}ms)` : 'Unavailable'}
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                    <span className="text-[10px] text-slate-400 block font-medium">Parser Loaded</span>
                    <span className="font-bold font-mono text-slate-800">
                      {svc ? (svc.parser_loaded ? `Yes (${(svc.parser_versions || []).join('/')})` : 'No') : 'Unknown'}
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                    <span className="text-[10px] text-slate-400 block font-medium">Semantic Loaded</span>
                    <span className="font-bold font-mono text-slate-800">
                      {svc ? (svc.semantic_loaded ? `Yes (${(svc.semantic_versions || []).join('/')})` : 'No') : 'Unknown'}
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                    <span className="text-[10px] text-slate-400 block font-medium">.env Bearer Key</span>
                    <span className="font-bold font-mono text-slate-800">
                      {remote?.hasApiKey ? remote.maskedApiKey : 'Missing'}
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                    <span className="text-[10px] text-slate-400 block font-medium">Remote Hits / Calls</span>
                    <span className="font-bold font-mono text-indigo-700">
                      {remote?.metrics?.successfulInferenceCalls ?? 0} / {remote?.metrics?.totalCalls ?? 0}
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                    <span className="text-[10px] text-slate-400 block font-medium">Fallbacks / Avg Latency</span>
                    <span className="font-bold font-mono text-slate-800">
                      {remote?.metrics?.fallbackTriggers ?? 0} • {remote?.metrics?.avgLatencyMs ?? 0}ms
                    </span>
                  </div>
                </div>

                {/* Endpoint Specifications from OpenAPI /docs */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                      FastAPI Endpoint Contract (Synced with OpenAPI /docs)
                    </h4>
                    <span className="text-[11px] font-mono text-slate-500 truncate max-w-md" title={remote?.baseUrl || ''}>
                      Base: {remote?.baseUrl || 'Not configured in .env'}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    {(remote?.endpointsSpec || []).map((ep: any) => (
                      <div key={ep.path} className="p-3 rounded-xl bg-slate-50 border border-slate-200/70 text-[11px] space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono font-bold text-slate-900">
                            <span className="px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-800 mr-1.5 text-[10px]">{ep.method}</span>
                            {ep.path}
                          </span>
                          <span className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-bold border ${
                            ep.authRequired ? 'bg-amber-50 text-amber-800 border-amber-200' : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          }`}>
                            {ep.authRequired ? 'HTTPBearer' : 'Public'}
                          </span>
                        </div>
                        <p className="text-slate-600 leading-snug">{ep.summary}</p>
                        <div className="font-mono text-[10px] text-slate-500 truncate" title={ep.requestSchema}>
                          Payload: {ep.requestSchema}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Live Remote API Call Audit Table */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                      Live FastAPI Call Audit Log ({auditRows.length})
                    </h4>
                    <span className="text-[10px] text-slate-500 font-mono">
                      Zero PII logged • Auto-synced with System Audit Log
                    </span>
                  </div>
                  <div className="overflow-x-auto border border-slate-200 rounded-xl">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[10px]">
                          <th className="p-2.5">Time</th>
                          <th className="p-2.5">Endpoint</th>
                          <th className="p-2.5">Ver</th>
                          <th className="p-2.5">HTTP</th>
                          <th className="p-2.5">Latency</th>
                          <th className="p-2.5">Outcome</th>
                          <th className="p-2.5">Detail</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-slate-700">
                        {auditRows.slice(0, 12).map((row: any) => (
                          <tr key={row.id} className="hover:bg-slate-50/70">
                            <td className="p-2.5 font-mono text-[10px] text-slate-500 whitespace-nowrap">
                              {row.timestamp ? new Date(row.timestamp).toLocaleTimeString() : '-'}
                            </td>
                            <td className="p-2.5 font-mono font-bold text-[11px] text-slate-900">
                              {row.method} {row.endpoint}
                            </td>
                            <td className="p-2.5 font-mono text-[10px] uppercase">{row.modelVersion || '-'}</td>
                            <td className="p-2.5 font-mono text-[10px]">{row.statusCode ?? 'ERR'}</td>
                            <td className="p-2.5 font-mono text-[10px]">{row.latencyMs ?? 0}ms</td>
                            <td className="p-2.5">
                              <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold border ${
                                row.outcome === 'success' || row.outcome === 'health_ok'
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : row.outcome === 'auth_error'
                                  ? 'bg-amber-50 text-amber-800 border-amber-200'
                                  : 'bg-rose-50 text-rose-700 border-rose-200'
                              }`}>
                                {row.outcome}
                              </span>
                            </td>
                            <td className="p-2.5 font-mono text-[10px] text-slate-600 max-w-xs truncate" title={row.detail}>
                              {row.detail}
                            </td>
                          </tr>
                        ))}
                        {auditRows.length === 0 && (
                          <tr>
                            <td colSpan={7} className="p-4 text-center text-slate-400 text-xs">
                              Click &ldquo;Probe Live /health&rdquo; or run the Sandbox Playground below to capture live API audit telemetry.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Sandbox Live Execution Lab */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                  <Play className="w-4 h-4 text-emerald-600" />
                  Live Sandbox Inference Playground
                </h3>
                <p className="text-xs text-slate-500">
                  Executes <code>/api/ml/parse-v3</code>, <code>/api/ml/embed-v1</code>, and <code>/api/ml/remote-match</code> across Local ONNX, Remote Kaggle FastAPI, and Native/Hash fallback.
                </p>
              </div>

              <button
                type="button"
                onClick={handleRunSandboxMlTest}
                disabled={isRunningMlTest}
                className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-bold rounded-xl flex items-center justify-center gap-2 shadow-xs transition shrink-0"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{isRunningMlTest ? 'Running Inference...' : 'Run Parser + Embedder + Match'}</span>
              </button>
            </div>

            {/* Test Results Banner */}
            {mlTestResult && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 animate-fade-in">
                {/* Parser Result */}
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <strong className="text-slate-900 font-bold">Resume Parser V3</strong>
                    <span className={`text-[10px] font-mono px-2 py-0.5 rounded border ${
                      mlTestResult.parseRes?.isFallback
                        ? 'text-amber-800 bg-amber-50 border-amber-200'
                        : 'text-emerald-700 bg-emerald-50 border-emerald-200'
                    }`}>
                      {mlTestResult.parseRes?.executionSource === 'remote-fastapi'
                        ? `Remote FastAPI (${mlTestResult.parseRes?.latency?.fullDocumentMs ?? 0}ms)`
                        : mlTestResult.parseRes?.isFallback
                        ? `Fallback: ${mlTestResult.parseRes?.engineUsed || 'self'} (${mlTestResult.parseRes?.latency?.fullDocumentMs ?? 0}ms)`
                        : `${mlTestResult.parseRes?.latency?.warmInferenceMs ?? 0}ms Neural ONNX`}
                    </span>
                  </div>
                  <div className="space-y-1 text-slate-600">
                    <div>Engine: <strong className="font-mono">{mlTestResult.parseRes?.engineUsed}</strong> ({mlTestResult.parseRes?.executionSource || (mlTestResult.parseRes?.isFallback ? 'Fallback' : 'ONNX')})</div>
                    {mlTestResult.parseRes?.fallbackReason && (
                      <div className="text-[10px] text-amber-700 font-mono truncate" title={mlTestResult.parseRes.fallbackReason}>
                        Reason: {mlTestResult.parseRes.fallbackReason}
                      </div>
                    )}
                    <div>Candidate: <strong>{mlTestResult.parseRes?.parsed?.fullName}</strong></div>
                    <div>Skills: <strong>{mlTestResult.parseRes?.parsed?.extractedSkills?.technical?.slice(0, 6).join(', ') || 'None'}</strong></div>
                    <div>ATS Score: <strong>{mlTestResult.parseRes?.parsed?.atsHealthScore} / 100</strong></div>
                  </div>
                </div>

                {/* Embedder Result */}
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <strong className="text-slate-900 font-bold">Semantic MiniLM V1</strong>
                    <span className={`text-[10px] font-mono px-2 py-0.5 rounded border ${
                      mlTestResult.embedRes?.isNeural
                        ? 'text-blue-700 bg-blue-50 border-blue-200'
                        : 'text-amber-800 bg-amber-50 border-amber-200'
                    }`}>
                      {mlTestResult.embedRes?.dimensions || 384}-d • {mlTestResult.embedRes?.executionSource === 'remote-fastapi' ? 'Remote Neural' : mlTestResult.embedRes?.isNeural ? 'ONNX Neural' : 'Hash Fallback'}
                    </span>
                  </div>
                  <div className="space-y-1 text-slate-600">
                    <div>Model: <strong className="font-mono text-[10px]">{mlTestResult.embedRes?.model}</strong></div>
                    <div>
                      Source:{' '}
                      <strong className={mlTestResult.embedRes?.isNeural ? 'text-emerald-700' : 'text-amber-700'}>
                        {mlTestResult.embedRes?.executionSource || (mlTestResult.embedRes?.isNeural ? 'local-onnx' : 'fallback')}
                      </strong>
                    </div>
                    {mlTestResult.embedRes?.fallbackReason && (
                      <div className="text-[10px] text-amber-700 font-mono truncate" title={mlTestResult.embedRes.fallbackReason}>
                        Reason: {mlTestResult.embedRes.fallbackReason}
                      </div>
                    )}
                    <div>Latency: <strong>{mlTestResult.embedRes?.latencyMs ?? 0}ms</strong></div>
                    <div className="truncate font-mono text-[10px] text-slate-400">
                      Vector: [{mlTestResult.embedRes?.embedding?.slice(0, 5)?.map((v: number) => Number(v).toFixed(4)).join(', ')}...]
                    </div>
                  </div>
                </div>

                {/* Remote Match Direct Result */}
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <strong className="text-slate-900 font-bold">Remote /v1/match</strong>
                    <span className={`text-[10px] font-mono px-2 py-0.5 rounded border ${
                      mlTestResult.matchRes?.remoteMatch?.ok
                        ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
                        : 'text-amber-800 bg-amber-50 border-amber-200'
                    }`}>
                      {mlTestResult.matchRes?.remoteMatch?.ok
                        ? `Direct ${mlTestResult.matchRes?.directMatchPct ?? mlTestResult.matchRes?.remoteMatch?.matchPercentage ?? 0}%`
                        : `Local Cosine ${mlTestResult.matchRes?.localEmbedComparison?.cosinePercent ?? 0}%`}
                    </span>
                  </div>
                  <div className="space-y-1 text-slate-600">
                    <div>
                      Remote /v1/match:{' '}
                      <strong className={mlTestResult.matchRes?.remoteMatch?.ok ? 'text-emerald-700' : 'text-amber-700'}>
                        {mlTestResult.matchRes?.remoteMatch?.ok
                          ? `${mlTestResult.matchRes.remoteMatch.matchPercentage}% (${mlTestResult.matchRes.remoteMatch.fitLabel})`
                          : `Fallback (${mlTestResult.matchRes?.remoteMatch?.statusCode || 'NET'})`}
                      </strong>
                    </div>
                    {mlTestResult.matchRes?.remoteMatch?.error && (
                      <div className="text-[10px] text-amber-700 font-mono truncate" title={mlTestResult.matchRes.remoteMatch.error}>
                        Reason: {mlTestResult.matchRes.remoteMatch.error}
                      </div>
                    )}
                    <div>Local Cosine Baseline: <strong>{mlTestResult.matchRes?.localEmbedComparison?.cosinePercent ?? 0}%</strong></div>
                    <div>Direct Score Used: <strong>{mlTestResult.matchRes?.directMatchPct ?? mlTestResult.matchRes?.localEmbedComparison?.cosinePercent ?? 0}%</strong></div>
                    <div>Latency: <strong>{mlTestResult.matchRes?.remoteMatch?.latencyMs ?? 0}ms</strong></div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* HIDDEN ADMIN SYSTEM SETTINGS MODAL (Page Visibility + Live/Demo Shift + Purge + Parameters) */}
      {isSettingsOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-3xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden animate-fade-in">
            {/* Modal Header */}
            <div className="bg-slate-900 text-white px-6 py-5 flex items-center justify-between border-b border-slate-800 shrink-0">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-slate-800 border border-slate-700 rounded-xl">
                  <Settings className="w-5 h-5 text-blue-400" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-base sm:text-lg font-extrabold tracking-tight">Admin Control &amp; Page Visibility Settings</h2>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                      REAL-TIME DB SYNC
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400">
                    Control which admin tabs are visible globally across every deployed link, switch Live/Demo mode, and tune ATS policy.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsSettingsOpen(false)}
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition"
                aria-label="Close Settings"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-6 overflow-y-auto custom-scrollbar text-slate-900">
              {/* SECTION 1: DEPLOYMENT ENVIRONMENT & PURGE CONTROLS */}
              <div className="p-5 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border font-mono ${
                      systemMode === 'production'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-amber-50 text-amber-700 border-amber-200'
                    }`}>
                      {systemMode === 'production' ? '● LIVE PRODUCTION DEPLOYMENT ACTIVE' : '▲ SANDBOX DEMO & TESTING MODE ACTIVE'}
                    </span>
                    <h3 className="text-sm sm:text-base font-bold text-slate-900 mt-1.5">
                      {systemMode === 'production'
                        ? 'System Converted to Real Production Base for Live Users'
                        : 'System Currently Operating in Demo & Sandbox Testing Mode'}
                    </h3>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-slate-700">
                    <div className="flex items-center gap-1.5 bg-white px-2.5 py-1 rounded-lg border border-slate-200">
                      <Database className="w-3.5 h-3.5 text-emerald-600" />
                      <span>MongoDB: <strong className={mongoHealthy ? 'text-emerald-700' : 'text-amber-600'}>{mongoHealthy ? 'Connected' : 'Fallback'}</strong></span>
                    </div>
                    <div className="flex items-center gap-1.5 bg-white px-2.5 py-1 rounded-lg border border-slate-200">
                      <Upload className="w-3.5 h-3.5 text-blue-600" />
                      <span>Cloudinary: <strong className="text-blue-700">dvuy2z4ka</strong></span>
                    </div>
                    <div className="flex items-center gap-1.5 bg-white px-2.5 py-1 rounded-lg border border-slate-200">
                      <Bot className="w-3.5 h-3.5 text-purple-600" />
                      <span>Neural NLP Engine: <strong className="text-emerald-700">Active</strong></span>
                    </div>
                  </div>
                </div>

                <p className="text-xs text-slate-600 leading-relaxed">
                  {systemMode === 'production'
                    ? 'The entire AuraATS platform is live for real candidates and recruiters. Real user accounts register in MongoDB Atlas, upload resumes to Cloudinary, post live job requisitions, and submit real applications.'
                    : 'Contains pre-populated demo dummy profiles, test jobs, and candidate shortcuts for immediate evaluation and UI testing. Shift the system to Real Live Production or purge demo seed data below.'}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  {systemMode === 'demo' ? (
                    <button
                      type="button"
                      onClick={() => handleToggleSystemMode('production')}
                      disabled={isSwitchingMode}
                      className="px-4 py-3 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-xs flex items-center justify-center gap-2 transition"
                    >
                      <Globe className="w-4 h-4" />
                      <span>{isSwitchingMode ? 'Switching Mode...' : 'Shift Whole System to Real Live Production'}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleToggleSystemMode('demo')}
                      disabled={isSwitchingMode}
                      className="px-4 py-3 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-xs flex items-center justify-center gap-2 transition"
                    >
                      <RefreshCw className="w-4 h-4" />
                      <span>{isSwitchingMode ? 'Switching Mode...' : 'Switch Back to Testing & Sandbox Demo Mode'}</span>
                    </button>
                  )}

                  {confirmPurgeDemo ? (
                    <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-xl flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-rose-800">Purge sandbox demo data?</span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setConfirmPurgeDemo(false)}
                          className="px-2.5 py-1 bg-white border border-slate-200 text-slate-700 font-bold rounded-lg hover:bg-slate-50"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={handlePurgeDemoData}
                          className="px-2.5 py-1 bg-rose-600 text-white font-bold rounded-lg hover:bg-rose-700"
                        >
                          Confirm Purge
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmPurgeDemo(true)}
                      className="px-4 py-3 bg-white hover:bg-rose-50 text-rose-700 border border-slate-200 hover:border-rose-300 font-bold text-xs rounded-xl flex items-center justify-center gap-2 transition shadow-xs"
                    >
                      <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                      <span>Purge Demo Seed Data (Clean Initial DB)</span>
                    </button>
                  )}
                </div>
              </div>

              {/* SECTION 2: ADMIN PORTAL PAGE / TAB VISIBILITY CONTROLS */}
              <div className="p-5 rounded-2xl border border-slate-200 bg-white space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                      <Eye className="w-4 h-4 text-blue-600" />
                      <span>Admin Panel Pages Visibility Control (Global Real-Time)</span>
                    </h3>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Toggle any tab below to hide or show its navigation span across all active and deployed admin sessions.
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={isSavingVisibility}
                      onClick={() => handleSetVisibilityPreset(DEFAULT_HIDDEN_ADMIN_TABS, 'Restored default visibility (Parser Engine Selection hidden).')}
                      className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[11px] rounded-lg transition"
                    >
                      Reset Default
                    </button>
                    <button
                      type="button"
                      disabled={isSavingVisibility}
                      onClick={() => handleSetVisibilityPreset([], 'All admin tabs set to visible.')}
                      className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 font-bold text-[11px] rounded-lg transition"
                    >
                      Show All
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {ADMIN_PAGE_DEFINITIONS.map((page) => {
                    const isHidden = hiddenTabs.includes(page.id);
                    return (
                      <div
                        key={page.id}
                        className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 transition ${
                          isHidden
                            ? 'bg-slate-50 border-slate-200 opacity-80'
                            : 'bg-white border-slate-200 shadow-2xs'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-slate-900 truncate">{page.label}</span>
                            <span
                              className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-bold uppercase border shrink-0 ${
                                isHidden
                                  ? 'bg-amber-50 text-amber-700 border-amber-200'
                                  : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              }`}
                            >
                              {isHidden ? 'Hidden' : 'Visible'}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 truncate mt-0.5">{page.description}</p>
                        </div>

                        <button
                          type="button"
                          disabled={isSavingVisibility}
                          onClick={() => handleTogglePageVisibility(page.id)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 shrink-0 transition border ${
                            isHidden
                              ? 'bg-white hover:bg-emerald-50 text-slate-700 hover:text-emerald-700 border-slate-300'
                              : 'bg-slate-900 hover:bg-slate-800 text-white border-slate-900'
                          }`}
                        >
                          {isHidden ? (
                            <>
                              <Eye className="w-3.5 h-3.5" />
                              <span>Show</span>
                            </>
                          ) : (
                            <>
                              <EyeOff className="w-3.5 h-3.5" />
                              <span>Hide</span>
                            </>
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* SECTION 3: GLOBAL ATS POLICY & PARSER PARAMETERS */}
              <div className="p-5 rounded-2xl border border-slate-200 bg-white space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                      <SlidersHorizontal className="w-4 h-4 text-indigo-600" />
                      <span>Global ATS Policy &amp; Engine Parameters</span>
                    </h3>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Configure match score threshold, automatic deterministic fallback, and active parser engine.
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={isSavingParams}
                    onClick={handleSaveSettingsParams}
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 shadow-xs transition"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{isSavingParams ? 'Saving...' : 'Save Parameters'}</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                  <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="font-bold text-slate-800">Match Guard Threshold</label>
                      <span className="font-mono font-extrabold text-indigo-600">≥ {thresholdDraft}%</span>
                    </div>
                    <input
                      type="range"
                      min={50}
                      max={95}
                      step={5}
                      value={thresholdDraft}
                      onChange={(e) => setThresholdDraft(Number(e.target.value))}
                      className="w-full accent-indigo-600 cursor-pointer"
                    />
                    <p className="text-[10px] text-slate-500">Minimum ATS match percentage required for direct applications.</p>
                  </div>

                  <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="font-bold text-slate-800">Auto-Fallback Safety</label>
                      <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border ${
                        autoFallbackDraft
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-slate-100 text-slate-600 border-slate-200'
                      }`}>
                        {autoFallbackDraft ? 'ENABLED' : 'DISABLED'}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setAutoFallbackDraft((prev) => !prev)}
                      className={`w-full py-2 rounded-lg font-bold text-xs border transition ${
                        autoFallbackDraft
                          ? 'bg-emerald-600 text-white border-emerald-600 hover:bg-emerald-700'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                      }`}
                    >
                      {autoFallbackDraft ? 'Disable Auto-Fallback' : 'Enable Auto-Fallback'}
                    </button>
                    <p className="text-[10px] text-slate-500">Automatically fall back to Native Self Engine on timeout or missing weights.</p>
                  </div>

                  <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                    <label className="font-bold text-slate-800 block">Default Parser Engine</label>
                    <select
                      value={['self', 'minilm-v3', 'hybrid', 'auto'].includes(config.activeEngine) ? config.activeEngine : 'auto'}
                      onChange={(e) => handleSelectEngine(e.target.value as ParserEngineType | 'auto')}
                      disabled={updatingEngine}
                      className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-2 text-xs font-bold text-slate-800 focus:outline-none focus:border-indigo-500"
                    >
                      <option value="auto">Adaptive Neural Auto Router</option>
                      <option value="self">In-House Native AI Engine</option>
                      <option value="minilm-v3">AuraATS MiniLM V3 (Local ONNX)</option>
                      <option value="hybrid">SaaS Hybrid Ensemble Engine</option>
                    </select>
                    <p className="text-[10px] text-slate-500">Global backend parsing router persisted in MongoDB.</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleVacuumDatabase}
                  disabled={isVacuuming}
                  className="px-3.5 py-2 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 font-bold text-xs rounded-xl flex items-center gap-1.5 transition"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isVacuuming ? 'animate-spin' : ''}`} />
                  <span>{isVacuuming ? 'Running DB Vacuum...' : 'Run DB Vacuum'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => fetchAdminConfig()}
                  className="px-3.5 py-2 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 font-bold text-xs rounded-xl flex items-center gap-1.5 transition"
                >
                  <Database className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Sync from DB</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => setIsSettingsOpen(false)}
                className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl transition"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
