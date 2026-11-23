import React, { useState, useEffect, useRef } from 'react';
import { UserRole, User, DeveloperProfile } from '../../types';
import {
  Layers,
  ShieldCheck,
  GraduationCap,
  Briefcase,
  Lock,
  ArrowRight,
  CheckCircle2,
  FileText,
  Zap,
  BarChart3,
  Cpu,
  Globe,
  Github,
  Award,
  Users,
  Search,
  Bot,
  SlidersHorizontal,
  ChevronRight,
  Code2,
  Brain,
  Star,
  Terminal,
  ExternalLink,
  Play,
  LogOut,
  UserCheck,
  Mail,
  Upload,
  RefreshCw,
  Phone,
  AlertTriangle,
  FileUp,
  Building2,
  Sparkles,
  Compass,
  Check,
  User as UserIcon
} from 'lucide-react';
import { MOCK_STUDENT_USER, MOCK_RECRUITER_USER } from '../../data/mockData';
import { extractTextFromPdfClient } from '../../utils/clientPdfExtractor';

interface LandingPageProps {
  onLogin: (user: User, role: UserRole) => void;
  onOpenAdminLogin: () => void;
  onOpenAuthModal: (role?: UserRole, tab?: 'signin' | 'signup') => void;
  developerProfile: DeveloperProfile;
  isAuthenticated?: boolean;
  currentUser?: User;
  currentRole?: UserRole;
  onGoToDashboard?: () => void;
  onSignOut?: () => void;
}

export interface JobMatchPreview {
  overallMatchScore: number;
  keywordMatchScore: number;
  semanticMatchScore: number;
  matchedRequiredSkills: string[];
  missingRequiredSkills: string[];
  matchedNiceSkills: string[];
  missingNiceSkills: string[];
  experienceMatch?: {
    requiredYears: number;
    candidateYears: number;
    isMet: boolean;
  };
  skillGapSeverity?: string;
  aiFeedback: string;
  bridgeActionPlan?: Array<{
    missingSkill: string;
    importance: string;
    learningAction: string;
    estimatedHours: number;
  }>;
}

export interface ParsedResultState {
  score: number;
  name: string;
  email: string;
  phone: string;
  technicalSkills: string[];
  toolsSkills: string[];
  softSkills: string[];
  summary: string;
  workExperience: Array<{ role: string; company: string; highlights?: string[] }>;
  formattingIssues: string[];
  strengths: string[];
  improvements: string[];
  latencyMs: number;
  jobMatch?: JobMatchPreview | null;
}

const SAMPLE_PRESETS = [
  {
    id: 'sanaullah',
    label: 'Sanaullah (AI / ML Engineer)',
    category: 'AI & Machine Learning',
    fileName: 'sanaullah_ai_ml_resume.pdf',
    text: `Sanaullah
Lead AI / ML Systems Engineer & Deep Learning Specialist
sanaullah786shah92@gmail.com | +1 (555) 019-2831 | github.com/sanaullah-ai

SUMMARY
Lead AI / ML Systems Engineer specializing in deep learning model architectures, language model fine-tuning (QLoRA), dense vector embeddings, PyTorch, RAG architectures, and semantic scoring systems.

SKILLS
- Machine Learning & Deep Learning: PyTorch, TensorFlow, Hugging Face Transformers, QLoRA, LoRA, Vector Search, RAG
- AI Frameworks & Tooling: LangChain, LlamaIndex, Sentence-Transformers, NLP
- MLOps & Cloud: FastAPI, Python, Docker, Triton Inference Server, MongoDB Atlas, AWS
- Full-Stack & Tooling: React, TypeScript, Node.js, Git, Linux

WORK EXPERIENCE
Lead AI / ML Engineer — AuraATS Cognitive Systems (2022 – Present)
- Designed and engineered automated ATS resume parsing pipelines processing candidate profiles with 99.4% accuracy.
- Fine-tuned language models on recruiter decision datasets, implementing custom dense vector embeddings and cosine similarity scoring.
- Implemented real-time 80% ATS match guard for candidate job qualification validation, reducing screening cycles by 40%.

Senior Machine Learning Engineer — NeuralScale Labs (2019 – 2022)
- Built distributed vector retrieval pipelines using sentence-transformers and semantic clustering.
- Developed automated dataset annotation and evaluation pipelines for NLP classification tasks.`,
  },
  {
    id: 'sarah',
    label: 'Sarah Jenkins (Frontend Staff Engineer)',
    category: 'Frontend Web',
    fileName: 'sarah_jenkins_frontend.pdf',
    text: `Sarah Jenkins
Staff Frontend Engineer & Design Systems Architect
sarah.jenkins@frontend-labs.io | +1 (415) 890-1234 | San Francisco, CA

SUMMARY
Frontend leader with 7+ years architecting high-performance web applications in React, TypeScript, Next.js, and modern CSS tooling. Deep focus on web performance, accessibility, and design systems.

TECHNICAL SKILLS
- Languages: TypeScript, JavaScript, HTML5, CSS3, GraphQL, SQL
- Frameworks: React, Next.js, Redux Toolkit, Tailwind CSS, Vite, Jest, Cypress
- Tooling: Webpack, Git, GitHub Actions, Docker, Figma, Storybook

EXPERIENCE
Staff Frontend Engineer — TechFlow Innovations (2021 – Present)
- Led frontend migration to Next.js and TypeScript, increasing Lighthouse score from 68 to 97.
- Developed multi-brand component design system used by 65 engineers across 4 product teams.
- Decreased Core Web Vitals LCP by 45% and reduced bundle payload by 120KB.

Senior UI Developer — Veloce Media (2018 – 2021)
- Built responsive client dashboards handling over 2M monthly active users.
- Automated end-to-end testing with Cypress and Playwright in CI/CD pipeline.`,
  },
  {
    id: 'david',
    label: 'David Miller (DevOps & Cloud Architect)',
    category: 'Cloud / DevOps',
    fileName: 'david_miller_devops.pdf',
    text: `David Miller
Principal Cloud Infrastructure & DevOps Engineer
david.miller@cloudops-pro.com | +1 (206) 555-7890 | Seattle, WA

PROFESSIONAL SUMMARY
DevOps Architect specializing in multi-region AWS and GCP cloud infrastructure, Kubernetes orchestration, Terraform Infrastructure as Code (IaC), and automated CI/CD pipelines.

CORE COMPETENCIES
- Cloud: AWS, Amazon Web Services, GCP, Google Cloud, Azure
- DevOps: Kubernetes, Docker, Terraform, Ansible, Jenkins, GitHub Actions, Helm, ArgoCD
- Languages: Go, Golang, Python, Bash, Shell, SQL
- Monitoring: Prometheus, Grafana, Datadog, Linux, Nginx

WORK HISTORY
Lead Cloud Architect — Enterprise Scaler Inc. (2020 – Present)
- Designed zero-downtime Kubernetes deployment topologies across 3 AWS availability zones.
- Reduced infrastructure spend by $340,000 annually through autoscaling policies and reserved instances.
- Architected immutable Terraform modules managing 450+ cloud resources.`,
  },
];

const SAMPLE_DEMO_TEXT = SAMPLE_PRESETS[0].text;

const JD_PRESETS = [
  {
    id: 'jd_aiml',
    label: 'AI / ML Systems Engineer',
    text: `AI / Machine Learning Systems Engineer
Requirements: 3+ years of experience building production ML pipelines and semantic search systems.
Required Skills: Python, PyTorch, FastAPI, Docker, Vector DB, RAG, TypeScript, React
Nice to Have: AWS, Kubernetes, Hugging Face, NLP
Responsibilities:
- Design and deploy low-latency document parsing and semantic matching services.
- Build scalable vector retrieval pipelines and automated evaluation benchmarks.`,
  },
  {
    id: 'jd_frontend',
    label: 'Staff Frontend Engineer',
    text: `Staff Frontend Engineer (React & TypeScript)
Requirements: 5+ years of experience leading modern web architecture and design systems.
Required Skills: React, TypeScript, Next.js, Tailwind CSS, GraphQL, Jest
Nice to Have: Cypress, Playwright, Docker, Figma
Responsibilities:
- Architect accessible, high-performance frontend applications and component libraries.
- Optimize Core Web Vitals and collaborate across product and backend teams.`,
  },
  {
    id: 'jd_devops',
    label: 'Cloud & DevOps Architect',
    text: `Cloud Infrastructure & DevOps Architect
Requirements: 4+ years managing multi-region cloud workloads and Kubernetes clusters.
Required Skills: AWS, Kubernetes, Docker, Terraform, CI/CD, Linux, Python
Nice to Have: GCP, Prometheus, Grafana, Go
Responsibilities:
- Automate immutable cloud infrastructure with Terraform and GitHub Actions.
- Maintain 99.99% uptime SLA with observability dashboards and zero-downtime rollouts.`,
  },
];

