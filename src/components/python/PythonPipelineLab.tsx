import React, { useState, useEffect } from 'react';
import {
  Terminal,
  Cpu,
  Layers,
  FileCode,
  Play,
  ShieldCheck,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Download,
  Copy,
  Check,
  BarChart3,
  ExternalLink,
  BookOpen,
  RefreshCw,
  Search,
  Database,
  Sliders,
  ChevronRight,
  Code2,
  Atom,
  Lock
} from 'lucide-react';

interface PythonPipelineLabProps {
  onBackToDashboard: () => void;
}

interface PythonFileInfo {
  fileName: string;
  path: string;
  category: string;
  description: string;
  content: string;
  lineCount: number;
  bytes: number;
}

export const PythonPipelineLab: React.FC<PythonPipelineLabProps> = ({ onBackToDashboard }) => {
  const [activeTab, setActiveTab] = useState<'runner' | 'ablations' | 'models' | 'atlas' | 'code'>('runner');
  
  // Status state
  const [statusLoading, setStatusLoading] = useState(true);
  const [runtimeStatus, setRuntimeStatus] = useState<any>(null);

  // Live Pipeline Runner state
  const [runningPipeline, setRunningPipeline] = useState(false);
  const [pipelineResult, setPipelineResult] = useState<any>(null);
  const [sampleType, setSampleType] = useState<'ml' | 'fullstack' | 'devops'>('ml');
  
  const [customResume, setCustomResume] = useState(`Zayd Al-Mansoor
Email: zayd.mansoor@example.com
Phone: +92 300 9876543
CNIC: 42101-5544332-1
Location: Sector F-7, Islamabad
Experience: 3.5 years of professional software and machine learning engineering.
Summary:
- Developed and deployed deep learning pipelines using Python and PyTorch.
- Built high-performance backend microservices with FastAPI and Docker.
- Orchestrated container clusters and managed PostgreSQL and Redis databases.
- Integrated LLM retrieval augmented generation (RAG) pipelines with vector search.
Education:
- Bachelor of Science in Computer Science, FAST NUCES, 2022.
Certifications:
- DeepLearning.AI Specialization`);

  const [customRole, setCustomRole] = useState("Machine Learning Engineer");
  const [requiredSkills, setRequiredSkills] = useState("Python, PyTorch, Docker, Machine Learning");
  const [preferredSkills, setPreferredSkills] = useState("Kubernetes, MLOps, Vector DB");

  // Code Explorer state
  const [pythonFiles, setPythonFiles] = useState<PythonFileInfo[]>([]);
  const [selectedFile, setSelectedFile] = useState<PythonFileInfo | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [loadingFiles, setLoadingFiles] = useState(false);

  // Ablations & Model Specs state
  const [ablationData, setAblationData] = useState<any>(null);
  const [loadingAblation, setLoadingAblation] = useState(false);
  const [modelSpecData, setModelSpecData] = useState<any>(null);
  const [loadingModelSpec, setLoadingModelSpec] = useState(false);

  // MongoDB Atlas Vector Search state
  const [atlasQuery, setAtlasQuery] = useState("Full-Stack React, Node.js and TypeScript Engineer");
  const [atlasTarget, setAtlasTarget] = useState<'candidates' | 'jobs'>('candidates');
  const [atlasVectorPath, setAtlasVectorPath] = useState<'embedding' | 'skillsEmbedding'>('embedding');
  const [atlasLimit, setAtlasLimit] = useState(6);
  const [atlasExpFilter, setAtlasExpFilter] = useState(0);
  const [atlasSearching, setAtlasSearching] = useState(false);
  const [atlasResult, setAtlasResult] = useState<any>(null);
  const [atlasIndexSpec, setAtlasIndexSpec] = useState<any>(null);
  const [atlasVectorStats, setAtlasVectorStats] = useState<any>(null);
  const [syncingAtlasVectors, setSyncingAtlasVectors] = useState(false);
  const [copiedIndexSpec, setCopiedIndexSpec] = useState(false);

  // Fetch status on load
  useEffect(() => {
    fetchRuntimeStatus();
    fetchPythonFiles();
    fetchAblations();
    fetchModelSpecs();
    fetchAtlasIndexSpec();
    fetchAtlasVectorStatus();
  }, []);

  const fetchAtlasIndexSpec = async () => {
    try {
      const res = await fetch('/api/vector-search/index-spec');
      const data = await res.json();
      setAtlasIndexSpec(data);
    } catch (e) {
      console.error('Atlas spec error:', e);
    }
  };

  const fetchAtlasVectorStatus = async () => {
    try {
      const res = await fetch('/api/vector-search/status', { cache: 'no-store' });
      const data = await res.json();
      if (data?.success) setAtlasVectorStats(data);
    } catch (e) {
      console.error('Atlas status error:', e);
    }
  };

  const handleSyncAtlasVectors = async () => {
    setSyncingAtlasVectors(true);
    try {
      const res = await fetch('/api/vector-search/sync-all', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ensureIndexes: true }),
      });
      const data = await res.json();
      if (data?.health) setAtlasVectorStats(data.health);
      await fetchAtlasIndexSpec();
    } catch (e) {
      console.error('Atlas vector sync error:', e);
    } finally {
      setSyncingAtlasVectors(false);
    }
  };

  const handleRunAtlasVectorSearch = async () => {
    setAtlasSearching(true);
    try {
      const endpoint =
        atlasTarget === 'jobs'
          ? '/api/vector-search/match-jobs'
          : '/api/vector-search/match-candidates';
      const payload: Record<string, any> = {
        queryText: atlasQuery,
        limit: atlasLimit,
        vectorPath: atlasVectorPath,
      };
      if (atlasTarget === 'candidates' && atlasExpFilter > 0) {
        payload.filter = { totalExperienceYears: { $gte: atlasExpFilter } };
      }
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      setAtlasResult(data);
    } catch (e) {
      console.error('Atlas search error:', e);
    } finally {
      setAtlasSearching(false);
    }
  };

  const fetchRuntimeStatus = async () => {
    setStatusLoading(true);
    try {
      const res = await fetch('/api/python/status');
      const data = await res.json();
      setRuntimeStatus(data);
    } catch (e) {
      console.error('Status fetch error:', e);
    } finally {
      setStatusLoading(false);
    }
  };

  const fetchPythonFiles = async () => {
    setLoadingFiles(true);
    try {
      const res = await fetch('/api/python/code/files');
      const data = await res.json();
      if (data.files && data.files.length > 0) {
        setPythonFiles(data.files);
        setSelectedFile(data.files[0]);
      }
    } catch (e) {
      console.error('Files fetch error:', e);
    } finally {
      setLoadingFiles(false);
    }
  };

  const fetchAblations = async () => {
    setLoadingAblation(true);
    try {
      const res = await fetch('/api/python/ablation/run');
      const data = await res.json();
      setAblationData(data);
    } catch (e) {
      console.error('Ablation fetch error:', e);
    } finally {
      setLoadingAblation(false);
    }
  };

  const fetchModelSpecs = async () => {
    setLoadingModelSpec(true);
    try {
      const res = await fetch('/api/python/models/info');
      const data = await res.json();
      setModelSpecData(data);
    } catch (e) {
      console.error('Model spec fetch error:', e);
    } finally {
      setLoadingModelSpec(false);
    }
  };

  const handleApplyPreset = (preset: 'ml' | 'fullstack' | 'devops') => {
    setSampleType(preset);
    if (preset === 'ml') {
      setCustomRole("Machine Learning Engineer");
      setRequiredSkills("Python, PyTorch, Docker, Machine Learning");
      setPreferredSkills("Kubernetes, MLOps, Vector DB");
      setCustomResume(`Zayd Al-Mansoor
Email: zayd.mansoor@example.com
Phone: +92 300 9876543
CNIC: 42101-5544332-1
Location: Sector F-7, Islamabad
Experience: 3.5 years of professional software and machine learning engineering.
Summary:
- Developed and deployed deep learning pipelines using Python and PyTorch.
- Built high-performance backend microservices with FastAPI and Docker.
- Orchestrated container clusters and managed PostgreSQL and Redis databases.
- Integrated LLM retrieval augmented generation (RAG) pipelines with vector search.
Education:
- Bachelor of Science in Computer Science, FAST NUCES, 2022.`);
    } else if (preset === 'fullstack') {
      setCustomRole("Senior Full-Stack Engineer");
      setRequiredSkills("TypeScript, React, Node.js, Express, MongoDB");
      setPreferredSkills("Docker, Tailwind CSS, Redis");
      setCustomResume(`Amina Tariq
Email: amina.tariq@example.com
Phone: +92 321 4455667
CNIC: 35202-1122334-2
Address: Block C, Gulberg, Lahore
Experience: 4 years building enterprise web applications.
Summary:
- Developed responsive frontends using React, Next.js, and Tailwind CSS.
- Designed secure RESTful microservices with Node.js, Express, and TypeScript.
- Managed MongoDB Atlas database clusters, indexing, and Redis caching layers.
Education:
- BS Computer Science, LUMS, 2021.`);
    } else {
      setCustomRole("Cloud DevOps Architect");
      setRequiredSkills("Docker, Kubernetes, AWS, CI/CD, Linux");
      setPreferredSkills("Terraform, Python, Prometheus");
      setCustomResume(`Bilal Farooq
Email: bilal.farooq@example.com
Phone: +92 333 8877665
CNIC: 61101-7788990-3
Location: Blue Area, Islamabad
Experience: 5 years in cloud infrastructure, automation and SRE.
Summary:
- Architected multi-region AWS cloud infrastructure using Terraform and CloudFormation.
- Managed production Kubernetes (EKS) clusters with Helm charts and zero-downtime rolling updates.
- Built end-to-end CI/CD pipelines with GitHub Actions and Docker container scanning.
Education:
- BS Software Engineering, NUST, 2020.`);
    }
  };

  const handleRunPipeline = async () => {
    setRunningPipeline(true);
    try {
      const payload = {
        resume: customResume,
        target_role: customRole,
        required_skills: requiredSkills.split(',').map(s => s.trim()).filter(Boolean),
        preferred_skills: preferredSkills.split(',').map(s => s.trim()).filter(Boolean)
      };

      const res = await fetch('/api/python/pipeline/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      setPipelineResult(data);
    } catch (e) {
      console.error('Pipeline run error:', e);
    } finally {
      setRunningPipeline(false);
    }
  };

  const handleCopyCode = () => {
    if (!selectedFile) return;
    navigator.clipboard.writeText(selectedFile.content);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 font-sans pb-16">
      {/* Top Header Bar */}
      <div className="bg-slate-950/80 backdrop-blur-md border-b border-slate-800 sticky top-0 z-30 px-4 sm:px-8 py-3.5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-500 via-indigo-600 to-blue-500 p-0.5 flex items-center justify-center shadow-lg shadow-indigo-500/20">
            <div className="w-full h-full bg-slate-950 rounded-[10px] flex items-center justify-center">
              <Terminal className="w-5 h-5 text-amber-400" />
            </div>
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg font-bold text-white tracking-tight">
                Python AI Models & Research Pipeline
              </h1>
              <span className="px-2 py-0.5 text-[11px] font-semibold bg-emerald-950/80 text-emerald-400 border border-emerald-800 rounded-full flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                {runtimeStatus?.python_version ? `Python ${runtimeStatus.python_version}` : statusLoading ? 'Checking Python...' : 'Python Runtime'}
              </span>
            </div>
            <p className="text-xs text-slate-400">
              AuraATS Stack: <span className="text-indigo-300 font-mono">AuraATS-Resume-Parser-MiniLM-V3</span> + <span className="text-emerald-300 font-mono">AuraATS-Semantic-MiniLM-V1</span>, Okapi BM25, RRF & PII Shield
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {runtimeStatus && (() => {
            const onnxDisk = runtimeStatus.onnx_weights_on_disk || {};
            const pkgs = runtimeStatus.runtime_packages || {};
            const hasOnnxWeights = Boolean(
              onnxDisk.parser_v3_fp32 || onnxDisk.parser_v3_int8 || onnxDisk.semantic_v1_fp32 || onnxDisk.semantic_v1_int8
            );
            const hasNeuralPkgs = Boolean(pkgs.transformers || pkgs.sentence_transformers || pkgs.onnxruntime);
            return (
              <div className="hidden lg:flex items-center gap-3 px-3 py-1.5 bg-slate-900 border border-slate-800 rounded-xl text-xs text-slate-300">
                <span className="text-slate-400">Dim: <strong className="text-white">{runtimeStatus.vector_dim || 384}d</strong></span>
                <span className="w-1 h-1 rounded-full bg-slate-700"></span>
                <span className="text-slate-400">RRF: <strong className="text-white">k={runtimeStatus.rrf_default_k || 60}</strong></span>
                <span className="w-1 h-1 rounded-full bg-slate-700"></span>
                <span className={hasOnnxWeights ? 'text-emerald-400 font-medium' : 'text-amber-400 font-medium'}>
                  {hasOnnxWeights ? 'ONNX Weights Ready' : 'ONNX Not Downloaded (Fallback Active)'}
                </span>
                <span className="w-1 h-1 rounded-full bg-slate-700"></span>
                <span className={hasNeuralPkgs ? 'text-indigo-300 font-medium' : 'text-slate-400 font-medium'}>
                  {hasNeuralPkgs ? 'HF/ORT Pkgs Installed' : 'Lightweight Python Mode'}
                </span>
              </div>
            );
          })()}

          <button
            onClick={onBackToDashboard}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition shadow-sm"
          >
            ← Back to Web App
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        <div className="flex border-b border-slate-800 space-x-1 sm:space-x-2 overflow-x-auto scrollbar-none pb-1">
          <button
            onClick={() => setActiveTab('runner')}
            className={`px-4 py-2.5 rounded-t-xl text-xs sm:text-sm font-semibold flex items-center gap-2 transition whitespace-nowrap ${
              activeTab === 'runner'
                ? 'bg-slate-800 text-white border-t-2 border-indigo-500'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
            }`}
          >
            <Play className="w-4 h-4 text-emerald-400" />
            Live Pipeline Execution
          </button>

          <button
            onClick={() => setActiveTab('ablations')}
            className={`px-4 py-2.5 rounded-t-xl text-xs sm:text-sm font-semibold flex items-center gap-2 transition whitespace-nowrap ${
              activeTab === 'ablations'
                ? 'bg-slate-800 text-white border-t-2 border-indigo-500'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
            }`}
          >
            <BarChart3 className="w-4 h-4 text-amber-400" />
            Research Ablations (Tables 1–4)
          </button>

          <button
            onClick={() => setActiveTab('models')}
            className={`px-4 py-2.5 rounded-t-xl text-xs sm:text-sm font-semibold flex items-center gap-2 transition whitespace-nowrap ${
              activeTab === 'models'
                ? 'bg-slate-800 text-white border-t-2 border-indigo-500'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
            }`}
          >
            <Cpu className="w-4 h-4 text-blue-400" />
            HF Model Specs & Training
          </button>

          <button
            onClick={() => setActiveTab('atlas')}
            className={`px-4 py-2.5 rounded-t-xl text-xs sm:text-sm font-semibold flex items-center gap-2 transition whitespace-nowrap ${
              activeTab === 'atlas'
                ? 'bg-slate-800 text-white border-t-2 border-emerald-500'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
            }`}
          >
            <Database className="w-4 h-4 text-emerald-400" />
            MongoDB Atlas Vector Search & Model Spec
          </button>

          <button
            onClick={() => setActiveTab('code')}
            className={`px-4 py-2.5 rounded-t-xl text-xs sm:text-sm font-semibold flex items-center gap-2 transition whitespace-nowrap ${
              activeTab === 'code'
                ? 'bg-slate-800 text-white border-t-2 border-indigo-500'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
            }`}
          >
            <FileCode className="w-4 h-4 text-purple-400" />
            Python Source Code ({pythonFiles.length} Scripts)
          </button>
        </div>

        {/* TAB 1: LIVE PIPELINE EXECUTION */}
        {activeTab === 'runner' && (
          <div className="pt-6 space-y-6">
            {/* Input Config Card */}
            <div className="bg-slate-800/90 border border-slate-700/80 rounded-2xl p-6 shadow-xl">
              <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
                <div>
                  <h2 className="text-base font-bold text-white flex items-center gap-2">
                    <Sliders className="w-4 h-4 text-indigo-400" />
                    Interactive Pipeline Testbed
                  </h2>
                  <p className="text-xs text-slate-400">
                    Runs Python extraction, PII protection, 384d vector embedding, hybrid BM25+RRF match, and grounded RAG.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-400 font-medium">Presets:</span>
                  <button
                    onClick={() => handleApplyPreset('ml')}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold transition ${
                      sampleType === 'ml' ? 'bg-indigo-600 text-white' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                    }`}
                  >
                    AI / ML Engineer
                  </button>
                  <button
                    onClick={() => handleApplyPreset('fullstack')}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold transition ${
                      sampleType === 'fullstack' ? 'bg-indigo-600 text-white' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                    }`}
                  >
                    Full-Stack
                  </button>
                  <button
                    onClick={() => handleApplyPreset('devops')}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold transition ${
                      sampleType === 'devops' ? 'bg-indigo-600 text-white' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                    }`}
                  >
                    Cloud DevOps
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 space-y-3">
                  <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider">
                    Raw Candidate Resume Text (Contains PII & Evidence)
                  </label>
                  <textarea
                    rows={9}
                    value={customResume}
                    onChange={(e) => setCustomResume(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl p-3 text-xs text-slate-200 font-mono focus:outline-none focus:border-indigo-500 transition leading-relaxed"
                  />
                </div>

                <div className="lg:col-span-5 space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
                      Target Job Role
                    </label>
                    <input
                      type="text"
                      value={customRole}
                      onChange={(e) => setCustomRole(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
                      Required Skills (Comma separated)
                    </label>
                    <input
                      type="text"
                      value={requiredSkills}
                      onChange={(e) => setRequiredSkills(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
                      Preferred / Nice-to-Have Skills
                    </label>
                    <input
                      type="text"
                      value={preferredSkills}
                      onChange={(e) => setPreferredSkills(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <button
                    onClick={handleRunPipeline}
                    disabled={runningPipeline}
                    className="w-full py-3 bg-gradient-to-r from-emerald-600 via-teal-600 to-indigo-600 hover:from-emerald-500 hover:to-indigo-500 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2 transition"
                  >
                    {runningPipeline ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin text-white" />
                        Executing Python Pipeline Stages...
                      </>
                    ) : (
                      <>
                        <Play className="w-4 h-4 fill-current" />
                        Execute Live Python ML Pipeline
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* Results Display */}
            {pipelineResult && (
              <div className="space-y-6 animate-fadeIn">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-emerald-400" />
                    Live Execution Pipeline Outputs (5 Layers)
                  </h3>
                  <div className="flex flex-wrap items-center gap-2">
                    {pipelineResult.runtime_modes && (
                      <>
                        <span className={`text-[11px] px-2.5 py-1 rounded-full border font-mono ${
                          pipelineResult.runtime_modes.extraction_mode === 'hf_transformer_pipeline'
                            ? 'bg-indigo-950/70 text-indigo-300 border-indigo-700'
                            : 'bg-amber-950/70 text-amber-300 border-amber-700'
                        }`}>
                          Extractor: {pipelineResult.runtime_modes.extraction_mode === 'hf_transformer_pipeline' ? 'HF Transformer Pipeline' : 'Deterministic Taxonomy Fallback'}
                        </span>
                        <span className={`text-[11px] px-2.5 py-1 rounded-full border font-mono ${
                          pipelineResult.runtime_modes.embedding_mode === 'sentence_transformer'
                            ? 'bg-blue-950/70 text-blue-300 border-blue-700'
                            : 'bg-amber-950/70 text-amber-300 border-amber-700'
                        }`}>
                          Embedder: {pipelineResult.runtime_modes.embedding_mode === 'sentence_transformer' ? 'SentenceTransformer' : 'Dense Subword Projection Fallback'}
                        </span>
                      </>
                    )}
                    <span className="text-xs text-emerald-400 bg-emerald-950/60 border border-emerald-800 px-3 py-1 rounded-full font-medium">
                      ✓ All 5 Python Stages Executed
                    </span>
                  </div>
                </div>

                {/* Grid of Results */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {/* Stage 1: PII Protection */}
                  <div className="bg-slate-800/80 border border-slate-700 rounded-2xl p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
                        <Lock className="w-3.5 h-3.5" />
                        Stage 1: PII Shield
                      </span>
                      <span className="text-[11px] px-2 py-0.5 bg-emerald-950 text-emerald-400 rounded-md font-bold">
                        Risk: {pipelineResult.stage_1_pii.leakage_risk}%
                      </span>
                    </div>
                    <p className="text-xs text-slate-300">
                      Redacted sensitive entities before database representation:
                    </p>
                    <div className="bg-slate-950 p-3 rounded-xl font-mono text-[11px] text-slate-300 space-y-1">
                      <div>Emails: <span className="text-amber-400">{pipelineResult.stage_1_pii.redacted_entities.emails.join(', ') || 'None'}</span></div>
                      <div>Phones: <span className="text-amber-400">{pipelineResult.stage_1_pii.redacted_entities.phones.join(', ') || 'None'}</span></div>
                      <div>CNICs: <span className="text-amber-400">{pipelineResult.stage_1_pii.redacted_entities.cnics.join(', ') || 'None'}</span></div>
                    </div>
                    <p className="text-[11px] text-slate-400 italic">
                      Sample Masked: {pipelineResult.stage_1_pii.sample_anonymized}
                    </p>
                  </div>

                  {/* Stage 2: SLM / NER Extraction */}
                  <div className="bg-slate-800/80 border border-slate-700 rounded-2xl p-5 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-indigo-400 uppercase tracking-wider flex items-center gap-1.5">
                        <Cpu className="w-3.5 h-3.5" />
                        Stage 2: Skill Extraction
                      </span>
                      <span className="text-[11px] px-2 py-0.5 bg-indigo-950 text-indigo-300 rounded-md font-bold">
                        {pipelineResult.stage_2_slm_extraction.normalized_skills.length} Skills
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[10px] font-mono">
                      <span className="text-slate-400">Runtime Path:</span>
                      <span className={
                        (pipelineResult.runtime_modes?.extraction_mode || pipelineResult.stage_2_slm_extraction.mode) === 'hf_transformer_pipeline'
                          ? 'text-emerald-400 font-bold'
                          : 'text-amber-400 font-bold'
                      }>
                        {(pipelineResult.runtime_modes?.extraction_mode || pipelineResult.stage_2_slm_extraction.mode) === 'hf_transformer_pipeline'
                          ? 'HF Transformer Pipeline'
                          : 'Deterministic Taxonomy Fallback'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-300">
                      Evidence-aware extraction with verbatim source quote verification:
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {pipelineResult.stage_2_slm_extraction.normalized_skills.map((skill: string, i: number) => (
                        <span key={i} className="px-2 py-0.5 bg-indigo-950/70 border border-indigo-700/50 text-indigo-300 rounded-md text-[11px] font-medium">
                          {skill}
                        </span>
                      ))}
                    </div>
                    <div className="bg-slate-950 p-2.5 rounded-xl text-[11px] text-slate-400 font-mono">
                      <span className="text-emerald-400 font-bold">Anti-Hallucination Guard:</span> {(pipelineResult.stage_2_slm_extraction.hallucinated_filtered?.length ?? 0)} unverified claims filtered.
                    </div>
                  </div>

                  {/* Stage 3: Embeddings */}
                  <div className="bg-slate-800/80 border border-slate-700 rounded-2xl p-5 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-blue-400 uppercase tracking-wider flex items-center gap-1.5">
                        <Atom className="w-3.5 h-3.5" />
                        Stage 3: Vector Rep
                      </span>
                      <span className="text-[11px] px-2 py-0.5 bg-blue-950 text-blue-300 rounded-md font-bold">
                        {pipelineResult.stage_3_embeddings.dimension} Dimensions
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[10px] font-mono">
                      <span className="text-slate-400">Encoder Path:</span>
                      <span className={
                        (pipelineResult.runtime_modes?.embedding_mode || pipelineResult.stage_3_embeddings.mode) === 'sentence_transformer'
                          ? 'text-emerald-400 font-bold'
                          : 'text-amber-400 font-bold'
                      }>
                        {(pipelineResult.runtime_modes?.embedding_mode || pipelineResult.stage_3_embeddings.mode) === 'sentence_transformer'
                          ? 'SentenceTransformer Active'
                          : 'Dense Subword Projection Fallback'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-300">
                      Normalized 384d vector output from Python EmbeddingEngine:
                    </p>
                    <div className="bg-slate-950 p-3 rounded-xl font-mono text-[10px] text-slate-400 space-y-1">
                      <div>Vector Head [0..5]:</div>
                      <div className="text-blue-300">
                        [{pipelineResult.stage_3_embeddings.sample_vector_head.join(', ')}...]
                      </div>
                    </div>
                    <p className="text-[11px] text-slate-400">
                      Parse Once → Store 384d vector → Rank against job vectors.
                    </p>
                  </div>
                </div>

                {/* Stage 4: Multi-Signal Match & RRF */}
                <div className="bg-slate-800/80 border border-slate-700 rounded-2xl p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
                      <BarChart3 className="w-4 h-4" />
                      Stage 4: Multi-Signal Match Intelligence & RRF (k=60)
                    </span>
                    <div className="flex items-center gap-3">
                      <span className="text-xs text-slate-400">RRF Score: <strong className="text-white">{pipelineResult.stage_4_hybrid_matching.rrf_score}</strong></span>
                      <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                        pipelineResult.stage_4_hybrid_matching.final_score >= 70
                          ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                          : 'bg-amber-950 text-amber-400 border border-amber-800'
                      }`}>
                        Composite Score: {pipelineResult.stage_4_hybrid_matching.final_score}%
                      </span>
                    </div>
                  </div>

                  {/* Match Signal Breakdown Progress Bars */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 pt-2">
                    <div className="bg-slate-900/80 p-3 rounded-xl border border-slate-800">
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-slate-400 font-medium">Semantic (35%)</span>
                        <span className="text-white font-bold">{pipelineResult.stage_4_hybrid_matching.semantic_score}%</span>
                      </div>
                      <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                        <div className="bg-indigo-500 h-full rounded-full" style={{ width: `${pipelineResult.stage_4_hybrid_matching.semantic_score}%` }}></div>
                      </div>
                    </div>

                    <div className="bg-slate-900/80 p-3 rounded-xl border border-slate-800">
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-slate-400 font-medium">Lexical (15%)</span>
                        <span className="text-white font-bold">{pipelineResult.stage_4_hybrid_matching.lexical_score}%</span>
                      </div>
                      <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                        <div className="bg-blue-500 h-full rounded-full" style={{ width: `${pipelineResult.stage_4_hybrid_matching.lexical_score}%` }}></div>
                      </div>
                    </div>

                    <div className="bg-slate-900/80 p-3 rounded-xl border border-slate-800">
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-slate-400 font-medium">Skills (30%)</span>
                        <span className="text-white font-bold">{pipelineResult.stage_4_hybrid_matching.skill_score}%</span>
                      </div>
                      <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                        <div className="bg-emerald-500 h-full rounded-full" style={{ width: `${pipelineResult.stage_4_hybrid_matching.skill_score}%` }}></div>
                      </div>
                    </div>

                    <div className="bg-slate-900/80 p-3 rounded-xl border border-slate-800">
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-slate-400 font-medium">Experience (10%)</span>
                        <span className="text-white font-bold">{pipelineResult.stage_4_hybrid_matching.experience_score}%</span>
                      </div>
                      <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                        <div className="bg-amber-500 h-full rounded-full" style={{ width: `${pipelineResult.stage_4_hybrid_matching.experience_score}%` }}></div>
                      </div>
                    </div>

                    <div className="bg-slate-900/80 p-3 rounded-xl border border-slate-800">
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-slate-400 font-medium">Education (10%)</span>
                        <span className="text-white font-bold">{pipelineResult.stage_4_hybrid_matching.education_score}%</span>
                      </div>
                      <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                        <div className="bg-purple-500 h-full rounded-full" style={{ width: `${pipelineResult.stage_4_hybrid_matching.education_score}%` }}></div>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-4 text-xs pt-2">
                    <div>
                      <span className="text-slate-400">Matched Required: </span>
                      <span className="text-emerald-400 font-semibold">{pipelineResult.stage_4_hybrid_matching.matched_required_skills.join(', ') || 'None'}</span>
                    </div>
                    {pipelineResult.stage_4_hybrid_matching.missing_required_skills.length > 0 && (
                      <div>
                        <span className="text-slate-400">Missing Critical: </span>
                        <span className="text-rose-400 font-semibold">{pipelineResult.stage_4_hybrid_matching.missing_required_skills.join(', ')}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Stage 5: Grounded Local RAG 12-Week Roadmap */}
                <div className="bg-slate-800/80 border border-slate-700 rounded-2xl p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <span className="text-xs font-bold text-purple-400 uppercase tracking-wider flex items-center gap-1.5">
                        <BookOpen className="w-4 h-4" />
                        Stage 5: Grounded Local RAG 12-Week Roadmap
                      </span>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Grounded in verified curriculum standards with academic knowledge citations.
                      </p>
                    </div>
                    <span className="text-xs text-purple-300 bg-purple-950/60 border border-purple-800 px-3 py-1 rounded-full font-medium">
                      Target: {pipelineResult.stage_5_grounded_rag_roadmap.target_role}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
                    {pipelineResult.stage_5_grounded_rag_roadmap.phases.map((phase: any, idx: number) => (
                      <div key={idx} className="bg-slate-900/90 border border-slate-800 p-4 rounded-xl space-y-3 flex flex-col justify-between">
                        <div>
                          <div className="flex items-center justify-between mb-2">
                            <span className="px-2 py-0.5 bg-purple-950 text-purple-300 rounded text-[10px] font-bold">
                              {phase.week_span}
                            </span>
                            <span className="text-[11px] text-slate-400 font-semibold">Phase {idx+1}</span>
                          </div>
                          <h4 className="text-xs font-bold text-white mb-2">{phase.title}</h4>
                          <div className="space-y-1.5 text-[11px] text-slate-300 mb-3">
                            {phase.objectives.map((obj: string, i: number) => (
                              <div key={i} className="flex items-start gap-1.5">
                                <span className="text-purple-400">•</span>
                                <span>{obj}</span>
                              </div>
                            ))}
                          </div>
                        </div>

                        <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800/80">
                          <span className="text-[10px] font-bold text-emerald-400 uppercase block mb-1">
                            Recommended Capstone
                          </span>
                          <p className="text-[11px] text-slate-300">{phase.capstone_project}</p>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="pt-2">
                    <span className="text-xs font-bold text-slate-400 block mb-1">Grounded Knowledge Citations:</span>
                    <div className="flex flex-wrap gap-2">
                      {pipelineResult.stage_5_grounded_rag_roadmap.citations.map((c: string, i: number) => (
                        <span key={i} className="text-[10px] bg-slate-950 px-2.5 py-1 rounded-md text-slate-400 border border-slate-800 font-mono">
                          {c}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: RESEARCH ABLATION BENCHMARKS */}
        {activeTab === 'ablations' && (
          <div className="pt-6 space-y-8 animate-fadeIn">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-white flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-amber-400" />
                  Verified Hugging Face Benchmarks & Research Ablations
                </h2>
                <p className="text-xs text-slate-400">
                  Measured Kaggle/ONNX evaluations from your two AuraATS Hugging Face repos alongside Python Pipeline Blueprint reference ablation tables.
                </p>
              </div>
              {loadingAblation && (
                <span className="text-xs text-slate-400 flex items-center gap-1.5">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Loading benchmarks...
                </span>
              )}
            </div>

            {/* Verified HF Model Card Benchmarks */}
            {ablationData?.verified_hf_benchmarks && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Parser V3 Card */}
                <div className="bg-slate-800/90 border border-indigo-500/40 rounded-2xl p-6 shadow-xl space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="px-2 py-0.5 bg-indigo-950 text-indigo-300 border border-indigo-700 rounded text-[10px] font-bold uppercase tracking-wider">
                        Verified HF Repo Benchmark
                      </span>
                      <h3 className="text-sm font-bold text-white mt-1.5 font-mono">
                        {ablationData.verified_hf_benchmarks.parser_v3?.repo}
                      </h3>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        {ablationData.verified_hf_benchmarks.parser_v3?.dataset}
                      </p>
                    </div>
                    <a
                      href="https://huggingface.co/sanaullah7964/AuraATS-Resume-Parser-MiniLM-V3"
                      target="_blank"
                      rel="noreferrer"
                      className="px-2.5 py-1 bg-slate-900 hover:bg-slate-700 text-indigo-300 border border-slate-700 rounded-lg text-[11px] font-semibold flex items-center gap-1 shrink-0"
                    >
                      HF Card <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-slate-700 text-slate-400 bg-slate-900/50">
                          <th className="p-2.5">Variant</th>
                          <th className="p-2.5">Strict F1</th>
                          <th className="p-2.5">P / R</th>
                          <th className="p-2.5">Size</th>
                          <th className="p-2.5">CPU</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-700/60 font-mono text-[11px]">
                        {ablationData.verified_hf_benchmarks.parser_v3?.experiments?.map((exp: any) => (
                          <tr key={exp.id} className={exp.id === 'Exp_A_FP32' ? 'bg-indigo-950/30 text-white' : 'text-slate-300'}>
                            <td className="p-2.5 font-sans font-medium">{exp.name}</td>
                            <td className="p-2.5 text-emerald-400 font-bold">{(exp.strict_f1 * 100).toFixed(2)}%</td>
                            <td className="p-2.5">
                              {exp.precision != null ? `${(exp.precision * 100).toFixed(2)} / ${(exp.recall * 100).toFixed(2)}` : '—'}
                            </td>
                            <td className="p-2.5">{exp.size_mib != null ? `${exp.size_mib} MiB` : '—'}</td>
                            <td className="p-2.5">{exp.cpu_mean_ms != null ? `${exp.cpu_mean_ms} ms` : '—'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <p className="text-[11px] text-amber-300/90 bg-amber-950/30 border border-amber-800/40 rounded-lg p-2.5">
                    <strong>Caveat:</strong> {ablationData.verified_hf_benchmarks.parser_v3?.caveat}
                  </p>
                </div>

                {/* Semantic MiniLM V1 Card */}
                <div className="bg-slate-800/90 border border-emerald-500/40 rounded-2xl p-6 shadow-xl space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="px-2 py-0.5 bg-emerald-950 text-emerald-300 border border-emerald-700 rounded text-[10px] font-bold uppercase tracking-wider">
                        Verified HF Repo Benchmark
                      </span>
                      <h3 className="text-sm font-bold text-white mt-1.5 font-mono">
                        {ablationData.verified_hf_benchmarks.semantic_v1?.repo}
                      </h3>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        {ablationData.verified_hf_benchmarks.semantic_v1?.dataset}
                      </p>
                    </div>
                    <a
                      href="https://huggingface.co/sanaullah7964/AuraATS-Semantic-MiniLM-V1"
                      target="_blank"
                      rel="noreferrer"
                      className="px-2.5 py-1 bg-slate-900 hover:bg-slate-700 text-emerald-300 border border-slate-700 rounded-lg text-[11px] font-semibold flex items-center gap-1 shrink-0"
                    >
                      HF Card <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-slate-700 text-slate-400 bg-slate-900/50">
                          <th className="p-2.5">Model</th>
                          <th className="p-2.5">R@1</th>
                          <th className="p-2.5">R@5</th>
                          <th className="p-2.5">MRR</th>
                          <th className="p-2.5">nDCG@5</th>
                          <th className="p-2.5">AUC</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-700/60 font-mono text-[11px]">
                        {ablationData.verified_hf_benchmarks.semantic_v1?.variants?.map((v: any) => (
                          <tr key={v.id} className={v.id === 'Semantic_V1_FP32' ? 'bg-emerald-950/30 text-white' : 'text-slate-300'}>
                            <td className="p-2.5 font-sans font-medium">{v.name}</td>
                            <td className="p-2.5">{v.recall_at_1}</td>
                            <td className="p-2.5 text-emerald-400 font-bold">{v.recall_at_5}</td>
                            <td className="p-2.5 text-indigo-300 font-bold">{v.mrr}</td>
                            <td className="p-2.5">{v.ndcg_at_5}</td>
                            <td className="p-2.5">{v.roc_auc}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {ablationData.verified_hf_benchmarks.semantic_v1?.mean_cosine_by_label && (
                    <div className="grid grid-cols-3 gap-2 text-center font-mono text-[11px]">
                      <div className="bg-slate-900 p-2 rounded-lg border border-slate-700">
                        <div className="text-slate-400 text-[10px]">Good Fit Cosine</div>
                        <div className="text-emerald-400 font-bold">{ablationData.verified_hf_benchmarks.semantic_v1.mean_cosine_by_label.good_fit}</div>
                      </div>
                      <div className="bg-slate-900 p-2 rounded-lg border border-slate-700">
                        <div className="text-slate-400 text-[10px]">Potential Cosine</div>
                        <div className="text-amber-300 font-bold">{ablationData.verified_hf_benchmarks.semantic_v1.mean_cosine_by_label.potential_fit}</div>
                      </div>
                      <div className="bg-slate-900 p-2 rounded-lg border border-slate-700">
                        <div className="text-slate-400 text-[10px]">No Fit Cosine</div>
                        <div className="text-rose-400 font-bold">{ablationData.verified_hf_benchmarks.semantic_v1.mean_cosine_by_label.no_fit}</div>
                      </div>
                    </div>
                  )}

                  <p className="text-[11px] text-amber-300/90 bg-amber-950/30 border border-amber-800/40 rounded-lg p-2.5">
                    <strong>External Domain Shift Caveat:</strong> {ablationData.verified_hf_benchmarks.semantic_v1?.external_caveat}
                  </p>
                </div>
              </div>
            )}

            {/* Table 1: Extraction Ablation */}
            <div className="bg-slate-800/90 border border-slate-700/80 rounded-2xl p-6 shadow-xl space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                  <span className="px-2 py-0.5 bg-indigo-950 text-indigo-400 border border-indigo-800 rounded text-xs font-mono">
                    Table 1
                  </span>
                  Extraction Ablation: Reference Baseline vs. MiniLM V3 Verified Evaluations
                </h3>
                <span className="text-xs text-slate-400">Metric: Strict F1 & CPU Latency</span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-700 text-slate-400 font-semibold bg-slate-900/50">
                      <th className="p-3">ID</th>
                      <th className="p-3">Model & Strategy</th>
                      <th className="p-3">JSON Validity</th>
                      <th className="p-3">Schema Adherence</th>
                      <th className="p-3">Precision</th>
                      <th className="p-3">Recall</th>
                      <th className="p-3">F1 Score</th>
                      <th className="p-3">Latency</th>
                      <th className="p-3">Failure Rate</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-700/60 font-mono">
                    {ablationData?.table_1_extraction?.map((row: any) => (
                      <tr key={row.id} className={row.id === 'E2' ? 'bg-indigo-950/30 text-white font-bold' : 'text-slate-300'}>
                        <td className="p-3 text-indigo-400 font-bold">{row.id}</td>
                        <td className="p-3 font-sans font-medium text-slate-200">{row.name}</td>
                        <td className="p-3">{row.json_validity}%</td>
                        <td className="p-3">{row.schema_adherence}%</td>
                        <td className="p-3">{row.precision}</td>
                        <td className="p-3">{row.recall}</td>
                        <td className="p-3 text-emerald-400 font-bold">{row.f1}</td>
                        <td className="p-3">{row.latency_ms} ms</td>
                        <td className="p-3 text-rose-400">{row.failure_rate}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-[11px] text-slate-400 italic">
                * V3-B, V3-A-INT8 (32.28 MiB), and E2 (FP32 126.97 MiB) rows match your published Kaggle ONNX dev-val benchmarks on 652 resumes (14,596 gold spans).
              </p>
            </div>

            {/* Table 2: Retrieval Experiment & RRF Parameter Study */}
            <div className="bg-slate-800/90 border border-slate-700/80 rounded-2xl p-6 shadow-xl space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                  <span className="px-2 py-0.5 bg-emerald-950 text-emerald-400 border border-emerald-800 rounded text-xs font-mono">
                    Table 2
                  </span>
                  Retrieval Ablation: Pretrained vs. Semantic MiniLM V1 & Hybrid RRF
                </h3>
                <span className="text-xs text-slate-400">Metric: R@1, R@5, MRR & ROC-AUC</span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-700 text-slate-400 font-semibold bg-slate-900/50">
                      <th className="p-3">ID</th>
                      <th className="p-3">Retrieval Pipeline</th>
                      <th className="p-3">R@1 / P@5</th>
                      <th className="p-3">R@5 / R@10</th>
                      <th className="p-3">MRR</th>
                      <th className="p-3">nDCG</th>
                      <th className="p-3 font-sans">Measured Finding / Notes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-700/60 font-mono">
                    {ablationData?.table_2_retrieval_rrf?.map((row: any) => (
                      <tr key={row.id} className={row.id === 'R1' || row.id === 'R3_k60' ? 'bg-emerald-950/20 text-white font-bold' : 'text-slate-300'}>
                        <td className="p-3 text-emerald-400 font-bold">{row.id}</td>
                        <td className="p-3 font-sans font-medium text-slate-200">{row.name}</td>
                        <td className="p-3">{row.p_at_5}</td>
                        <td className="p-3">{row.r_at_10}</td>
                        <td className="p-3 text-indigo-400 font-bold">{row.mrr}</td>
                        <td className="p-3 text-emerald-400 font-bold">{row.ndcg_at_10}</td>
                        <td className="p-3 font-sans text-slate-400 text-[11px]">{row.notes}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-[11px] text-slate-400 italic">
                * R0, R1, and R2 reflect measured 898 dev-val pairs (cnamuangtoun/resume-job-description-fit); R3_k60 represents the Python Pipeline Blueprint target combining Semantic + BM25 + RRF (k=60).
              </p>
            </div>

            {/* Table 3: Match Scoring Ablation (Python Pipeline Blueprint Reference Study) */}
            <div className="bg-slate-800/90 border border-slate-700/80 rounded-2xl p-6 shadow-xl space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                  <span className="px-2 py-0.5 bg-amber-950 text-amber-400 border border-amber-800 rounded text-xs font-mono">
                    Table 3
                  </span>
                  Python Pipeline Blueprint Reference Study: Multi-Signal Scoring
                </h3>
                <span className="text-xs text-slate-400">Blueprint Architecture Reference (Not HF Dev Split)</span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-700 text-slate-400 font-semibold bg-slate-900/50">
                      <th className="p-3">ID</th>
                      <th className="p-3">Signal Configuration</th>
                      <th className="p-3">MRR</th>
                      <th className="p-3">nDCG@10</th>
                      <th className="p-3">Explainability Level</th>
                      <th className="p-3">Reference Agreement</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-700/60 font-mono">
                    {ablationData?.table_3_scoring_ablation?.map((row: any) => (
                      <tr key={row.id} className={row.id === 'M3' ? 'bg-amber-950/30 text-white font-bold' : 'text-slate-300'}>
                        <td className="p-3 text-amber-400 font-bold">{row.id}</td>
                        <td className="p-3 font-sans font-medium text-slate-200">{row.configuration}</td>
                        <td className="p-3">{row.mrr}</td>
                        <td className="p-3 text-emerald-400 font-bold">{row.ndcg}</td>
                        <td className="p-3 font-sans text-slate-300 text-[11px]">{row.explainability}</td>
                        <td className="p-3 font-bold text-amber-300">{row.inter_annotator_agreement}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Table 4: Computational Efficiency & Privacy/Fairness Reference */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-slate-800/90 border border-slate-700/80 rounded-2xl p-6 shadow-xl space-y-3">
                <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                  <span className="px-2 py-0.5 bg-blue-950 text-blue-400 border border-blue-800 rounded text-xs font-mono">
                    Table 4A
                  </span>
                  Python Pipeline Blueprint: CPU Latency Comparison
                </h3>
                <p className="text-xs text-slate-300">
                  Persistent vector reuse vs repeated external LLM inference:
                </p>
                <div className="space-y-2 font-mono text-xs pt-2">
                  <div className="flex justify-between bg-slate-900 p-2.5 rounded-xl border border-slate-800">
                    <span className="text-slate-400 font-sans">Continuous Remote LLM (Ref):</span>
                    <span className="text-rose-400">
                      {ablationData?.table_4_efficiency_fairness?.efficiency?.continuous_remote_llm?.calls || 1000} calls | {ablationData?.table_4_efficiency_fairness?.efficiency?.continuous_remote_llm?.avg_latency_ms || 3200} ms avg
                    </span>
                  </div>
                  <div className="flex justify-between bg-indigo-950/50 p-2.5 rounded-xl border border-indigo-800">
                    <span className="text-indigo-300 font-sans font-bold">Parse Once (Semantic V1 FP32 CPU):</span>
                    <span className="text-emerald-400 font-bold">
                      1 call | {ablationData?.table_4_efficiency_fairness?.efficiency?.parse_once_persistent_reuse?.avg_latency_ms || 14.35} ms (64 tok)
                    </span>
                  </div>
                </div>
                <div className="p-3 bg-slate-950 rounded-xl text-xs text-slate-300 space-y-1">
                  <div className="flex justify-between">
                    <span>Single-Sequence Speedup vs Remote LLM:</span>
                    <strong className="text-emerald-400">
                      {ablationData?.table_4_efficiency_fairness?.efficiency?.parse_once_persistent_reuse?.latency_reduction_pct || 99.55}% faster
                    </strong>
                  </div>
                  <div className="flex justify-between">
                    <span>Local CPU Compute Cost:</span>
                    <strong className="text-emerald-400">$0.00 API fee</strong>
                  </div>
                </div>
              </div>

              <div className="bg-slate-800/90 border border-slate-700/80 rounded-2xl p-6 shadow-xl space-y-3">
                <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                  <span className="px-2 py-0.5 bg-purple-950 text-purple-400 border border-purple-800 rounded text-xs font-mono">
                    Table 4B
                  </span>
                  PII Isolation & Verification Checklist
                </h3>
                <p className="text-xs text-slate-300">
                  {ablationData?.table_4_efficiency_fairness?.fairness_counterfactual_audit?.method || 'PII Redaction Pre-Embedding Isolation'}:
                </p>
                <div className="space-y-2 text-xs pt-2">
                  <div className="bg-slate-900 p-2.5 rounded-xl border border-slate-800 flex justify-between font-mono">
                    <span className="text-slate-400 font-sans">Synthetic Deviation Check:</span>
                    <span className="text-slate-200 font-bold">
                      {ablationData?.table_4_efficiency_fairness?.fairness_counterfactual_audit?.mean_score_deviation || '0.04% (Synthetic check)'}
                    </span>
                  </div>
                  <div className="bg-slate-900 p-2.5 rounded-xl border border-slate-800 flex justify-between font-mono">
                    <span className="text-slate-400 font-sans">Independent Fairness Eval:</span>
                    <span className="text-amber-400 font-bold">Pending Real-World Audit</span>
                  </div>
                  <div className="bg-slate-900 p-2.5 rounded-xl border border-slate-800 flex justify-between font-mono">
                    <span className="text-slate-400 font-sans">Browser JSON/WASM Parity:</span>
                    <span className="text-amber-400 font-bold">Node.js Passed • Browser Pending</span>
                  </div>
                </div>
                <p className="text-[11px] text-slate-400 italic">
                  * {ablationData?.table_4_efficiency_fairness?.fairness_counterfactual_audit?.conclusion || 'PII fields are masked prior to vectorization; independent human fairness evaluation remains Pending.'}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: HF MODEL SPECS & TRAINING */}
        {activeTab === 'models' && (() => {
          const parserSpec = modelSpecData?.custom_huggingface_models?.parser_v3;
          const semanticSpec = modelSpecData?.custom_huggingface_models?.semantic_v1;
          const archivalCfg = modelSpecData?.archival_qlora_config;
          return (
            <div className="pt-6 space-y-6 animate-fadeIn">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-white flex items-center gap-2">
                    <Cpu className="w-5 h-5 text-blue-400" />
                    Verified AuraATS Custom Hugging Face Models & Training Specs
                  </h2>
                  <p className="text-xs text-slate-400">
                    Exact published architectures, training configurations, ONNX benchmarks, and open verification items for your two custom Hugging Face repositories.
                  </p>
                </div>
                {loadingModelSpec && (
                  <span className="text-xs text-slate-400 flex items-center gap-1.5">
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Syncing Python model spec...
                  </span>
                )}
              </div>

              {/* Primary Custom HF Models Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Parser MiniLM V3 */}
                <div className="lg:col-span-6 bg-slate-800/90 border border-indigo-500/40 rounded-2xl p-6 space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="px-2 py-0.5 bg-indigo-950 text-indigo-300 border border-indigo-700 rounded text-[10px] font-bold uppercase tracking-wider">
                        Token Classification NER ({parserSpec?.release || 'V3-A'})
                      </span>
                      <h3 className="text-sm font-bold text-white mt-1.5 font-mono">
                        {parserSpec?.repo || 'sanaullah7964/AuraATS-Resume-Parser-MiniLM-V3'}
                      </h3>
                    </div>
                    <a
                      href="https://huggingface.co/sanaullah7964/AuraATS-Resume-Parser-MiniLM-V3"
                      target="_blank"
                      rel="noreferrer"
                      className="px-2.5 py-1 bg-slate-900 hover:bg-slate-700 text-indigo-300 border border-slate-700 rounded-lg text-[11px] font-semibold flex items-center gap-1 shrink-0"
                    >
                      HF Repo <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>

                  <div className="space-y-2.5 text-xs">
                    <div className="flex justify-between gap-4 border-b border-slate-700/60 pb-2">
                      <span className="text-slate-400">Architecture:</span>
                      <span className="font-mono text-white text-right">{parserSpec?.architecture || 'BertForTokenClassification (12L, 384H, 12 heads)'}</span>
                    </div>
                    <div className="flex justify-between gap-4 border-b border-slate-700/60 pb-2">
                      <span className="text-slate-400">Parameters / Labels:</span>
                      <span className="font-mono text-indigo-300 font-bold">
                        {(parserSpec?.parameters || 33222555).toLocaleString()} params • {parserSpec?.labels || 27} BIO labels ({parserSpec?.entity_categories || 13} types)
                      </span>
                    </div>
                    <div className="flex justify-between gap-4 border-b border-slate-700/60 pb-2">
                      <span className="text-slate-400">Training Dataset:</span>
                      <span className="font-mono text-white text-right">{parserSpec?.dataset || 'oksomu/resume-ner (652 resumes / 740 windows)'}</span>
                    </div>
                    <div className="flex justify-between gap-4 border-b border-slate-700/60 pb-2">
                      <span className="text-slate-400">Best Epoch (Exp A):</span>
                      <span className="font-mono text-white">Epoch {parserSpec?.best_epoch || 4} (LR 1e-5, Window 256, Stride 64)</span>
                    </div>
                    <div className="flex justify-between gap-4 border-b border-slate-700/60 pb-2">
                      <span className="text-slate-400">FP32 ONNX:</span>
                      <span className="font-mono text-emerald-400 font-bold">
                        {((parserSpec?.fp32_strict_f1 || 0.970774) * 100).toFixed(2)}% Strict F1 • {parserSpec?.fp32_size_mib || 126.97} MiB • {parserSpec?.fp32_cpu_ms || 46.84} ms
                      </span>
                    </div>
                    <div className="flex justify-between gap-4 border-b border-slate-700/60 pb-2">
                      <span className="text-slate-400">Dynamic INT8 ONNX:</span>
                      <span className="font-mono text-emerald-400 font-bold">
                        {((parserSpec?.int8_strict_f1 || 0.968601) * 100).toFixed(2)}% Strict F1 • {parserSpec?.int8_size_mib || 32.28} MiB • {parserSpec?.int8_cpu_ms || 39.97} ms
                      </span>
                    </div>
                    <div className="flex justify-between gap-4 border-b border-slate-700/60 pb-2">
                      <span className="text-slate-400">External Accuracy / Browser Parity:</span>
                      <span className="font-mono text-amber-400 font-bold">
                        {parserSpec?.independent_external_accuracy ?? 'N/A (Pending)'} • {parserSpec?.browser_json_parity || 'PENDING'}
                      </span>
                    </div>
                    <div className="flex justify-between gap-4 pb-1">
                      <span className="text-slate-400">Known Label Gap:</span>
                      <span className="font-mono text-slate-300 text-right">LANGUAGE: 1 gold span in dev-val (0% F1)</span>
                    </div>
                  </div>
                </div>

                {/* Semantic MiniLM V1 */}
                <div className="lg:col-span-6 bg-slate-800/90 border border-emerald-500/40 rounded-2xl p-6 space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="px-2 py-0.5 bg-emerald-950 text-emerald-300 border border-emerald-700 rounded text-[10px] font-bold uppercase tracking-wider">
                        Bi-Encoder Semantic Similarity
                      </span>
                      <h3 className="text-sm font-bold text-white mt-1.5 font-mono">
                        {semanticSpec?.repo || 'sanaullah7964/AuraATS-Semantic-MiniLM-V1'}
                      </h3>
                    </div>
                    <a
                      href="https://huggingface.co/sanaullah7964/AuraATS-Semantic-MiniLM-V1"
                      target="_blank"
                      rel="noreferrer"
                      className="px-2.5 py-1 bg-slate-900 hover:bg-slate-700 text-emerald-300 border border-slate-700 rounded-lg text-[11px] font-semibold flex items-center gap-1 shrink-0"
                    >
                      HF Repo <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>

                  <div className="space-y-2.5 text-xs">
                    <div className="flex justify-between gap-4 border-b border-slate-700/60 pb-2">
                      <span className="text-slate-400">Base & Architecture:</span>
                      <span className="font-mono text-white text-right">{semanticSpec?.architecture || 'MiniLM-L6 (6 layers, 384-d mean pooling, L2 norm, opset 17)'}</span>
                    </div>
                    <div className="flex justify-between gap-4 border-b border-slate-700/60 pb-2">
                      <span className="text-slate-400">Training Objective:</span>
                      <span className="font-mono text-indigo-300 text-right">{semanticSpec?.loss || 'Cosine-distance triplet margin loss (margin=0.15)'}</span>
                    </div>
                    <div className="flex justify-between gap-4 border-b border-slate-700/60 pb-2">
                      <span className="text-slate-400">Dataset & Triplet Acc:</span>
                      <span className="font-mono text-white text-right">
                        5,330 train / 898 val • {((semanticSpec?.val_triplet_accuracy || 0.8882) * 100).toFixed(2)}% val acc
                      </span>
                    </div>
                    <div className="flex justify-between gap-4 border-b border-slate-700/60 pb-2">
                      <span className="text-slate-400">Dev Ranking (898 Pairs):</span>
                      <span className="font-mono text-emerald-400 font-bold text-right">
                        MRR {semanticSpec?.dev_eval?.mrr || 0.7896} • nDCG@5 {semanticSpec?.dev_eval?.ndcg_at_5 || 0.8174} • R@5 {semanticSpec?.dev_eval?.recall_at_5 || 0.8266}
                      </span>
                    </div>
                    <div className="flex justify-between gap-4 border-b border-slate-700/60 pb-2">
                      <span className="text-slate-400">Fit Calibration (Cosine):</span>
                      <span className="font-mono text-white text-right">
                        Good {semanticSpec?.dev_eval?.mean_cosine_good_fit || 0.4062} | Pot {semanticSpec?.dev_eval?.mean_cosine_potential_fit || 0.2859} | No {semanticSpec?.dev_eval?.mean_cosine_no_fit || 0.1663}
                      </span>
                    </div>
                    <div className="flex justify-between gap-4 border-b border-slate-700/60 pb-2">
                      <span className="text-slate-400">FP32 vs INT8 Per-Channel:</span>
                      <span className="font-mono text-emerald-400 font-bold text-right">
                        {semanticSpec?.fp32_size_mib || 86.19} MiB ({semanticSpec?.cpu_median_fp32_64tok_ms || 14.35} ms) / {semanticSpec?.int8_per_channel_size_mib || 56.01} MiB ({semanticSpec?.cpu_median_int8_64tok_ms || 12.25} ms)
                      </span>
                    </div>
                    <div className="flex justify-between gap-4 pb-1">
                      <span className="text-slate-400">Domain Shift Caveat:</span>
                      <span className="font-mono text-amber-400 text-right text-[11px]">
                        {semanticSpec?.external_benchmark_caveat || 'Degraded on rahulrajpu676 (Spearman 0.1393 vs 0.1982 pretrained); browser eval Pending'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Secondary Archival QLoRA Reference Script Card */}
              <div className="bg-slate-800/70 border border-slate-700/80 rounded-2xl p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                      <Layers className="w-4 h-4 text-slate-400" />
                      Secondary Archival Script: Phi-3 QLoRA Configuration
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Preserved from <code className="text-indigo-300">scripts/ml_training/qlora_training.py</code> for reference alongside the two custom MiniLM models above.
                    </p>
                  </div>
                  <span className="px-2.5 py-1 bg-slate-900 border border-slate-700 rounded-lg text-[11px] font-mono text-slate-300">
                    {archivalCfg?.base_model || 'microsoft/Phi-3-mini-4k-instruct'}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs font-mono">
                  <div className="bg-slate-900 p-3 rounded-xl border border-slate-800">
                    <div className="text-slate-400 font-sans text-[11px]">Quantization</div>
                    <div className="text-amber-300 font-bold mt-0.5">{archivalCfg?.quantization || '4bit-nf4'}</div>
                  </div>
                  <div className="bg-slate-900 p-3 rounded-xl border border-slate-800">
                    <div className="text-slate-400 font-sans text-[11px]">LoRA Rank / Alpha</div>
                    <div className="text-indigo-300 font-bold mt-0.5">r={archivalCfg?.lora_r || 16} / α={archivalCfg?.lora_alpha || 32}</div>
                  </div>
                  <div className="bg-slate-900 p-3 rounded-xl border border-slate-800">
                    <div className="text-slate-400 font-sans text-[11px]">Learning Rate</div>
                    <div className="text-white font-bold mt-0.5">{archivalCfg?.learning_rate || '2e-4'}</div>
                  </div>
                  <div className="bg-slate-900 p-3 rounded-xl border border-slate-800">
                    <div className="text-slate-400 font-sans text-[11px]">Max Seq / Epochs</div>
                    <div className="text-white font-bold mt-0.5">{archivalCfg?.max_seq_length || 2048} / {archivalCfg?.num_train_epochs || 3} ep</div>
                  </div>
                </div>
              </div>
            </div>
          );
        })()}

        {/* TAB 4: MONGODB ATLAS VECTOR SEARCH & MODEL ARCHITECTURE SPEC */}
        {activeTab === 'atlas' && (
          <div className="pt-6 space-y-8 animate-fadeIn">
            {/* Top Overview Banner */}
            <div className="bg-gradient-to-r from-emerald-950/60 via-slate-900 to-indigo-950/60 border border-emerald-500/30 rounded-2xl p-6 shadow-2xl">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2.5">
                    <span className="p-2 bg-emerald-500/20 text-emerald-400 rounded-xl border border-emerald-500/30">
                      <Database className="w-5 h-5" />
                    </span>
                    <h2 className="text-xl font-bold text-white tracking-tight">
                      MongoDB Atlas Vector Search & Enterprise Model Spec
                    </h2>
                  </div>
                  <p className="text-xs text-slate-300 max-w-3xl leading-relaxed">
                    Unified document and vector database architecture eliminating multi-database sync drift. 
                    Uses native MongoDB Atlas <code className="text-emerald-400 bg-slate-950 px-1.5 py-0.5 rounded font-mono">$vectorSearch</code> with 
                    HNSW indexing, 384-dimensional dense cosine embeddings, and indexed metadata pre-filtering.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-2 bg-slate-950/80 px-3.5 py-2 rounded-xl border border-emerald-500/30 text-xs">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
                    <span className="text-slate-400">Indexes:</span>
                    <strong className="text-emerald-400 font-mono">
                      {atlasTarget === 'jobs' ? 'job_vector_index' : 'candidate_vector_index'}
                    </strong>
                    <span className="text-slate-500">
                      ({atlasTarget === 'jobs'
                        ? (atlasVectorStats?.indexes?.jobsIndex?.status || 'ACTIVE')
                        : (atlasVectorStats?.indexes?.candidatesIndex?.status || 'ACTIVE')})
                    </span>
                  </div>
                  <button
                    onClick={handleSyncAtlasVectors}
                    disabled={syncingAtlasVectors}
                    className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${syncingAtlasVectors ? 'animate-spin' : ''}`} />
                    {syncingAtlasVectors ? 'Syncing...' : 'Sync & Provision Indexes'}
                  </button>
                </div>
              </div>
              {atlasVectorStats?.coverage && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-4 pt-4 border-t border-slate-800/80 text-xs">
                  <div className="bg-slate-950/70 border border-slate-800 rounded-xl px-3.5 py-2 flex items-center justify-between">
                    <span className="text-slate-400">Jobs Embedded:</span>
                    <strong className="font-mono text-emerald-400">
                      {atlasVectorStats.coverage.jobs.withEmbedding}/{atlasVectorStats.coverage.jobs.total} ({atlasVectorStats.coverage.jobs.pct}%)
                    </strong>
                  </div>
                  <div className="bg-slate-950/70 border border-slate-800 rounded-xl px-3.5 py-2 flex items-center justify-between">
                    <span className="text-slate-400">Candidates/Resumes:</span>
                    <strong className="font-mono text-indigo-400">
                      {atlasVectorStats.coverage.candidates.withEmbedding}/{atlasVectorStats.coverage.candidates.total} ({atlasVectorStats.coverage.candidates.pct}%)
                    </strong>
                  </div>
                  <div className="bg-slate-950/70 border border-slate-800 rounded-xl px-3.5 py-2 flex items-center justify-between">
                    <span className="text-slate-400">Student Profiles:</span>
                    <strong className="font-mono text-violet-400">
                      {atlasVectorStats.coverage.students.withEmbedding}/{atlasVectorStats.coverage.students.total} ({atlasVectorStats.coverage.students.pct}%)
                    </strong>
                  </div>
                </div>
              )}
            </div>

            {/* SECTION 1: INTERACTIVE LIVE ATLAS VECTOR SEARCH RUNNER */}
            <div className="bg-slate-800/90 border border-slate-700/80 rounded-2xl p-6 shadow-xl space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-700/70 pb-4">
                <div>
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    <Search className="w-4 h-4 text-emerald-400" />
                    Live MongoDB Atlas $vectorSearch Simulator
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Test candidate semantic similarity matching against your MongoDB candidate pool in real time.
                  </p>
                </div>

                {/* Query Presets */}
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  <span className="text-slate-400 text-[11px] mr-1">Presets:</span>
                  <button
                    onClick={() => setAtlasQuery("Senior Full-Stack React, Node.js and TypeScript Engineer")}
                    className="px-2.5 py-1 bg-slate-700/70 hover:bg-slate-600 text-slate-200 rounded-lg text-[11px] transition"
                  >
                    Full-Stack
                  </button>
                  <button
                    onClick={() => setAtlasQuery("Machine Learning Engineer with PyTorch, Transformers, and Vector DBs")}
                    className="px-2.5 py-1 bg-slate-700/70 hover:bg-slate-600 text-slate-200 rounded-lg text-[11px] transition"
                  >
                    ML / PyTorch
                  </button>
                  <button
                    onClick={() => setAtlasQuery("Cloud DevOps Architect with Kubernetes, Docker, and AWS CI/CD")}
                    className="px-2.5 py-1 bg-slate-700/70 hover:bg-slate-600 text-slate-200 rounded-lg text-[11px] transition"
                  >
                    DevOps / K8s
                  </button>
                </div>
              </div>

              {/* Search Inputs */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
                <div className="md:col-span-5 space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300">
                    Semantic Query Text (Role, Skills, or Resume Summary):
                  </label>
                  <input
                    type="text"
                    value={atlasQuery}
                    onChange={(e) => setAtlasQuery(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                    placeholder="Enter skills or role description..."
                  />
                </div>

                <div className="md:col-span-2 space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300">Collection Target:</label>
                  <select
                    value={atlasTarget}
                    onChange={(e) => setAtlasTarget(e.target.value as 'candidates' | 'jobs')}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-emerald-500"
                  >
                    <option value="candidates">Candidates Pool</option>
                    <option value="jobs">Active Jobs</option>
                  </select>
                </div>

                <div className="md:col-span-2 space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300">Vector Path:</label>
                  <select
                    value={atlasVectorPath}
                    onChange={(e) => setAtlasVectorPath(e.target.value as 'embedding' | 'skillsEmbedding')}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-emerald-500"
                  >
                    <option value="embedding">embedding (Full)</option>
                    <option value="skillsEmbedding">skillsEmbedding</option>
                  </select>
                </div>

                <div className="md:col-span-1 space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300">
                    Min Exp:
                  </label>
                  <select
                    value={atlasExpFilter}
                    onChange={(e) => setAtlasExpFilter(Number(e.target.value))}
                    disabled={atlasTarget === 'jobs'}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-2 py-2.5 text-xs text-white focus:outline-none focus:border-emerald-500 disabled:opacity-40"
                  >
                    <option value={0}>Any</option>
                    <option value={1}>1+y</option>
                    <option value={2}>2+y</option>
                    <option value={3}>3+y</option>
                    <option value={5}>5+y</option>
                  </select>
                </div>

                <div className="md:col-span-2">
                  <button
                    onClick={handleRunAtlasVectorSearch}
                    disabled={atlasSearching}
                    className="w-full py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 disabled:opacity-50 text-white font-semibold rounded-xl text-xs flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 transition"
                  >
                    {atlasSearching ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        Running...
                      </>
                    ) : (
                      <>
                        <Play className="w-4 h-4" />
                        Execute $vectorSearch
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Vector Search Results View */}
              {atlasResult && (
                <div className="space-y-4 pt-2 border-t border-slate-700/60 animate-fadeIn">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 text-slate-300">
                      <span>Query Execution:</span>
                      <span className="px-2 py-0.5 rounded bg-emerald-950 text-emerald-400 font-mono text-[11px] font-bold border border-emerald-800">
                        {atlasResult.source}
                      </span>
                      <span className="text-slate-500">•</span>
                      <span>Candidates Scored: <strong>{atlasResult.count}</strong></span>
                    </div>

                    {atlasResult.query_vector_preview && (
                      <div className="font-mono text-[11px] text-slate-400">
                        Vector Head (384-dim): [{atlasResult.query_vector_preview.slice(0, 4).map((x: number) => x.toFixed(3)).join(', ')}, ...]
                      </div>
                    )}
                  </div>

                  {/* Candidates or Jobs Ranked Cards */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {(atlasResult.candidates || atlasResult.jobs || []).map((item: any, idx: number) => {
                      const tags = item.skills || item.requiredSkills || [];
                      return (
                        <div
                          key={item.id || idx}
                          className="bg-slate-950 border border-slate-800 hover:border-emerald-500/50 rounded-xl p-4 space-y-2.5 transition shadow-sm"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="flex items-center gap-1.5">
                                <span className="w-5 h-5 rounded-full bg-slate-800 text-slate-300 text-[10px] font-bold flex items-center justify-center">
                                  #{idx + 1}
                                </span>
                                <h4 className="text-sm font-bold text-white">
                                  {item.fullName || item.title || 'Record'}
                                </h4>
                              </div>
                              <p className="text-xs text-slate-400 ml-6">
                                {item.companyName ? `${item.companyName} • ${item.locationType || item.location}` : (item.title || 'Software Engineer')}
                              </p>
                            </div>

                            <div className="text-right">
                              <div className="text-sm font-bold font-mono text-emerald-400">
                                {((item.score ?? item.vectorScore ?? 0) * 100).toFixed(1)}%
                              </div>
                              <span className="text-[10px] text-slate-500 uppercase tracking-wider">
                                Match Score
                              </span>
                            </div>
                          </div>

                          {tags.length > 0 && (
                            <div className="flex flex-wrap gap-1 pt-1">
                              {tags.slice(0, 4).map((s: string, sIdx: number) => (
                                <span
                                  key={sIdx}
                                  className="px-1.5 py-0.5 bg-slate-900 border border-slate-800 text-slate-300 text-[10px] rounded"
                                >
                                  {s}
                                </span>
                              ))}
                              {tags.length > 4 && (
                                <span className="text-[10px] text-slate-500 self-center">
                                  +{tags.length - 4} more
                                </span>
                              )}
                            </div>
                          )}

                          <div className="flex items-center justify-between text-[11px] text-slate-400 pt-2 border-t border-slate-900">
                            {item.atsHealthScore ? (
                              <span>ATS Health: <strong className="text-indigo-400">{item.atsHealthScore}/100</strong></span>
                            ) : (
                              <span>Level: <strong className="text-indigo-400">{item.experienceLevel || 'Mid-level'}</strong></span>
                            )}
                            <span>Exp: <strong className="text-slate-300">{item.totalExperienceYears ?? item.minExperienceYears ?? 0} yrs</strong></span>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Live Aggregation Pipeline Code Preview */}
                  <div className="bg-slate-950 border border-slate-800 rounded-xl p-3.5 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-mono font-bold text-emerald-400 flex items-center gap-1.5">
                        <Code2 className="w-3.5 h-3.5" />
                        Executed MongoDB Atlas Aggregation Pipeline:
                      </span>
                      <span className="text-[10px] text-slate-500 font-mono">
                        Stage 1: $vectorSearch → Stage 2: $project
                      </span>
                    </div>
                    <pre className="font-mono text-[11px] text-slate-300 overflow-x-auto leading-relaxed bg-slate-900/60 p-3 rounded-lg border border-slate-800/80">
{JSON.stringify(atlasResult.pipeline || [
  {
    "$vectorSearch": {
      "index": "candidate_vector_index",
      "path": "embedding",
      "queryVector": "[...384 float numbers...]",
      "numCandidates": 100,
      "limit": atlasLimit,
      "filter": { "totalExperienceYears": { "$gte": atlasExpFilter } }
    }
  },
  {
    "$project": {
      "fullName": 1,
      "title": 1,
      "vectorScore": { "$meta": "vectorSearchScore" }
    }
  }
], null, 2)}
                    </pre>
                  </div>
                </div>
              )}
            </div>

            {/* SECTION 2: OFFICIAL MONGODB ATLAS VECTOR SEARCH INDEX JSON DEFINITION */}
            <div className="bg-slate-800/90 border border-slate-700/80 rounded-2xl p-6 shadow-xl space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-700/70 pb-4">
                <div>
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    <Layers className="w-4 h-4 text-emerald-400" />
                    Atlas Vector Search Index Configuration (JSON Editor)
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Copy and paste this exact index definition into your MongoDB Atlas Cluster Web UI under <strong>Search & Vector Search</strong>.
                  </p>
                </div>

                <button
                  onClick={() => {
                    const activeSpec =
                      atlasTarget === 'jobs'
                        ? (atlasIndexSpec?.jobSpec || {
                            name: "job_vector_index",
                            type: "vectorSearch",
                            definition: {
                              fields: [
                                { type: "vector", path: "embedding", numDimensions: 384, similarity: "cosine" },
                                { type: "vector", path: "skillsEmbedding", numDimensions: 384, similarity: "cosine" },
                                { type: "filter", path: "status" },
                                { type: "filter", path: "experienceLevel" },
                                { type: "filter", path: "minExperienceYears" },
                                { type: "filter", path: "locationType" }
                              ]
                            }
                          })
                        : (atlasIndexSpec?.spec || {
                            name: "candidate_vector_index",
                            type: "vectorSearch",
                            definition: {
                              fields: [
                                { type: "vector", path: "embedding", numDimensions: 384, similarity: "cosine" },
                                { type: "vector", path: "skillsEmbedding", numDimensions: 384, similarity: "cosine" },
                                { type: "filter", path: "status" },
                                { type: "filter", path: "totalExperienceYears" },
                                { type: "filter", path: "workStatus" },
                                { type: "filter", path: "title" }
                              ]
                            }
                          });
                    navigator.clipboard.writeText(JSON.stringify(activeSpec, null, 2));
                    setCopiedIndexSpec(true);
                    setTimeout(() => setCopiedIndexSpec(false), 2000);
                  }}
                  className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition shadow-sm"
                >
                  {copiedIndexSpec ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedIndexSpec ? 'Copied to Clipboard!' : `Copy ${atlasTarget === 'jobs' ? 'job_vector_index' : 'candidate_vector_index'} JSON`}
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 bg-slate-950 border border-slate-800 rounded-xl p-4 font-mono text-xs text-slate-300 overflow-x-auto leading-relaxed">
                  <pre>
{JSON.stringify(
  atlasTarget === 'jobs'
    ? (atlasIndexSpec?.jobSpec || { name: "job_vector_index", type: "vectorSearch" })
    : (atlasIndexSpec?.spec || { name: "candidate_vector_index", type: "vectorSearch",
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
        path: "title"
      }
    ]
  }
}), null, 2)}
                  </pre>
                </div>

                <div className="lg:col-span-5 space-y-3.5 text-xs text-slate-300">
                  <div className="bg-slate-900/80 border border-slate-800 p-3.5 rounded-xl space-y-2">
                    <h4 className="font-bold text-white flex items-center gap-1.5 text-xs">
                      <ShieldCheck className="w-4 h-4 text-emerald-400" />
                      Index Properties Breakdown:
                    </h4>
                    <ul className="space-y-1.5 text-slate-400">
                      <li>• <strong className="text-white">embedding:</strong> 384-dimensional cosine vector representing overall candidate profile.</li>
                      <li>• <strong className="text-white">skillsEmbedding:</strong> 384-dimensional isolated vector focused strictly on technical skills.</li>
                      <li>• <strong className="text-white">Indexed Filters:</strong> Allows filtering candidates by role, years of experience, or status <em>during</em> vector traversal (avoids post-filtering recall loss).</li>
                      <li>• <strong className="text-white">Algorithm:</strong> HNSW (Hierarchical Navigable Small World) graph indexing for logarithmic sub-15ms search.</li>
                    </ul>
                  </div>

                  <div className="bg-slate-900/80 border border-slate-800 p-3.5 rounded-xl space-y-1.5 text-[11px] text-slate-400">
                    <h5 className="font-semibold text-amber-300">Atlas Setup Steps (1 Minute):</h5>
                    <ol className="list-decimal list-inside space-y-1">
                      <li>Log in to your <strong>MongoDB Atlas Console</strong>.</li>
                      <li>Go to <strong>Database</strong> → <strong>Atlas Search</strong> → <strong>Create Search Index</strong>.</li>
                      <li>Select <strong>Atlas Vector Search (JSON Editor)</strong>.</li>
                      <li>Target collection: <code className="text-emerald-400">ats_parsing_db.candidates</code>.</li>
                      <li>Paste the JSON definition above and click <strong>Create Search Index</strong>.</li>
                    </ol>
                  </div>
                </div>
              </div>
            </div>

            {/* SECTION 3: COMPREHENSIVE ARCHITECTURE GUIDE - WHAT ELSE NEEDS TO BE IN THE MODEL */}
            <div className="bg-slate-800/90 border border-slate-700/80 rounded-2xl p-6 shadow-xl space-y-6">
              <div className="border-b border-slate-700/70 pb-4">
                <div className="flex items-center gap-2">
                  <Atom className="w-5 h-5 text-indigo-400" />
                  <h3 className="text-base font-bold text-white">
                    What Else Needs to Be in the AI Model & ATS Representation?
                  </h3>
                </div>
                <p className="text-xs text-slate-400 mt-1">
                  Why raw text embeddings alone fail in production hiring systems, and the 6 foundational model components required for an enterprise-grade / FYP ATS.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {/* 1. Hierarchical Multi-Vector Representation */}
                <div className="bg-slate-950 border border-slate-800 rounded-xl p-5 space-y-2.5">
                  <div className="flex items-center gap-2 text-emerald-400 font-bold text-sm">
                    <span className="w-6 h-6 rounded-lg bg-emerald-950 flex items-center justify-center text-xs font-mono border border-emerald-800">
                      1
                    </span>
                    Hierarchical Dual Vectors
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    A single monolithic vector compresses 3 pages into 384 numbers, causing <strong className="text-slate-200">semantic dilution</strong> (tooling gets lost in prose). 
                    The model must store:
                  </p>
                  <div className="bg-slate-900 p-2.5 rounded-lg font-mono text-[11px] text-slate-300 space-y-1">
                    <div>• <code className="text-emerald-400">embedding:</code> Global domain profile vector</div>
                    <div>• <code className="text-indigo-400">skillsEmbedding:</code> Isolated technical stack vector</div>
                    <div>• <code className="text-amber-400">chunkVectors:</code> Per-experience bullet vectors</div>
                  </div>
                </div>

                {/* 2. Evidence-Anchored Attribution (Zero Hallucination) */}
                <div className="bg-slate-950 border border-slate-800 rounded-xl p-5 space-y-2.5">
                  <div className="flex items-center gap-2 text-indigo-400 font-bold text-sm">
                    <span className="w-6 h-6 rounded-lg bg-indigo-950 flex items-center justify-center text-xs font-mono border border-indigo-800">
                      2
                    </span>
                    Evidence-Anchored Attribution
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    To defeat resume fraud and LLM hallucinations, every extracted skill must be backed by an exact verbatim quote span from the resume:
                  </p>
                  <div className="bg-slate-900 p-2.5 rounded-lg font-mono text-[11px] text-slate-300 space-y-1">
                    <div>• <span className="text-slate-400">skill:</span> "Docker"</div>
                    <div>• <span className="text-slate-400">evidence:</span> "Orchestrated container clusters"</div>
                    <div>• <span className="text-slate-400">confidence:</span> <span className="text-emerald-400">0.96</span></div>
                  </div>
                </div>

                {/* 3. Canonical Skill Taxonomy & Aliases */}
                <div className="bg-slate-950 border border-slate-800 rounded-xl p-5 space-y-2.5">
                  <div className="flex items-center gap-2 text-amber-400 font-bold text-sm">
                    <span className="w-6 h-6 rounded-lg bg-amber-950 flex items-center justify-center text-xs font-mono border border-amber-800">
                      3
                    </span>
                    Canonical Skill Taxonomy
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Unnormalized strings create false negatives in lexical search. The model ontology normalizes variations into standard tokens:
                  </p>
                  <div className="bg-slate-900 p-2.5 rounded-lg font-mono text-[11px] text-slate-300 space-y-1">
                    <div>• "k8s", "kube" → <span className="text-emerald-400">Kubernetes</span></div>
                    <div>• "React.js", "ReactJS" → <span className="text-emerald-400">React</span></div>
                    <div>• "Node", "NodeJS" → <span className="text-emerald-400">Node.js</span></div>
                  </div>
                </div>

                {/* 4. Temporality & Recency Decay */}
                <div className="bg-slate-950 border border-slate-800 rounded-xl p-5 space-y-2.5">
                  <div className="flex items-center gap-2 text-purple-400 font-bold text-sm">
                    <span className="w-6 h-6 rounded-lg bg-purple-950 flex items-center justify-center text-xs font-mono border border-purple-800">
                      4
                    </span>
                    Temporality & Recency Decay
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Skills used currently in 2024–2026 are 5x more relevant than a skill used once during an internship in 2017. The model applies exponential decay:
                  </p>
                  <div className="bg-slate-900 p-2.5 rounded-lg font-mono text-[11px] text-slate-300">
                    <span className="text-purple-400">w_recency = e^(-λ * Δt)</span>
                    <p className="text-[10px] text-slate-400 mt-1">Gives exponential priority to current stack depth.</p>
                  </div>
                </div>

                {/* 5. Bias Mitigation & PII Decoupling */}
                <div className="bg-slate-950 border border-slate-800 rounded-xl p-5 space-y-2.5">
                  <div className="flex items-center gap-2 text-rose-400 font-bold text-sm">
                    <span className="w-6 h-6 rounded-lg bg-rose-950 flex items-center justify-center text-xs font-mono border border-rose-800">
                      5
                    </span>
                    PII Masking & Debiased Vectors
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Embeddings must be computed <strong className="text-slate-200">strictly AFTER PII redaction</strong> (masking name, gender markers, phone, address, CNIC) so the vector space encodes pure technical capability:
                  </p>
                  <div className="bg-slate-900 p-2.5 rounded-lg font-mono text-[11px] text-slate-300">
                    <span className="text-rose-400">Demographic Parity Δ &lt; 0.03</span>
                    <p className="text-[10px] text-slate-400 mt-1">Prevents inadvertent demographic proxy embeddings.</p>
                  </div>
                </div>

                {/* 6. Multi-Signal Composite Scoring */}
                <div className="bg-slate-950 border border-slate-800 rounded-xl p-5 space-y-2.5">
                  <div className="flex items-center gap-2 text-blue-400 font-bold text-sm">
                    <span className="w-6 h-6 rounded-lg bg-blue-950 flex items-center justify-center text-xs font-mono border border-blue-800">
                      6
                    </span>
                    Multi-Signal RRF Hybrid Weights
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Never rank candidates on raw cosine distance alone. The research-grade composite scoring formula incorporates 5 distinct signals:
                  </p>
                  <div className="bg-slate-900 p-2.5 rounded-lg font-mono text-[11px] text-slate-300 space-y-0.5">
                    <div>• 35% Semantic Vector ($vectorSearch)</div>
                    <div>• 30% Required Skills Coverage</div>
                    <div>• 15% Lexical BM25 Keyword Overlap</div>
                    <div>• 10% Years of Experience Met</div>
                    <div>• 10% Education Tier Fit</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: PYTHON SOURCE CODE EXPLORER & DOWNLOAD */}
        {activeTab === 'code' && (
          <div className="pt-6 space-y-6 animate-fadeIn">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-white flex items-center gap-2">
                  <FileCode className="w-5 h-5 text-purple-400" />
                  Python Source Code & Pipeline Modules
                </h2>
                <p className="text-xs text-slate-400">
                  Inspect the complete Python architecture codebase directly in the browser or download .py files with 1-click.
                </p>
              </div>

              {selectedFile && (
                <div className="flex items-center gap-3">
                  <button
                    onClick={handleCopyCode}
                    className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition"
                  >
                    {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedCode ? 'Copied to Clipboard!' : 'Copy Code'}
                  </button>

                  <a
                    href={`/api/python/code/file/${selectedFile.fileName}`}
                    download={selectedFile.fileName}
                    className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition shadow-sm"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download {selectedFile.fileName}
                  </a>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* File List Column */}
              <div className="lg:col-span-4 space-y-2">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block px-1">
                  Python Modules ({pythonFiles.length})
                </span>

                <div className="space-y-1.5">
                  {pythonFiles.map((file) => (
                    <div
                      key={file.fileName}
                      onClick={() => setSelectedFile(file)}
                      className={`p-3 rounded-xl border cursor-pointer transition ${
                        selectedFile?.fileName === file.fileName
                          ? 'bg-slate-800 border-indigo-500 text-white shadow-md'
                          : 'bg-slate-800/40 border-slate-700/60 text-slate-300 hover:bg-slate-800/80'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-mono text-xs font-bold text-amber-300 flex items-center gap-1.5">
                          <FileCode className="w-3.5 h-3.5 text-amber-400" />
                          {file.fileName}
                        </span>
                        <span className="text-[10px] text-slate-400 font-mono">
                          {file.lineCount} lines
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 line-clamp-2">
                        {file.description}
                      </p>
                      <div className="mt-2 flex items-center gap-2">
                        <span className="px-2 py-0.5 bg-slate-900 rounded text-[9px] font-semibold text-slate-400 uppercase">
                          {file.category}
                        </span>
                        <span className="text-[10px] text-slate-500 font-mono">
                          {file.path}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Code Viewer Column */}
              <div className="lg:col-span-8 bg-slate-950 border border-slate-800 rounded-2xl p-5 overflow-hidden shadow-2xl flex flex-col">
                {selectedFile ? (
                  <>
                    <div className="flex flex-wrap items-center justify-between border-b border-slate-800 pb-3 mb-4 gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-sm font-bold text-amber-300">
                            {selectedFile.path}
                          </span>
                          <span className="px-2 py-0.5 bg-indigo-950/80 text-indigo-300 text-[10px] rounded font-bold">
                            Python 3
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 mt-0.5">
                          {selectedFile.description}
                        </p>
                      </div>

                      <div className="text-right text-[11px] font-mono text-slate-400">
                        <span>{selectedFile.lineCount} lines</span> • <span>{(selectedFile.bytes / 1024).toFixed(1)} KB</span>
                      </div>
                    </div>

                    <div className="overflow-x-auto max-h-[600px] scrollbar-thin scrollbar-thumb-slate-800">
                      <pre className="font-mono text-xs text-slate-300 leading-relaxed">
                        <code>{selectedFile.content}</code>
                      </pre>
                    </div>
                  </>
                ) : (
                  <div className="py-20 text-center text-slate-500">
                    Select a python file on the left to inspect code.
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