const TECHNICAL_SKILL_DICTIONARY = [
  'React', 'Next.js', 'TypeScript', 'JavaScript', 'Node.js', 'Express', 'Python', 'FastAPI',
  'PyTorch', 'TensorFlow', 'LangChain', 'Hugging Face', 'Vector DB',
  'RAG', 'NLP', 'Docker', 'Kubernetes', 'AWS', 'GCP', 'Azure', 'PostgreSQL', 'MongoDB',
  'Redis', 'GraphQL', 'Tailwind CSS', 'Terraform', 'CI/CD', 'Git', 'Linux', 'SQL', 'C++',
  'Go', 'Golang', 'Java', 'Redux', 'Vite', 'Jest', 'Cypress', 'Playwright'
];

const TOOLS_DICTIONARY = [
  'Docker', 'Kubernetes', 'AWS', 'GCP', 'Azure', 'Terraform', 'Git', 'GitHub Actions',
  'Jenkins', 'Helm', 'ArgoCD', 'Prometheus', 'Grafana', 'Datadog', 'Figma', 'Webpack', 'Vite'
];

function parseResumeLocally(text: string, jdText?: string): ParsedResultState {
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
  const name = lines[0] || 'Candidate';
  const emailMatch = text.match(/([a-zA-Z0-9._-]+@[a-zA-Z0-9._-]+\.[a-zA-Z0-9._-]+)/gi);
  const email = emailMatch ? emailMatch[0] : 'Not detected';
  const phoneMatch = text.match(/(\+?[0-9]{1,3}[-.\s]?)?\(?[0-9]{3}\)?[-.\s]?[0-9]{3}[-.\s]?[0-9]{4}/g);
  const phone = phoneMatch ? phoneMatch[0] : 'Not detected';

  const textLower = text.toLowerCase();
  const technicalSkills = TECHNICAL_SKILL_DICTIONARY.filter(skill =>
    textLower.includes(skill.toLowerCase())
  );
  const toolsSkills = TOOLS_DICTIONARY.filter(tool =>
    textLower.includes(tool.toLowerCase())
  );

  let score = 25;
  if (text.length >= 250) score += 10;
  if (email !== 'Not detected') score += 10;
  if (phone !== 'Not detected') score += 8;
  score += Math.min(25, technicalSkills.length * 3);
  if (textLower.includes('experience') || textLower.includes('work')) score += 10;
  if (textLower.includes('education') || textLower.includes('summary')) score += 6;
  score = Math.min(96, Math.max(20, score));

  const strengths = [
    `Identified ${technicalSkills.length} relevant technical keywords`,
    email !== 'Not detected' ? 'Valid contact email parsed cleanly' : 'Resume structure detected',
  ];

  const formattingIssues: string[] = [];
  if (phone === 'Not detected') formattingIssues.push('Add a standard phone number format for recruiter screening');
  if (!textLower.includes('education')) formattingIssues.push('Explicit Education section recommended for ATS ranking');
  if (technicalSkills.length < 4) formattingIssues.push('Include additional role-specific technical skills in a dedicated SKILLS block');

  let jobMatch: JobMatchPreview | null = null;
  if (jdText && jdText.trim().length >= 15) {
    const jdLower = jdText.toLowerCase();
    const jdSkills = TECHNICAL_SKILL_DICTIONARY.filter(sk => jdLower.includes(sk.toLowerCase()));
    const matchedRequiredSkills = jdSkills.filter(sk => textLower.includes(sk.toLowerCase()));
    const missingRequiredSkills = jdSkills.filter(sk => !matchedRequiredSkills.includes(sk));
    const kwScore = jdSkills.length > 0 ? Math.round((matchedRequiredSkills.length / jdSkills.length) * 100) : 35;
    const overallMatchScore = Math.min(98, Math.max(10, Math.round(kwScore * 0.75 + (technicalSkills.length > 0 ? 15 : 5))));
    jobMatch = {
      overallMatchScore,
      keywordMatchScore: kwScore,
      semanticMatchScore: kwScore,
      matchedRequiredSkills,
      missingRequiredSkills,
      matchedNiceSkills: [],
      missingNiceSkills: [],
      aiFeedback:
        missingRequiredSkills.length === 0
          ? `Strong alignment (${overallMatchScore}%): Verified all key requirements detected in the job description.`
          : `Matched ${matchedRequiredSkills.length} of ${jdSkills.length} detected JD skills. Add or build experience with ${missingRequiredSkills.slice(0, 4).join(', ')} to raise fit.`,
    };
  }

  return {
    score,
    name,
    email,
    phone,
    technicalSkills,
    toolsSkills,
    softSkills: [],
    summary: lines.slice(1, 4).join(' ').slice(0, 220) || 'Candidate profile extracted.',
    workExperience: [],
    formattingIssues,
    strengths,
    improvements: formattingIssues,
    latencyMs: 18,
    jobMatch,
  };
}

export const LandingPage: React.FC<LandingPageProps> = ({
  onLogin,
  onOpenAdminLogin,
  onOpenAuthModal,
  developerProfile,
  isAuthenticated,
  currentUser,
  currentRole,
  onGoToDashboard,
  onSignOut,
}) => {
  const [activeTab, setActiveTab] = useState<'candidates' | 'recruiters' | 'engine'>('candidates');
  const [testerText, setTesterText] = useState(SAMPLE_DEMO_TEXT);
  const [jobDescriptionText, setJobDescriptionText] = useState(JD_PRESETS[0].text);
  const [activeJdPresetId, setActiveJdPresetId] = useState<string>(JD_PRESETS[0].id);
  const [activePresetId, setActivePresetId] = useState<string>('sanaullah');
  const [activeFileName, setActiveFileName] = useState<string>('sanaullah_ai_ml_resume.pdf');
  const [isTextDirty, setIsTextDirty] = useState<boolean>(false);
  const [isUploadingFile, setIsUploadingFile] = useState<boolean>(false);
  const [testerError, setTesterError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [parsedDemoResult, setParsedDemoResult] = useState<ParsedResultState | null>(null);
  const [isTesting, setIsTesting] = useState(false);

  // Unified backend live tester: parses resume + evaluates Job Description match
  const handleTestResume = async (
    textToTest?: string,
    filename?: string,
    jdToTest?: string,
    fileBase64?: string
  ) => {
    const currentText = typeof textToTest === 'string' ? textToTest : testerText;
    const currentFname = filename || activeFileName;
    const currentJd = typeof jdToTest === 'string' ? jdToTest : jobDescriptionText;

    if (!currentText.trim() && !fileBase64) {
      setTesterError('Please paste resume text or upload a searchable PDF/TXT resume.');
      return;
    }

    setIsTesting(true);
    setTesterError(null);
    const startTime = Date.now();

    try {
      const res = await fetch('/api/live-test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          resumeText: currentText,
          fileBase64,
          fileName: currentFname,
          jobDescription: currentJd,
        }),
      });

      const data = await res.json();
      if (res.ok && data.success && data.parsed) {
        if (data.extractedText && data.extractedText !== currentText) {
          setTesterText(data.extractedText);
        }
        const p = data.parsed;
        setParsedDemoResult({
          score: p.atsHealthScore ?? 75,
          name: p.fullName || 'Candidate Profile',
          email: p.email || 'Not detected',
          phone: p.phone || 'Not detected',
          technicalSkills: p.extractedSkills?.technical || [],
          toolsSkills: p.extractedSkills?.tools || [],
          softSkills: p.extractedSkills?.soft || [],
          summary: p.summary || '',
          workExperience: (p.workExperience || []).map((w: any) => ({
            role: w.role || 'Role listed in resume',
            company: w.company || '',
            highlights: w.highlights || [],
          })),
          formattingIssues: p.formattingIssues || [],
          strengths: p.strengths || [],
          improvements: p.improvements || [],
          latencyMs: data.latencyMs || (Date.now() - startTime),
          jobMatch: data.jobMatch || null,
        });
        setIsTextDirty(false);
        return;
      }

      if (!res.ok) {
        setTesterError(data?.error || 'Could not analyze this document. Please check that the resume text is readable.');
        return;
      }

      const local = parseResumeLocally(currentText, currentJd);
      setParsedDemoResult(local);
      setIsTextDirty(false);
    } catch (err) {
      const local = parseResumeLocally(currentText, currentJd);
      setParsedDemoResult(local);
      setIsTextDirty(false);
    } finally {
      setIsTesting(false);
    }
  };

  useEffect(() => {
    setParsedDemoResult(parseResumeLocally(SAMPLE_DEMO_TEXT, JD_PRESETS[0].text));
  }, []);

  const handleSelectPreset = (preset: typeof SAMPLE_PRESETS[0]) => {
    setActivePresetId(preset.id);
    setActiveFileName(preset.fileName);
    setTesterText(preset.text);
    setIsTextDirty(false);
    setTesterError(null);
    handleTestResume(preset.text, preset.fileName, jobDescriptionText);
  };

  const handleSelectJdPreset = (jd: typeof JD_PRESETS[0]) => {
    setActiveJdPresetId(jd.id);
    setJobDescriptionText(jd.text);
    setIsTextDirty(false);
    if (testerText.trim()) {
      handleTestResume(testerText, activeFileName, jd.text);
    }
  };

  const handleFileUploadTester = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingFile(true);
    setTesterError(null);
    try {
      if (file.name.toLowerCase().endsWith('.pdf') || file.type === 'application/pdf') {
        const pdfRes = await extractTextFromPdfClient(file);
        if (pdfRes.success && pdfRes.text.trim()) {
          setTesterText(pdfRes.text);
          setActiveFileName(file.name);
          setActivePresetId('custom');
          setIsTextDirty(false);
          await handleTestResume(pdfRes.text, file.name, jobDescriptionText);
        } else {
          // Send PDF base64 directly to backend extraction + analysis pipeline
          const buf = await file.arrayBuffer();
          const bytes = new Uint8Array(buf);
          const chunks: string[] = [];
          for (let i = 0; i < bytes.length; i += 0x8000) {
            chunks.push(String.fromCharCode.apply(null, Array.from(bytes.subarray(i, i + 0x8000))));
          }
          const base64 = btoa(chunks.join(''));
          setActiveFileName(file.name);
          setActivePresetId('custom');
          await handleTestResume('', file.name, jobDescriptionText, base64);
        }
      } else {
        const extracted = await file.text();
        if (extracted.trim()) {
          setTesterText(extracted);
          setActiveFileName(file.name);
          setActivePresetId('custom');
          setIsTextDirty(false);
          await handleTestResume(extracted, file.name, jobDescriptionText);
        } else {
          setTesterError(`"${file.name}" appears to be empty.`);
        }
      }
    } catch (err: any) {
      console.error('Failed to read uploaded file:', err);
      setTesterError(err?.message || 'Failed to read uploaded document.');
    } finally {
      setIsUploadingFile(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col selection:bg-blue-600 selection:text-white">
      
      {/* 1. PUBLIC NAVBAR HEADER */}
      <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          
          {/* Logo & Brand */}
          <div
            onClick={() => onGoToDashboard && onGoToDashboard()}
            className={`flex items-center space-x-3 ${isAuthenticated ? 'cursor-pointer group' : ''}`}
            title={isAuthenticated ? 'Go to Dashboard' : 'AuraATS Enterprise'}
          >
            <div className="w-9 h-9 rounded-xl bg-slate-900 text-white flex items-center justify-center shadow-xs">
              <Layers className="w-4 h-4 text-blue-400" />
            </div>
            <div>
              <div className="flex items-center space-x-1.5">
                <span className="font-bold text-lg tracking-tight text-slate-900 font-sans">
                  Aura<span className="text-blue-600">ATS</span>
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                  Enterprise Platform
                </span>
              </div>
              <span className="text-[11px] text-slate-500 hidden sm:block">
                Precision ATS Resume Parsing & Skill Alignment
              </span>
            </div>
          </div>

          {/* Quick Nav Links */}
          <nav className="hidden lg:flex items-center space-x-6 text-xs font-semibold text-slate-600">
            <a href="#features" className="hover:text-blue-600 transition">Core Modules</a>
            <a href="#how-it-works" className="hover:text-blue-600 transition">How It Works</a>
            <a href="#live-tester" className="hover:text-blue-600 transition">Live ATS Tester</a>
            <a href="#developer" className="hover:text-blue-600 transition">Engineering Team</a>
          </nav>

          {/* Auth Action Buttons */}
          <div className="flex items-center space-x-2 sm:space-x-3">
            {isAuthenticated && currentUser ? (
              <>
                {onOpenAdminLogin && currentRole === 'admin' && (
                  <button
                    onClick={onOpenAdminLogin}
                    className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-emerald-400 border border-slate-700 rounded-xl text-xs font-bold flex items-center gap-1.5 transition shadow-xs"
                    title="SaaS Systems Control Center"
                  >
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                    <span className="hidden sm:inline">Admin Console</span>
                  </button>
                )}

                <div className="flex items-center space-x-2 bg-slate-100 px-3 py-1 rounded-xl border border-slate-200">
                  <img
                    src={currentUser.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'}
                    alt={currentUser.name}
                    className="w-6 h-6 rounded-full object-cover ring-1 ring-slate-300"
                  />
                  <div className="hidden sm:block text-left text-xs">
                    <span className="font-bold text-slate-800 block leading-tight max-w-[110px] truncate">{currentUser.name}</span>
                    <span className="text-[10px] text-slate-500 font-semibold uppercase">
                      {currentRole === 'student' ? 'Candidate' : currentRole === 'recruiter' ? 'Recruiter' : currentRole === 'institution' ? 'Institution' : 'Admin'}
                    </span>
                  </div>
                </div>

                {onGoToDashboard && (
                  <button
                    id="landing-go-to-dashboard-btn"
                    onClick={onGoToDashboard}
                    className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs shadow-xs flex items-center gap-1.5 transition"
                    title="Return to your active dashboard session"
                  >
                    <span>Dashboard</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}

                {onSignOut && (
                  <button
                    id="landing-signout-btn"
                    onClick={onSignOut}
                    className="px-2.5 py-1.5 bg-white hover:bg-rose-50 text-slate-600 hover:text-rose-700 hover:border-rose-200 border border-slate-200 rounded-xl text-xs font-semibold flex items-center gap-1 transition"
                    title="Sign Out of Portal"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Sign Out</span>
                  </button>
                )}
              </>
            ) : (
              <>
                <button
                  onClick={onOpenAdminLogin}
                  className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-emerald-400 border border-slate-700 rounded-xl text-xs font-bold flex items-center gap-1.5 transition shadow-xs"
                  title="SaaS Systems Control Center"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="hidden sm:inline">Admin Console</span>
                </button>

                <button
                  onClick={() => onOpenAuthModal('student', 'signin')}
                  className="px-3.5 py-1.5 bg-white hover:bg-slate-50 text-slate-800 rounded-xl text-xs font-bold transition border border-slate-300"
                >
                  Sign In
                </button>

                <button
                  onClick={() => onOpenAuthModal('student', 'signup')}
                  className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs shadow-xs flex items-center gap-1.5 transition"
                >
                  <span>Get Started</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </>
            )}
          </div>

        </div>
      </header>

      {/* 2. HERO SECTION */}
      <section className="relative pt-16 pb-20 border-b border-slate-200 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 space-y-8 text-center">
          
          {/* Subtle Tagline Badge */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-slate-100 border border-slate-200 text-slate-800 text-xs font-semibold">
            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
            <span>Intelligent Resume Analysis &amp; Bidirectional Talent Matching</span>
          </div>

          {/* Headline & Subhead */}
          <div className="max-w-4xl mx-auto space-y-4">
            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-slate-900 leading-[1.18]">
              Enterprise Resume Intelligence &amp; Bidirectional Talent Matching
            </h1>

            <p className="text-base sm:text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed">
              AuraATS empowers engineering applicants to align resumes with strict Applicant Tracking Systems, while providing corporate recruiters with automated 80% match eligibility filters and instant talent shortlists.
            </p>
          </div>

          {/* Action CTAs & 1-Click Portals */}
          {isAuthenticated && currentUser ? (
            <div className="space-y-4 pt-2">
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>
                  Active Session: Signed in as <strong>{currentUser.name}</strong> (
                  {currentRole === 'student' ? 'Candidate Portal' : currentRole === 'recruiter' ? 'Recruiter Portal' : currentRole === 'institution' ? 'Institution Hub' : 'SaaS Admin'}
                  )
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3">
                {onGoToDashboard && (
                  <button
                    onClick={onGoToDashboard}
                    className="px-6 py-3 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs sm:text-sm rounded-xl shadow-xs flex items-center gap-2 transition"
                  >
                    {currentRole === 'student' ? (
                      <GraduationCap className="w-4 h-4" />
                    ) : currentRole === 'recruiter' ? (
                      <Briefcase className="w-4 h-4" />
                    ) : (
                      <ShieldCheck className="w-4 h-4" />
                    )}
                    <span>
                      Return to {currentRole === 'student' ? 'Candidate Dashboard' : currentRole === 'recruiter' ? 'Recruiter Workspace' : currentRole === 'institution' ? 'Institution Hub' : 'Admin Portal'}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}

                {currentRole === 'student' ? (
                  <button
                    onClick={() => onLogin(MOCK_RECRUITER_USER, 'recruiter')}
                    className="px-5 py-3 bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 font-bold text-xs sm:text-sm rounded-xl shadow-xs flex items-center gap-2 transition"
                  >
                    <Briefcase className="w-4 h-4 text-blue-600" />
                    <span>Launch Recruiter Workspace</span>
                  </button>
                ) : (
                  <button
                    onClick={() => onLogin(MOCK_STUDENT_USER, 'student')}
                    className="px-5 py-3 bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 font-bold text-xs sm:text-sm rounded-xl shadow-xs flex items-center gap-2 transition"
                  >
                    <GraduationCap className="w-4 h-4 text-blue-600" />
                    <span>Launch Candidate Portal</span>
                  </button>
                )}

                {onSignOut && (
                  <button
                    onClick={onSignOut}
                    className="px-4 py-3 bg-white hover:bg-rose-50 text-rose-700 border border-rose-200 font-bold text-xs sm:text-sm rounded-xl shadow-xs flex items-center gap-2 transition"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Sign Out</span>
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                id="hero-create-account-btn"
                onClick={() => onOpenAuthModal('student', 'signup')}
                className="px-6 py-3.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs sm:text-sm rounded-xl shadow-xs flex items-center gap-2 transition"
              >
                <UserIcon className="w-4 h-4 text-white" />
                <span>Create New Account</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                id="hero-signin-btn"
                onClick={() => onOpenAuthModal('student', 'signin')}
                className="px-5 py-3.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs sm:text-sm rounded-xl shadow-xs flex items-center gap-2 transition"
              >
                <span>Sign In to Account</span>
              </button>

              <button
                onClick={() => onLogin(MOCK_STUDENT_USER, 'student')}
                className="px-4 py-3.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 font-semibold text-xs rounded-xl shadow-xs flex items-center gap-1.5 transition"
                title="Launch preloaded interactive candidate demo"
              >
                <GraduationCap className="w-4 h-4 text-blue-500" />
                <span>Candidate Demo</span>
              </button>

              <button
                onClick={() => onLogin(MOCK_RECRUITER_USER, 'recruiter')}
                className="px-4 py-3.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 font-semibold text-xs rounded-xl shadow-xs flex items-center gap-1.5 transition"
                title="Launch preloaded interactive recruiter demo"
              >
                <Briefcase className="w-4 h-4 text-indigo-500" />
                <span>Recruiter Demo</span>
              </button>

              <button
                onClick={onOpenAdminLogin}
                className="px-4 py-3.5 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 font-semibold text-xs rounded-xl shadow-xs flex items-center gap-1.5 transition"
              >
                <ShieldCheck className="w-4 h-4 text-slate-600" />
                <span>Admin Console</span>
              </button>
            </div>
          )}

          {/* Highlights Metrics Cards */}
          <div className="pt-8 grid grid-cols-2 lg:grid-cols-4 gap-4 max-w-4xl mx-auto text-left">
            <div className="p-5 bg-white border border-slate-200 rounded-2xl shadow-xs space-y-1">
              <div className="text-2xl font-extrabold text-slate-900 font-mono">≥ 80%</div>
              <div className="text-xs font-bold text-slate-800">Match Guard Protocol</div>
              <div className="text-[11px] text-slate-500 leading-snug">Guarantees high relevance before job application submission</div>
            </div>

            <div className="p-5 bg-white border border-slate-200 rounded-2xl shadow-xs space-y-1">
              <div className="text-2xl font-extrabold text-emerald-600 font-mono">Instant</div>
              <div className="text-xs font-bold text-slate-800">ATS Resume Diagnostics</div>
              <div className="text-[11px] text-slate-500 leading-snug">Accurate contact, skills &amp; experience extraction in seconds</div>
            </div>

            <div className="p-5 bg-white border border-slate-200 rounded-2xl shadow-xs space-y-1">
              <div className="text-2xl font-extrabold text-blue-600 font-mono">200+</div>
              <div className="text-xs font-bold text-slate-800">Tech Taxonomy Terms</div>
              <div className="text-[11px] text-slate-500 leading-snug">Structured extraction of modern frameworks, tools & databases</div>
            </div>

            <div className="p-5 bg-white border border-slate-200 rounded-2xl shadow-xs space-y-1">
              <div className="text-2xl font-extrabold text-slate-900 font-mono">Isolated</div>
              <div className="text-xs font-bold text-slate-800">Strict RBAC Portals</div>
              <div className="text-[11px] text-slate-500 leading-snug">Separate Candidate, Recruiter, University & Admin scopes</div>
            </div>
          </div>

        </div>
      </section>

      {/* 3. PLATFORM CORE FEATURES SECTION */}
      <section id="features" className="py-16 bg-slate-50 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          
          <div className="text-center space-y-2.5 max-w-2xl mx-auto">
            <span className="px-3 py-1 rounded-full text-xs font-semibold bg-slate-200 text-slate-800 border border-slate-300">
              System Capabilities
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              End-to-End Recruitment &amp; Skill Diagnostics Engine
            </h2>
            <p className="text-xs sm:text-sm text-slate-600">
              Explore how AuraATS streamlines resume screening and candidate evaluation for both job seekers and hiring teams.
            </p>
          </div>

          {/* Feature Toggle Buttons */}
          <div className="flex justify-center border-b border-slate-200 space-x-4 sm:space-x-8 text-xs font-bold overflow-x-auto scrollbar-none pb-0.5">
            <button
              onClick={() => setActiveTab('candidates')}
              className={`pb-3 flex items-center space-x-2 transition border-b-2 shrink-0 ${
                activeTab === 'candidates'
                  ? 'border-blue-600 text-blue-700'
                  : 'border-transparent text-slate-500 hover:text-slate-900'
              }`}
            >
              <GraduationCap className="w-4 h-4" />
              <span>For Candidates &amp; Students</span>
            </button>

            <button
              onClick={() => setActiveTab('recruiters')}
              className={`pb-3 flex items-center space-x-2 transition border-b-2 shrink-0 ${
                activeTab === 'recruiters'
                  ? 'border-blue-600 text-blue-700'
                  : 'border-transparent text-slate-500 hover:text-slate-900'
              }`}
            >
              <Briefcase className="w-4 h-4" />
              <span>For Corporate Recruiters &amp; HR</span>
            </button>

            <button
              onClick={() => setActiveTab('engine')}
              className={`pb-3 flex items-center space-x-2 transition border-b-2 shrink-0 ${
                activeTab === 'engine'
                  ? 'border-blue-600 text-blue-700'
                  : 'border-transparent text-slate-500 hover:text-slate-900'
              }`}
            >
              <Cpu className="w-4 h-4" />
              <span>Matching Architecture</span>
            </button>
          </div>

          {/* TAB 1: CANDIDATES */}
          {activeTab === 'candidates' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="p-6 bg-white rounded-2xl border border-slate-200 shadow-xs space-y-3">
                <div className="p-2.5 bg-blue-50 rounded-xl w-fit text-blue-700 border border-blue-200">
                  <FileText className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-slate-900 text-base">Instant Resume Text &amp; PDF Parsing</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Upload PDF documents or paste plain text. Our engine parses contact details, work timeline, education, and technical skills instantly.
                </p>
              </div>

              <div className="p-6 bg-white rounded-2xl border border-slate-200 shadow-xs space-y-3">
                <div className="p-2.5 bg-emerald-50 rounded-xl w-fit text-emerald-700 border border-emerald-200">
                  <BarChart3 className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-slate-900 text-base">ATS Health Score &amp; Feedback</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Get real-time scores out of 100 with formatting diagnostics, keyword recommendations, and contact detection verification.
                </p>
              </div>

              <div className="p-6 bg-white rounded-2xl border border-slate-200 shadow-xs space-y-3">
                <div className="p-2.5 bg-amber-50 rounded-xl w-fit text-amber-700 border border-amber-200">
                  <SlidersHorizontal className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-slate-900 text-base">Skill Gap Analysis &amp; Match Guard</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Audit your resume against live Job Descriptions. See missing keywords and verify if your profile meets the required ≥80% match guard.
                </p>
              </div>
            </div>
          )}

          {/* TAB 2: RECRUITERS */}
          {activeTab === 'recruiters' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="p-6 bg-white rounded-2xl border border-slate-200 shadow-xs space-y-3">
                <div className="p-2.5 bg-blue-50 rounded-xl w-fit text-blue-700 border border-blue-200">
                  <Briefcase className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-slate-900 text-base">Job Creation &amp; Custom Thresholds</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Publish requisitions with structured criteria. Set required tech stacks, minimum experience tiers, and strict match gates.
                </p>
              </div>

              <div className="p-6 bg-white rounded-2xl border border-slate-200 shadow-xs space-y-3">
                <div className="p-2.5 bg-indigo-50 rounded-xl w-fit text-indigo-700 border border-indigo-200">
                  <Users className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-slate-900 text-base">Automated Candidate Shortlists</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Only high-match applicants populate your active candidate table. Filter profiles by verified skills and ATS confidence scores.
                </p>
              </div>

              <div className="p-6 bg-white rounded-2xl border border-slate-200 shadow-xs space-y-3">
                <div className="p-2.5 bg-emerald-50 rounded-xl w-fit text-emerald-700 border border-emerald-200">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-slate-900 text-base">Pipeline &amp; Interview Management</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Advance candidate stages from Applied to Under Review, Shortlisted, Interview Scheduled, and Hired with real-time notifications.
                </p>
              </div>
            </div>
          )}

          {/* TAB 3: MATCHING ARCHITECTURE */}
          {activeTab === 'engine' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-xs space-y-2">
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">Document Ingest</span>
                <h4 className="font-bold text-slate-900 text-sm">Clean PDF Extraction</h4>
                <p className="text-xs text-slate-600 leading-relaxed">Extracts structured readable resume text from digital and scanned PDFs without formatting noise.</p>
              </div>

              <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-xs space-y-2">
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-blue-50 text-blue-700 border border-blue-200">Skill Taxonomy</span>
                <h4 className="font-bold text-slate-900 text-sm">Canonical Normalization</h4>
                <p className="text-xs text-slate-600 leading-relaxed">Resolves technical synonyms and frameworks accurately across candidate profiles and job requisitions.</p>
              </div>

              <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-xs space-y-2">
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">Gap Diagnostics</span>
                <h4 className="font-bold text-slate-900 text-sm">JD Compatibility Audit</h4>
                <p className="text-xs text-slate-600 leading-relaxed">Compares resume competencies directly against live job descriptions with clear improvement paths.</p>
              </div>

              <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-xs space-y-2">
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-purple-50 text-purple-700 border border-purple-200">Match Guard</span>
                <h4 className="font-bold text-slate-900 text-sm">80% Eligibility Verification</h4>
                <p className="text-xs text-slate-600 leading-relaxed">Protects recruiter queues by verifying strong skill alignment before candidate applications submit.</p>
              </div>
            </div>
          )}

        </div>
      </section>

      {/* 4. LIVE INTERACTIVE ATS TESTER PLAYGROUND */}
      <section id="live-tester" className="py-16 bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          
          <div className="text-center space-y-2">
            <span className="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 inline-flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
              Interactive ATS Workbench
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              Live Resume Parsing &amp; Job Description Matching
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 max-w-2xl mx-auto">
              Upload your PDF/TXT resume or paste text on the left, paste or select a target Job Description on the right, and run live ATS evaluation with skill gap detection.
            </p>
          </div>

          {/* Workbench Container */}
          <div className="bg-slate-50 border border-slate-200 rounded-3xl p-4 sm:p-7 shadow-xs space-y-6">
            
            {/* Error Banner */}
            {testerError && (
              <div className="px-4 py-3 bg-rose-50 border border-rose-200 rounded-2xl flex items-center justify-between gap-3 text-xs text-rose-800">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{testerError}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setTesterError(null)}
                  className="text-rose-700 hover:text-rose-900 font-bold"
                >
                  ✕
                </button>
              </div>
            )}

            {/* Side-by-Side Resume & Job Description Inputs */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              
              {/* LEFT: RESUME INPUT */}
              <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4 shadow-2xs flex flex-col">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <FileText className="w-4 h-4 text-blue-600" />
                    <span className="text-sm font-bold text-slate-900">1. Candidate Resume</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="file"
                      ref={fileInputRef}
                      onChange={handleFileUploadTester}
                      accept=".pdf,.txt"
                      className="hidden"
                    />
                    <button
                      type="button"
                      disabled={isUploadingFile || isTesting}
                      onClick={() => fileInputRef.current?.click()}
                      className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold text-xs rounded-xl border border-blue-200 flex items-center gap-1.5 transition disabled:opacity-50"
                    >
                      {isUploadingFile ? (
                        <>
                          <Zap className="w-3.5 h-3.5 animate-spin text-blue-600" />
                          <span>Reading PDF...</span>
                        </>
                      ) : (
                        <>
                          <FileUp className="w-3.5 h-3.5 text-blue-600" />
                          <span>Upload PDF / TXT</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Resume Presets */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-bold text-slate-500 mr-1">Presets:</span>
                  {SAMPLE_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handleSelectPreset(preset)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition ${
                        activePresetId === preset.id
                          ? 'bg-blue-50 text-blue-700 border border-blue-300 font-bold'
                          : 'bg-slate-50 text-slate-700 border border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      setActivePresetId('custom');
                      setActiveFileName('custom_resume.txt');
                      setTesterText('');
                      setIsTextDirty(true);
                    }}
                    className="px-2.5 py-1 rounded-lg text-[11px] font-medium bg-slate-50 text-slate-600 border border-slate-200 hover:bg-slate-100"
                  >
                    Clear
                  </button>
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-500 font-mono">
                  <span className="truncate max-w-[200px]">{activeFileName}</span>
                  <span>{testerText.trim().split(/\s+/).filter(Boolean).length} words</span>
                </div>

                <textarea
                  rows={8}
                  value={testerText}
                  placeholder="Paste candidate resume text here or upload a PDF above..."
                  onChange={(e) => {
                    setTesterText(e.target.value);
                    setIsTextDirty(true);
                  }}
                  className="w-full flex-1 bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-xs font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 leading-relaxed resize-y"
                />
              </div>

              {/* RIGHT: JOB DESCRIPTION INPUT */}
              <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4 shadow-2xs flex flex-col">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <Briefcase className="w-4 h-4 text-emerald-600" />
                    <span className="text-sm font-bold text-slate-900">2. Target Job Description (JD)</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveJdPresetId('custom');
                      setJobDescriptionText('');
                      setIsTextDirty(true);
                    }}
                    className="px-2.5 py-1 rounded-lg text-[11px] font-medium bg-slate-50 text-slate-600 border border-slate-200 hover:bg-slate-100"
                  >
                    Clear JD
                  </button>
                </div>

                {/* JD Presets */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-bold text-slate-500 mr-1">Role Presets:</span>
                  {JD_PRESETS.map((jd) => (
                    <button
                      key={jd.id}
                      type="button"
                      onClick={() => handleSelectJdPreset(jd)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition ${
                        activeJdPresetId === jd.id
                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-300 font-bold'
                          : 'bg-slate-50 text-slate-700 border border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {jd.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-500 font-mono">
                  <span>Paste any Job Description to compute compatibility</span>
                  <span>{jobDescriptionText.trim().split(/\s+/).filter(Boolean).length} words</span>
                </div>

                <textarea
                  rows={8}
                  value={jobDescriptionText}
                  placeholder="Paste the target Job Description here (title, required skills, experience, responsibilities)..."
                  onChange={(e) => {
                    setActiveJdPresetId('custom');
                    setJobDescriptionText(e.target.value);
                    setIsTextDirty(true);
                  }}
                  className="w-full flex-1 bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-xs font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 leading-relaxed resize-y"
                />
              </div>

            </div>

            {/* Primary Run Analysis Bar */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white border border-slate-200 rounded-2xl p-4">
              <div className="text-xs text-slate-600 flex items-center gap-2">
                {isTextDirty ? (
                  <>
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>Inputs modified — click <strong>Analyze Resume &amp; JD Match</strong> to update scores.</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Ready to evaluate resume health and Job Description compatibility.</span>
                  </>
                )}
              </div>

              <button
                type="button"
                disabled={isTesting || !testerText.trim()}
                onClick={() => handleTestResume(testerText, activeFileName, jobDescriptionText)}
                className="w-full sm:w-auto px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl shadow-xs flex items-center justify-center gap-2 transition disabled:opacity-50"
              >
                {isTesting ? (
                  <>
                    <Zap className="w-4 h-4 animate-spin text-amber-300" />
                    <span>Analyzing Resume &amp; JD...</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5 fill-white" />
                    <span>Analyze Resume &amp; JD Match</span>
                  </>
                )}
              </button>
            </div>

            {/* Real Parsed Result Card */}
            {parsedDemoResult && (
              <div className="p-5 sm:p-6 bg-white border border-slate-200 rounded-2xl space-y-5 text-xs shadow-xs animate-fade-in">
                
                {/* Header Metrics: Candidate Info + ATS Health + JD Match Score */}
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-200 pb-4">
                  <div className="space-y-1.5">
                    <div className="font-extrabold text-slate-900 text-base flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>Extracted Candidate: {parsedDemoResult.name}</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-slate-600 text-[11px]">
                      <span className="flex items-center gap-1">
                        <Mail className="w-3.5 h-3.5 text-blue-600" />
                        {parsedDemoResult.email}
                      </span>
                      {parsedDemoResult.phone && parsedDemoResult.phone !== 'Not detected' && (
                        <span className="flex items-center gap-1">
                          <Phone className="w-3.5 h-3.5 text-emerald-600" />
                          {parsedDemoResult.phone}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    {/* ATS Health Score */}
                    <div className="flex items-center gap-3 bg-slate-50 px-3.5 py-2 rounded-xl border border-slate-200">
                      <div>
                        <div className="text-[10px] uppercase font-mono tracking-wider text-slate-500">ATS Health</div>
                        <div className="font-bold text-xs text-slate-800">
                          {parsedDemoResult.score >= 85 ? 'Strong Format' : parsedDemoResult.score >= 65 ? 'Good Structure' : 'Needs Details'}
                        </div>
                      </div>
                      <span className={`px-3 py-1 font-mono font-extrabold text-base rounded-lg border ${
                        parsedDemoResult.score >= 80
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : parsedDemoResult.score >= 60
                          ? 'bg-blue-50 text-blue-800 border-blue-200'
                          : 'bg-amber-50 text-amber-800 border-amber-200'
                      }`}>
                        {parsedDemoResult.score}/100
                      </span>
                    </div>

                    {/* JD Match Score */}
                    {parsedDemoResult.jobMatch && (
                      <div className="flex items-center gap-3 bg-slate-50 px-3.5 py-2 rounded-xl border border-slate-200">
                        <div>
                          <div className="text-[10px] uppercase font-mono tracking-wider text-slate-500">JD Compatibility</div>
                          <div className="font-bold text-xs text-slate-800">
                            {parsedDemoResult.jobMatch.overallMatchScore >= 80
                              ? 'Eligible (≥80% Guard Pass)'
                              : parsedDemoResult.jobMatch.overallMatchScore >= 55
                              ? 'Partial Match'
                              : 'Low Alignment'}
                          </div>
                        </div>
                        <span className={`px-3 py-1 font-mono font-extrabold text-base rounded-lg border ${
                          parsedDemoResult.jobMatch.overallMatchScore >= 80
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : parsedDemoResult.jobMatch.overallMatchScore >= 55
                            ? 'bg-amber-50 text-amber-800 border-amber-200'
                            : 'bg-rose-50 text-rose-800 border-rose-200'
                        }`}>
                          {parsedDemoResult.jobMatch.overallMatchScore}%
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* JD Compatibility Breakdown */}
                {parsedDemoResult.jobMatch && (
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
                        <BarChart3 className="w-4 h-4 text-blue-600" />
                        <span>Job Description Match Breakdown</span>
                      </span>
                      <div className="flex items-center gap-3 text-[11px] font-mono text-slate-600">
                        <span>Keyword Overlap: <strong className="text-slate-900">{parsedDemoResult.jobMatch.keywordMatchScore}%</strong></span>
                        <span>Contextual Fit: <strong className="text-slate-900">{parsedDemoResult.jobMatch.semanticMatchScore}%</strong></span>
                      </div>
                    </div>

                    <p className="text-slate-700 leading-relaxed">{parsedDemoResult.jobMatch.aiFeedback}</p>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                      <div className="p-3 bg-white rounded-xl border border-emerald-200 space-y-1.5">
                        <span className="font-bold text-emerald-900 text-[11px] block">
                          Matched JD Requirements ({parsedDemoResult.jobMatch.matchedRequiredSkills.length})
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {parsedDemoResult.jobMatch.matchedRequiredSkills.length > 0 ? (
                            parsedDemoResult.jobMatch.matchedRequiredSkills.map((sk, idx) => (
                              <span key={idx} className="px-2 py-0.5 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-md font-mono text-[11px]">
                                {sk}
                              </span>
                            ))
                          ) : (
                            <span className="text-slate-500 text-[11px]">No direct required skill matches found</span>
                          )}
                        </div>
                      </div>

                      <div className="p-3 bg-white rounded-xl border border-rose-200 space-y-1.5">
                        <span className="font-bold text-rose-900 text-[11px] block">
                          Missing / Gap Skills ({parsedDemoResult.jobMatch.missingRequiredSkills.length})
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {parsedDemoResult.jobMatch.missingRequiredSkills.length > 0 ? (
                            parsedDemoResult.jobMatch.missingRequiredSkills.map((sk, idx) => (
                              <span key={idx} className="px-2 py-0.5 bg-rose-50 text-rose-800 border border-rose-200 rounded-md font-mono text-[11px]">
                                {sk}
                              </span>
                            ))
                          ) : (
                            <span className="text-emerald-700 text-[11px] font-medium">Zero required skill gaps detected</span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Extracted Technical Skills */}
                <div className="space-y-1.5">
                  <span className="text-slate-700 text-[11px] font-bold block">
                    Extracted Technical Skills ({parsedDemoResult.technicalSkills.length} Detected):
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {parsedDemoResult.technicalSkills.length > 0 ? (
                      parsedDemoResult.technicalSkills.map((skill, idx) => (
                        <span key={idx} className="px-2.5 py-1 bg-slate-100 text-slate-800 rounded-lg font-mono text-[11px] border border-slate-200 font-medium">
                          {skill}
                        </span>
                      ))
                    ) : (
                      <span className="text-slate-500 text-[11px]">No technical skills extracted from resume text</span>
                    )}
                  </div>
                </div>

                {/* Extracted Tools & DevOps */}
                {parsedDemoResult.toolsSkills.length > 0 && (
                  <div className="space-y-1.5">
                    <span className="text-slate-700 text-[11px] font-bold block">
                      Cloud, DevOps &amp; Tooling Keywords ({parsedDemoResult.toolsSkills.length}):
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {parsedDemoResult.toolsSkills.map((tool, idx) => (
                        <span key={idx} className="px-2.5 py-1 bg-blue-50 text-blue-800 rounded-lg font-mono text-[11px] border border-blue-200 font-medium">
                          {tool}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Diagnostics / Strengths / Warnings */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-slate-200">
                  <div className="p-3 bg-emerald-50/50 rounded-xl border border-emerald-200/80 space-y-1.5">
                    <span className="font-bold text-emerald-900 text-[11px] flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      ATS Strengths Detected
                    </span>
                    <ul className="space-y-1 text-slate-700 text-[11px]">
                      {parsedDemoResult.strengths.slice(0, 3).map((str, idx) => (
                        <li key={idx} className="flex items-start gap-1.5">
                          <span className="text-emerald-600 font-bold">•</span>
                          <span>{str}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="p-3 bg-amber-50/50 rounded-xl border border-amber-200/80 space-y-1.5">
                    <span className="font-bold text-amber-900 text-[11px] flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                      Formatting &amp; Keyword Diagnostics
                    </span>
                    <ul className="space-y-1 text-slate-700 text-[11px]">
                      {parsedDemoResult.formattingIssues.length > 0 ? (
                        parsedDemoResult.formattingIssues.slice(0, 3).map((iss, idx) => (
                          <li key={idx} className="flex items-start gap-1.5">
                            <span className="text-amber-600 font-bold">•</span>
                            <span>{iss}</span>
                          </li>
                        ))
                      ) : (
                        <li className="text-slate-600">Zero formatting defects found. Ready for enterprise ATS indexing.</li>
                      )}
                    </ul>
                  </div>
                </div>

                {/* Action to match against jobs */}
                <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-slate-600 border-t border-slate-200">
                  <span className="text-[11px]">
                    Test your profile against active job openings with the ≥80% Match Guard:
                  </span>
                  <button
                    type="button"
                    onClick={() => onOpenAuthModal('student')}
                    className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-xs transition shrink-0 flex items-center gap-1.5"
                  >
                    <span>Launch in Candidate Portal</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>

        </div>
      </section>

      {/* 5. CORE ENGINEERING & DEVELOPMENT TEAM SECTION (SANAULLAH & KHAWAJA TOUSEEQ) */}
      <section id="developer" className="py-16 bg-slate-50 border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          
          <div className="text-center space-y-2">
            <span className="px-3 py-1 rounded-full text-xs font-semibold bg-slate-200 text-slate-800 border border-slate-300">
              Engineering Leadership
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              Architected by Sanaullah &amp; Khawaja Touseeq
            </h2>
            <p className="text-xs text-slate-600 max-w-2xl mx-auto">
              Core system developers behind the AuraATS resume analysis pipeline, MongoDB Atlas vector search architecture, and enterprise RBAC platform.
            </p>
          </div>

          {/* TEAM MEMBERS CARDS GRID */}
          {(() => {
            const m1 = developerProfile.teamMembers?.[0] || {
              name: 'Sanaullah',
              title: 'Lead AI / ML Systems Engineer',
              roleBadge: 'LEAD AI / ML ENGINEER',
              bio: 'Specialized in deep learning architectures, language model fine-tuning pipelines (QLoRA), PyTorch, dense vector embeddings, and RAG systems. Developer of the AuraATS resume parser and semantic matching algorithms.',
              avatar: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=400&auto=format&fit=crop&q=80',
              githubUrl: 'https://github.com/sanaullah-ai',
              huggingfaceUrl: 'https://huggingface.co/sanaullah7964',
              email: 'sanaullah786shah92@gmail.com',
              skills: ['Python', 'PyTorch', 'Deep Learning', 'LLMs', 'Dense Vector Search', 'RAG Systems', 'Hugging Face', 'NLP Pipelines'],
            };

            const m2 = developerProfile.teamMembers?.[1] || {
              name: 'Khawaja Touseeq',
              title: 'Lead Full-Stack Web Developer & UI/UX Architect',
              roleBadge: 'LEAD WEB DEVELOPER',
              bio: 'Specialized in modern full-stack web engineering, scalable React & TypeScript architectures, responsive Tailwind CSS design systems, high-throughput Node.js/Express APIs, MongoDB Atlas databases, and cloud infrastructure optimization.',
              avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&auto=format&fit=crop&q=80',
              githubUrl: 'https://github.com/khawaja-touseeq',
              huggingfaceUrl: 'https://huggingface.co/khawajatouseeq',
              email: 'khawajatouseeq@gmail.com',
              skills: ['React 18', 'TypeScript', 'Node.js', 'Express', 'Tailwind CSS', 'MongoDB Atlas', 'Next.js', 'REST & GraphQL APIs', 'Full-Stack Architecture'],
            };

            return (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                
                {/* Member 1: Sanaullah (AI/ML Engineer) */}
                <div className="p-7 bg-white rounded-3xl border border-slate-200 shadow-xs flex flex-col justify-between space-y-6">
                  <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5">
                    <img
                      src={m1.avatar || 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=400&auto=format&fit=crop&q=80'}
                      alt={m1.name}
                      className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl object-cover ring-2 ring-emerald-500/20 shadow-xs shrink-0"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src =
                          'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=400&auto=format&fit=crop&q=80';
                      }}
                    />

                    <div className="space-y-2 text-center sm:text-left flex-1">
                      <div>
                        <h3 className="text-lg font-bold text-slate-900 flex items-center justify-center sm:justify-start gap-2">
                          <span>{m1.name}</span>
                          <span className="px-2 py-0.5 bg-emerald-50 text-emerald-800 text-[10px] font-mono font-bold rounded-md border border-emerald-200">
                            {m1.roleBadge || 'LEAD AI / ML ENGINEER'}
                          </span>
                        </h3>
                        <p className="text-xs text-blue-700 font-semibold mt-0.5">
                          {m1.title}
                        </p>
                      </div>

                      <p className="text-xs text-slate-600 leading-relaxed">
                        {m1.bio}
                      </p>

                      <div className="pt-1 flex flex-wrap items-center justify-center sm:justify-start gap-1.5">
                        {(m1.skills || []).map((skill, idx) => (
                          <span key={idx} className="px-2 py-0.5 bg-slate-100 text-slate-700 text-[10px] font-mono rounded border border-slate-200">
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Social Links Sanaullah */}
                  <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-center sm:justify-between gap-2.5 text-xs font-mono">
                    <div className="flex items-center gap-2">
                      <a
                        href={m1.githubUrl ? (m1.githubUrl.startsWith('http') ? m1.githubUrl : `https://${m1.githubUrl}`) : 'https://github.com/sanaullah-ai'}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl border border-slate-200 flex items-center gap-1.5 transition text-[11px]"
                      >
                        <Github className="w-3.5 h-3.5 text-slate-700" />
                        <span>GitHub</span>
                        <ExternalLink className="w-3 h-3 text-slate-400" />
                      </a>

                      <a
                        href={m1.huggingfaceUrl ? (m1.huggingfaceUrl.startsWith('http') ? m1.huggingfaceUrl : `https://${m1.huggingfaceUrl}`) : 'https://huggingface.co/sanaullah7964'}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-800 rounded-xl border border-amber-200 flex items-center gap-1.5 transition text-[11px]"
                      >
                        <Brain className="w-3.5 h-3.5 text-amber-600" />
                        <span>HuggingFace</span>
                        <ExternalLink className="w-3 h-3 text-amber-600" />
                      </a>
                    </div>

                    <div className="text-[11px] text-slate-500 flex items-center gap-1">
                      <Mail className="w-3.5 h-3.5 text-slate-400" />
                      <span>{m1.email || 'sanaullah786shah92@gmail.com'}</span>
                    </div>
                  </div>
                </div>

                {/* Member 2: Khawaja Touseeq (Web Developer) */}
                <div className="p-7 bg-white rounded-3xl border border-slate-200 shadow-xs flex flex-col justify-between space-y-6">
                  <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5">
                    <img
                      src={m2.avatar || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&auto=format&fit=crop&q=80'}
                      alt={m2.name}
                      className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl object-cover ring-2 ring-indigo-500/20 shadow-xs shrink-0"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src =
                          'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&auto=format&fit=crop&q=80';
                      }}
                    />

                    <div className="space-y-2 text-center sm:text-left flex-1">
                      <div>
                        <h3 className="text-lg font-bold text-slate-900 flex items-center justify-center sm:justify-start gap-2">
                          <span>{m2.name}</span>
                          <span className="px-2 py-0.5 bg-indigo-50 text-indigo-800 text-[10px] font-mono font-bold rounded-md border border-indigo-200">
                            {m2.roleBadge || 'LEAD WEB DEVELOPER'}
                          </span>
                        </h3>
                        <p className="text-xs text-blue-700 font-semibold mt-0.5">
                          {m2.title}
                        </p>
                      </div>

                      <p className="text-xs text-slate-600 leading-relaxed">
                        {m2.bio}
                      </p>

                      <div className="pt-1 flex flex-wrap items-center justify-center sm:justify-start gap-1.5">
                        {(m2.skills || []).map((skill, idx) => (
                          <span key={idx} className="px-2 py-0.5 bg-slate-100 text-slate-700 text-[10px] font-mono rounded border border-slate-200">
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Social Links Khawaja Touseeq */}
                  <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-center sm:justify-between gap-2.5 text-xs font-mono">
                    <div className="flex items-center gap-2">
                      <a
                        href={m2.githubUrl ? (m2.githubUrl.startsWith('http') ? m2.githubUrl : `https://${m2.githubUrl}`) : 'https://github.com/khawaja-touseeq'}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl border border-slate-200 flex items-center gap-1.5 transition text-[11px]"
                      >
                        <Github className="w-3.5 h-3.5 text-slate-700" />
                        <span>GitHub</span>
                        <ExternalLink className="w-3 h-3 text-slate-400" />
                      </a>

                      <a
                        href={m2.huggingfaceUrl ? (m2.huggingfaceUrl.startsWith('http') ? m2.huggingfaceUrl : `https://${m2.huggingfaceUrl}`) : 'https://huggingface.co/khawajatoseeq'}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-800 rounded-xl border border-amber-200 flex items-center gap-1.5 transition text-[11px]"
                      >
                        <Brain className="w-3.5 h-3.5 text-amber-600" />
                        <span>HuggingFace</span>
                        <ExternalLink className="w-3 h-3 text-amber-600" />
                      </a>
                    </div>

                    <div className="text-[11px] text-slate-500 flex items-center gap-1">
                      <Mail className="w-3.5 h-3.5 text-slate-400" />
                      <span>{m2.email || 'khawajatoseeq@gmail.com'}</span>
                    </div>
                  </div>
                </div>

              </div>
            );
          })()}

          {/* Collaborative Engineering Callout Banner */}
          <div className="p-4 bg-white border border-slate-200 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-3 text-xs shadow-xs">
            <div className="flex items-center gap-2.5 text-slate-700">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
              <span><strong>Joint Development:</strong> Sanaullah (Lead AI / ML Systems Engineer) &amp; Khawaja Touseeq (Lead Full-Stack Web Developer)</span>
            </div>
            <span className="text-[11px] text-blue-700 font-mono font-bold">AuraATS Core Engineering Team</span>
          </div>

        </div>
      </section>

      {/* 6. MAIN HOMEPAGE FOOTER */}
      <footer className="mt-auto bg-white border-t border-slate-200 text-slate-500 text-xs py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            
            {/* Column 1: Platform Brand */}
            <div className="space-y-3 md:col-span-1">
              <div className="flex items-center space-x-2">
                <div className="w-7 h-7 rounded-lg bg-slate-900 flex items-center justify-center text-white">
                  <Layers className="w-4 h-4 text-blue-400" />
                </div>
                <span className="font-bold text-slate-900 text-base">AuraATS</span>
              </div>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                Enterprise Talent Acquisition &amp; Career Acceleration Platform powered by deterministic ATS parsing, vector search, and strict RBAC isolation.
              </p>
            </div>

            {/* Column 2: Developer Profile & Links (Sanaullah & Khawaja Touseeq) */}
            <div className="space-y-3 md:col-span-2 p-4 bg-slate-50 rounded-2xl border border-slate-200">
              <div className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
                <Code2 className="w-4 h-4 text-blue-600" />
                <span>System Developers: SANAULLAH &amp; KHAWAJA TOUSEEQ</span>
              </div>
              
              <p className="text-[11px] text-slate-600 leading-relaxed">
                Co-developed by <strong>Sanaullah</strong> (Lead AI / ML Systems Engineer) &amp; <strong>Khawaja Touseeq</strong> (Lead Full-Stack Web Developer).
              </p>

              <div className="space-y-1.5 pt-1 text-[11px] font-mono">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-slate-700 font-bold">Sanaullah:</span>
                  <a
                    href="https://github.com/sanaullah-ai"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-700 hover:text-blue-900 flex items-center gap-1 hover:underline font-semibold"
                  >
                    <Github className="w-3.5 h-3.5" />
                    <span>GitHub</span>
                  </a>
                  <span className="text-slate-400">•</span>
                  <a
                    href="https://huggingface.co/sanaullah7964"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-amber-700 hover:text-amber-900 flex items-center gap-1 hover:underline font-semibold"
                  >
                    <Brain className="w-3.5 h-3.5" />
                    <span>HuggingFace</span>
                  </a>
                  <span className="text-slate-400">•</span>
                  <span className="text-slate-600">sanaullah786shah92@gmail.com</span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-slate-700 font-bold">Khawaja Touseeq:</span>
                  <a
                    href="https://github.com/khawaja-touseeq"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-700 hover:text-blue-900 flex items-center gap-1 hover:underline font-semibold"
                  >
                    <Github className="w-3.5 h-3.5" />
                    <span>GitHub</span>
                  </a>
                  <span className="text-slate-400">•</span>
                  <a
                    href="https://huggingface.co/khawajatouseeq"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-amber-700 hover:text-amber-900 flex items-center gap-1 hover:underline font-semibold"
                  >
                    <Brain className="w-3.5 h-3.5" />
                    <span>HuggingFace</span>
                  </a>
                  <span className="text-slate-400">•</span>
                  <span className="text-slate-600">khawajatouseeq@gmail.com</span>
                </div>
              </div>
            </div>

            {/* Column 3: Quick Navigation & Admin Access */}
            <div className="space-y-2 md:col-span-1 text-left sm:text-right">
              <div className="font-bold text-slate-900 text-xs">Administrative Control</div>
              <button
                onClick={onOpenAdminLogin}
                className="px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-emerald-400 border border-slate-700 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition shadow-xs"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span>Admin Console</span>
              </button>
              <div className="text-[10px] text-slate-500 pt-1">User: sanaullah786shah92</div>
            </div>

          </div>

          <div className="pt-6 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-slate-500">
            <div>
              © 2026 AuraATS Enterprise SaaS. Designed &amp; Engineered by <strong>Sanaullah &amp; Khawaja Touseeq</strong>.
            </div>

            <div className="flex items-center space-x-4">
              <span className="flex items-center gap-1"><ShieldCheck className="w-3.5 h-3.5 text-blue-600" /> Strict RBAC Isolation</span>
              <span>•</span>
              <span className="flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> 80% Match Guard</span>
            </div>
          </div>

        </div>
      </footer>

    </div>
  );
};
