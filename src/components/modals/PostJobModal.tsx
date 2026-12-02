import React, { useState, useEffect } from 'react';
import { Job } from '../../types';
import { generateClientEmbedding } from '../../utils/clientEmbedding';
import {
  ArrowLeft,
  Wand2,
  Plus, 
  Sparkles, 
  Building2, 
  MapPin, 
  DollarSign, 
  Target, 
  Layers, 
  Bot, 
  BookOpen, 
  GraduationCap, 
  Clock, 
  CheckCircle2, 
  FileText,
  AlertCircle,
  Cpu
} from 'lucide-react';

interface PostJobModalProps {
  recruiterId: string;
  recruiterEmail?: string;
  companyName: string;
  companyLogo: string;
  onClose: () => void;
  onJobCreated: (newJob: Job) => void;
  jobToEdit?: Job | null;
  onJobUpdated?: (updatedJob: Job) => void;
}

export const PostJobModal: React.FC<PostJobModalProps> = ({
  recruiterId,
  recruiterEmail,
  companyName,
  companyLogo,
  onClose,
  onJobCreated,
  jobToEdit,
  onJobUpdated,
}) => {
  // Layer 1: Model & Vector Search Parameters
  const [title, setTitle] = useState(jobToEdit?.title || '');
  const [designation, setDesignation] = useState(jobToEdit?.designation || (jobToEdit?.title ? `${jobToEdit.title} (L5)` : ''));
  const [department, setDepartment] = useState(jobToEdit?.department || 'Core Engineering');
  const [location, setLocation] = useState(jobToEdit?.location || 'San Francisco, CA');
  const [locationType, setLocationType] = useState<'Remote' | 'Hybrid' | 'Onsite'>(jobToEdit?.locationType || 'Hybrid');
  const [employmentType, setEmploymentType] = useState<'Full-Time' | 'Part-Time' | 'Contract' | 'Internship'>(jobToEdit?.employmentType || 'Full-Time');
  const [experienceLevel, setExperienceLevel] = useState<'Entry-level' | 'Mid-level' | 'Senior' | 'Lead'>(jobToEdit?.experienceLevel || 'Mid-level');
  const [minEducation, setMinEducation] = useState<"Bachelor's" | "Master's" | "PhD" | 'High School / Diploma' | 'Any Degree / Self-Taught'>(
    jobToEdit?.minEducation || "Bachelor's"
  );
  const [salaryRange, setSalaryRange] = useState(jobToEdit?.salaryRange || '$135,000 - $165,000 / year');
  const [minExperienceYears, setMinExperienceYears] = useState(jobToEdit?.minExperienceYears || 3);
  
  // Model-Scanned Short Focus Summary (Dense Vector Embedding)
  const [shortSummary, setShortSummary] = useState(
    jobToEdit?.shortSummary || jobToEdit?.description || ''
  );

  // Skills Configuration
  const [requiredSkills, setRequiredSkills] = useState<string[]>(
    jobToEdit?.requiredSkills || ['React', 'TypeScript', 'Node.js', 'PostgreSQL']
  );
  const [niceToHaveSkills, setNiceToHaveSkills] = useState<string[]>(
    jobToEdit?.niceToHaveSkills || ['Docker', 'AWS', 'GraphQL']
  );
  const [mustHaveSkills, setMustHaveSkills] = useState<string[]>(
    jobToEdit?.mustHaveSkills || ['React', 'TypeScript']
  );
  const [skillWeights, setSkillWeights] = useState<Record<string, number>>(
    jobToEdit?.skillWeights || {
      React: 2.0,
      TypeScript: 1.5,
      'Node.js': 1.0,
    }
  );

  // Layer 2: Student-Facing Detailed Job Description (For Student Portal reading & inquiries)
  const [detailedDescription, setDetailedDescription] = useState(
    jobToEdit?.detailedDescription ||
      `### About the Role & Team\nJoin our engineering team building high-throughput SaaS cloud products.\n\n### Daily Responsibilities\n- Design and deploy modular TypeScript micro-frontends with React.\n- Build performant REST/GraphQL APIs and optimize database query plans.\n- Participate in architecture RFC reviews and mentor fellow developers.\n\n### Culture, Perks & Benefits\n- Flexible hybrid/remote schedule.\n- 100% employer-covered health and dental insurance.\n- $2,500 annual learning stipend & latest M3 MacBook Pro setup.`
  );

  // Settings
  const [expiryDays, setExpiryDays] = useState<number>(jobToEdit?.expiryDays || 10);
  const [isEnhancing, setIsEnhancing] = useState(false);
  const [isGeneratingEmbedding, setIsGeneratingEmbedding] = useState(false);
  const [activeFormTab, setActiveFormTab] = useState<'model_fields' | 'student_reading'>('model_fields');

  const [reqInput, setReqInput] = useState('');
  const [niceInput, setNiceInput] = useState('');

  // Auto-sync designation when title changes if designation is empty
  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (!designation || designation.includes(title)) {
      setDesignation(`${val} (L4/L5)`);
    }
  };

  const toggleMustHave = (sk: string) => {
    if (mustHaveSkills.includes(sk)) {
      setMustHaveSkills(mustHaveSkills.filter((s) => s !== sk));
    } else {
      setMustHaveSkills([...mustHaveSkills, sk]);
    }
  };

  const updateSkillWeight = (sk: string, weight: number) => {
    setSkillWeights({ ...skillWeights, [sk]: weight });
  };

  // Job Description Enhancer via backend API
  const handleEnhanceWithAI = async () => {
    if (!shortSummary.trim() && !title.trim() && !detailedDescription.trim()) return;
    setIsEnhancing(true);

    try {
      const res = await fetch('/api/enhance-jd', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          title: title || designation, 
          rawDescription: `${shortSummary}\n${detailedDescription}` 
        }),
      });

      const data = await res.json();
      if (data.enhanced) {
        if (data.enhanced.title) setTitle(data.enhanced.title);
        if (data.enhanced.designation) setDesignation(data.enhanced.designation);
        if (data.enhanced.department) setDepartment(data.enhanced.department);
        if (data.enhanced.shortSummary) setShortSummary(data.enhanced.shortSummary);
        if (data.enhanced.detailedDescription) setDetailedDescription(data.enhanced.detailedDescription);
        if (data.enhanced.requiredSkills) setRequiredSkills(data.enhanced.requiredSkills);
        if (data.enhanced.niceToHaveSkills) setNiceToHaveSkills(data.enhanced.niceToHaveSkills);
        if (data.enhanced.minExperienceYears) setMinExperienceYears(data.enhanced.minExperienceYears);
        if (data.enhanced.minEducation) setMinEducation(data.enhanced.minEducation as any);
      }
    } catch (e) {
      console.error('Enhancement error:', e);
    } finally {
      setIsEnhancing(false);
    }
  };

  const handleAddReqSkill = () => {
    if (reqInput.trim() && !requiredSkills.includes(reqInput.trim())) {
      setRequiredSkills([...requiredSkills, reqInput.trim()]);
      setReqInput('');
    }
  };

  const handleAddNiceSkill = () => {
    if (niceInput.trim() && !niceToHaveSkills.includes(niceInput.trim())) {
      setNiceToHaveSkills([...niceToHaveSkills, niceInput.trim()]);
      setNiceInput('');
    }
  };

  const insertTemplate = (templateType: 'fullstack' | 'aiml' | 'devops') => {
    if (templateType === 'fullstack') {
      setTitle('Senior Full Stack Engineer');
      setDesignation('Senior Full Stack Cloud Engineer (L5)');
      setDepartment('Core Engineering');
      setShortSummary('Architect modular React 18 dashboards, high-throughput Node.js REST services, and scalable PostgreSQL schemas with automated CI/CD.');
      setRequiredSkills(['React', 'TypeScript', 'Node.js', 'Express', 'PostgreSQL', 'Tailwind CSS']);
      setNiceToHaveSkills(['GraphQL', 'Docker', 'AWS', 'Jest']);
      setMinExperienceYears(3);
      setDetailedDescription(`### About the Core Engineering Team\nWe build the primary software surfaces and micro-frontends serving enterprise customers worldwide.\n\n### Daily Responsibilities\n- Build reusable, test-driven React components with TypeScript.\n- Engineer resilient Node.js backends with connection pooling and caching.\n- Optimize PostgreSQL query execution plans and database migrations.\n- Guide junior teammates through constructive architecture reviews.\n\n### Benefits & Culture\n- Top tier compensation and equity package.\n- Hybrid schedule (2 days collaborative in-office, 3 days WFH).\n- Full health, vision, and mental wellness coverage.\n- $2,500 annual personal learning stipend.`);
    } else if (templateType === 'aiml') {
      setTitle('AI / Machine Learning Engineer');
      setDesignation('Senior Applied AI & Vector Systems Specialist (L5)');
      setDepartment('Applied AI');
      setShortSummary('Deploy Python FastAPI microservices, integrate Generative AI endpoints, and maintain intelligent search retrieval pipelines.');
      setRequiredSkills(['Python', 'FastAPI', 'TypeScript', 'React', 'Generative AI', 'Vector DB']);
      setNiceToHaveSkills(['PyTorch', 'LangChain', 'Docker', 'Tailwind CSS']);
      setMinExperienceYears(4);
      setDetailedDescription(`### Mission & Scope\nLead the development of production Generative AI applications and semantic retrieval engines.\n\n### Daily Responsibilities\n- Implement low-latency Python FastAPI services and streaming LLM responses.\n- Architect MongoDB Atlas Vector Search indexes ($vectorSearch) with metadata pre-filtering.\n- Design intuitive React dashboards for prompt orchestration and model metrics.\n- Evaluate model outputs for accuracy, hallucination prevention, and token efficiency.\n\n### Perks\n- 100% Remote flexibility.\n- Dedicated GPU cluster compute hours for experimental projects.\n- Comprehensive medical, dental, and retirement matching.`);
    } else {
      setTitle('DevOps & Cloud Infrastructure Lead');
      setDesignation('Staff DevOps & Cloud Platform Architect');
      setDepartment('Platform Infrastructure');
      setShortSummary('Lead multi-cloud AWS/GCP operations, maintain automated Kubernetes clusters, and orchestrate Terraform infrastructure-as-code pipelines.');
      setRequiredSkills(['AWS', 'Kubernetes', 'Docker', 'Terraform', 'CI/CD', 'Linux', 'Python']);
      setNiceToHaveSkills(['Prometheus', 'Grafana', 'Go', 'Bash']);
      setMinExperienceYears(5);
      setDetailedDescription(`### Platform Overview\nEnsure 99.99% availability and SOC2 security compliance for global enterprise cloud services.\n\n### Key Responsibilities\n- Maintain scalable Kubernetes clusters across AWS EKS and GCP GKE.\n- Write immutable Terraform declarations and ArgoCD deployment manifests.\n- Implement end-to-end monitoring using Prometheus, Grafana, and Datadog.\n- Drive blameless incident reviews and configure automated failover.\n\n### Compensation\n- Highly competitive executive salary + stock options.\n- Full commuter & health screening allowances.`);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || isGeneratingEmbedding) return;

    setIsGeneratingEmbedding(true);

    let computedExpiresAt: string | undefined = undefined;
    if (expiryDays > 0) {
      computedExpiresAt = new Date(Date.now() + expiryDays * 24 * 60 * 60 * 1000).toISOString();
    }

    const finalDescription = shortSummary.trim() || 'Software engineering opportunity with competitive compensation.';

    // Noise-Free Vector Split: Exclusively vectorize Field 1 (Clean Tech Spec) on the client side
    const field1CleanText = `${title}. Stack: ${requiredSkills.join(', ')}. Must-Have: ${mustHaveSkills.join(', ')}. Department: ${department}. Level: ${experienceLevel}. Summary: ${finalDescription}`;
    let vectorEmbedding: number[] = [];
    let vectorModel = 'deterministic-harmonic-hash-384';
    try {
      const embResult = await generateClientEmbedding(field1CleanText);
      vectorEmbedding = embResult.vector;
      vectorModel = embResult.model;
    } catch (embErr) {
      console.warn('Vector embedding generated via fallback', embErr);
    }

    if (jobToEdit && onJobUpdated) {
      const updated: Job = {
        ...jobToEdit,
        title,
        designation: designation || `${title} (L4/L5)`,
        department,
        location,
        locationType,
        employmentType,
        experienceLevel,
        minEducation,
        salaryRange,
        shortSummary: finalDescription,
        description: finalDescription,
        detailedDescription: detailedDescription.trim(),
        requiredSkills,
        niceToHaveSkills,
        mustHaveSkills,
        skillWeights,
        minExperienceYears,
        expiryDays,
        expiresAt: computedExpiresAt,
        vectorEmbedding: vectorEmbedding.length > 0 ? vectorEmbedding : jobToEdit.vectorEmbedding,
        ...(vectorEmbedding.length > 0 ? { vectorModel } : {}),
      } as Job;
      onJobUpdated(updated);
    } else {
      const newJob: Job = {
        id: 'job_' + Date.now(),
        recruiterId,
        recruiterEmail,
        companyName,
        companyLogo,
        title,
        designation: designation || `${title} (L4/L5)`,
        department,
        location,
        locationType,
        employmentType,
        experienceLevel,
        minEducation,
        salaryRange,
        shortSummary: finalDescription,
        description: finalDescription,
        detailedDescription: detailedDescription.trim(),
        requiredSkills,
        niceToHaveSkills,
        mustHaveSkills,
        skillWeights,
        minExperienceYears,
        postedDate: new Date().toISOString().split('T')[0],
        expiryDays,
        expiresAt: computedExpiresAt,
        status: 'Active',
        vectorEmbedding,
        ...(vectorEmbedding.length > 0 ? { vectorModel } : {}),
      } as Job;
      onJobCreated(newJob);
    }
    setIsGeneratingEmbedding(false);
    onClose();
  };

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [onClose]);

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-8 text-slate-800">
      {/* Full-Page Top Navigation Bar */}
      <div className="bg-white rounded-2xl px-4 sm:px-6 py-3.5 border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <button
          id="close-post-job-modal-btn"
          type="button"
          onClick={onClose}
          className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold flex items-center gap-2 transition whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Recruiter Workspace</span>
        </button>

        <div className="text-xs text-slate-500 font-medium flex items-center gap-2">
          <span>Recruiter Portal</span>
          <span className="text-slate-300">/</span>
          <span className="font-semibold text-slate-900">
            {jobToEdit ? `Edit Posting: ${jobToEdit.title}` : 'Post New Job Specification'}
          </span>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-xs space-y-6 text-slate-800">
        
        {/* Header */}
        <div className="border-b border-slate-100 pb-5 space-y-1.5">
          <div className="flex items-center gap-2 flex-wrap text-xs text-slate-500 font-medium">
            <span className="inline-flex items-center gap-1 text-indigo-700 font-semibold">
              <Layers className="w-3.5 h-3.5" />
              Dual-Representation Job Schema
            </span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
              <Bot className="w-3.5 h-3.5" />
              Hybrid Skill Gap Indexed
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 font-sans flex items-center gap-2">
            <Plus className="w-5 h-5 text-indigo-600" />
            <span>{jobToEdit ? 'Edit Job Posting & Specification' : 'Post Structured Job Description'}</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Structured entry for candidate skill-gap matching + a clear detailed job description for students.
          </p>
        </div>

        {/* Quick Fill Templates & AI Enhancer */}
        <div className="bg-slate-50 border border-slate-200 p-3 rounded-2xl flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[11px] font-bold text-slate-600 flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              Quick Templates:
            </span>
            <button
              type="button"
              onClick={() => insertTemplate('fullstack')}
              className="px-2.5 py-1 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg text-[11px] font-medium transition"
            >
              Full Stack
            </button>
            <button
              type="button"
              onClick={() => insertTemplate('aiml')}
              className="px-2.5 py-1 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg text-[11px] font-medium transition"
            >
              AI / ML
            </button>
            <button
              type="button"
              onClick={() => insertTemplate('devops')}
              className="px-2.5 py-1 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg text-[11px] font-medium transition"
            >
              DevOps
            </button>
          </div>

          <button
            type="button"
            disabled={isEnhancing}
            onClick={handleEnhanceWithAI}
            className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-xl text-xs font-bold flex items-center gap-1.5 transition"
          >
            <Wand2 className={`w-3.5 h-3.5 ${isEnhancing ? 'animate-spin' : ''}`} />
            <span>{isEnhancing ? 'Structuring...' : 'Auto-Structure Job Details'}</span>
          </button>
        </div>

        {/* Section Navigation Tabs */}
        <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
          <button
            type="button"
            onClick={() => setActiveFormTab('model_fields')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
              activeFormTab === 'model_fields'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Target className="w-3.5 h-3.5" />
            <span>1. Role &amp; Skill Gap Fields</span>
            <span className="px-1.5 py-0.2 rounded text-[10px] bg-indigo-800 text-indigo-200">Core Match</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveFormTab('student_reading')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
              activeFormTab === 'student_reading'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>2. Detailed Job Description</span>
            <span className="px-1.5 py-0.2 rounded text-[10px] bg-emerald-800 text-emerald-200">For Students</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          
          {/* TAB 1: MODEL PARSED FIELDS */}
          {activeFormTab === 'model_fields' && (
            <div className="space-y-4">
              
              {/* Informational banner about vector noise separation */}
              <div className="bg-indigo-50/70 border border-indigo-200 rounded-2xl p-3 flex items-start gap-2.5 text-indigo-900">
                <Bot className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                <div className="text-[11px] leading-relaxed">
                  <strong>Matching &amp; Skill Gap Scope:</strong> The fields below drive candidate scoring and skill-gap detection. Detailed company perks and boilerplate stay separated in Section 2 to keep matching accurate.
                </div>
              </div>

              {/* Title & Designation */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Job Title <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Senior Full Stack Engineer"
                    value={title}
                    onChange={(e) => handleTitleChange(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-800 focus:outline-none focus:border-indigo-500 font-medium"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1 flex items-center justify-between">
                    <span>Designation & Seniority Code</span>
                    <span className="text-[10px] text-slate-400 font-normal">Internal Level</span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Senior Software Engineer II (L5)"
                    value={designation}
                    onChange={(e) => setDesignation(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-800 focus:outline-none focus:border-indigo-500 font-medium"
                  />
                </div>
              </div>

              {/* Department, Seniority Level, Min Education */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Department</label>
                  <input
                    type="text"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-800 focus:outline-none focus:border-indigo-500 font-medium"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Target Seniority Level</label>
                  <select
                    value={experienceLevel}
                    onChange={(e) => setExperienceLevel(e.target.value as any)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-800 focus:outline-none focus:border-indigo-500 font-medium"
                  >
                    <option value="Entry-level">Entry-level (0-2 yrs)</option>
                    <option value="Mid-level">Mid-level (2-4 yrs)</option>
                    <option value="Senior">Senior (4-7 yrs)</option>
                    <option value="Lead">Lead / Staff (7+ yrs)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Min. Education</label>
                  <select
                    value={minEducation}
                    onChange={(e) => setMinEducation(e.target.value as any)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-800 focus:outline-none focus:border-indigo-500 font-medium"
                  >
                    <option value="Bachelor's">Bachelor's Degree</option>
                    <option value="Master's">Master's Degree</option>
                    <option value="PhD">PhD / Doctorate</option>
                    <option value="High School / Diploma">High School / Diploma</option>
                    <option value="Any Degree / Self-Taught">Any Degree / Self-Taught</option>
                  </select>
                </div>
              </div>

              {/* Location, Workplace Type, Salary, Min Exp */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Location</label>
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-800 focus:outline-none focus:border-indigo-500 font-medium"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Workplace Type</label>
                  <select
                    value={locationType}
                    onChange={(e) => setLocationType(e.target.value as any)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-800 focus:outline-none focus:border-indigo-500 font-medium"
                  >
                    <option value="Hybrid">Hybrid</option>
                    <option value="Remote">Remote</option>
                    <option value="Onsite">Onsite</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Salary Range</label>
                  <input
                    type="text"
                    value={salaryRange}
                    onChange={(e) => setSalaryRange(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-800 focus:outline-none focus:border-indigo-500 font-medium"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Min. Experience</label>
                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      min={0}
                      max={20}
                      value={minExperienceYears}
                      onChange={(e) => setMinExperienceYears(parseInt(e.target.value) || 0)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-800 focus:outline-none focus:border-indigo-500 font-medium"
                    />
                    <span className="text-slate-500 text-xs font-medium">yrs</span>
                  </div>
                </div>
              </div>

              {/* Short Technical Summary (Vectorized) */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-slate-700 font-semibold flex items-center gap-1.5">
                    <span>Short Technical Summary (Used for Automated Matching)</span>
                    <span className="px-1.5 py-0.2 rounded bg-indigo-100 text-indigo-700 text-[10px] font-bold">Core Signal</span>
                  </label>
                  <span className="text-[10px] text-slate-400">2-3 concise technical sentences</span>
                </div>
                <textarea
                  required
                  rows={2}
                  placeholder="e.g. Architect high-throughput SaaS dashboards using React 18, TypeScript, Node.js REST services, and scalable PostgreSQL database schemas with automated CI/CD."
                  value={shortSummary}
                  onChange={(e) => setShortSummary(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-800 focus:outline-none focus:border-indigo-500 font-sans"
                />
              </div>

              {/* Required Skills Chips with Weights & Must-Have */}
              <div>
                <label className="block text-slate-700 font-semibold mb-1 flex items-center justify-between">
                  <span>Required Skills (Core Drivers of Candidate Skill Gap Analysis)</span>
                  <span className="text-[10px] text-indigo-600 font-medium">Click "Must-Have" or adjust ATS multiplier</span>
                </label>
                <div className="flex gap-2 mb-2">
                  <input
                    type="text"
                    placeholder="Add required skill (e.g. React, Python, PostgreSQL)..."
                    value={reqInput}
                    onChange={(e) => setReqInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddReqSkill())}
                    className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-indigo-500 font-medium"
                  />
                  <button
                    type="button"
                    onClick={handleAddReqSkill}
                    className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl"
                  >
                    Add
                  </button>
                </div>
                
                <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                  {requiredSkills.map((sk, i) => {
                    const isMustHave = mustHaveSkills.includes(sk);
                    const weight = skillWeights[sk] || 1.0;
                    return (
                      <div key={i} className="flex items-center justify-between bg-slate-50 border border-slate-200 p-2 rounded-xl text-xs">
                        <div className="flex items-center space-x-2">
                          <span className="font-bold text-slate-800">{sk}</span>
                          <button
                            type="button"
                            onClick={() => toggleMustHave(sk)}
                            className={`px-2 py-0.5 rounded text-[10px] font-extrabold transition ${
                              isMustHave
                                ? 'bg-rose-100 text-rose-800 border border-rose-300'
                                : 'bg-slate-200 text-slate-600 hover:bg-slate-300'
                            }`}
                          >
                            {isMustHave ? '🔥 Must-Have' : '+ Optional'}
                          </button>
                        </div>

                        <div className="flex items-center space-x-2">
                          <span className="text-[10px] text-slate-500 font-medium">ATS Weight:</span>
                          <select
                            value={weight}
                            onChange={(e) => updateSkillWeight(sk, parseFloat(e.target.value))}
                            className="bg-white border border-slate-200 rounded px-2 py-0.5 text-xs font-mono font-bold text-indigo-700"
                          >
                            <option value={1.0}>1.0x (Standard)</option>
                            <option value={1.5}>1.5x (High Priority)</option>
                            <option value={2.0}>2.0x (Critical Core)</option>
                          </select>

                          <button
                            type="button"
                            onClick={() => setRequiredSkills(requiredSkills.filter((s) => s !== sk))}
                            className="text-slate-400 hover:text-rose-600 font-bold ml-1 text-sm"
                          >
                            ×
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Nice-to-Have Skills */}
              <div>
                <label className="block text-slate-700 font-semibold mb-1">
                  Nice-to-Have / Preferred Skills (Bonus Points in ATS Scoring)
                </label>
                <div className="flex gap-2 mb-2">
                  <input
                    type="text"
                    placeholder="Add nice-to-have skill (e.g. Docker, AWS, GraphQL)..."
                    value={niceInput}
                    onChange={(e) => setNiceInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddNiceSkill())}
                    className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-indigo-500 font-medium"
                  />
                  <button
                    type="button"
                    onClick={handleAddNiceSkill}
                    className="px-3.5 py-1.5 bg-slate-800 hover:bg-slate-900 text-white font-bold rounded-xl"
                  >
                    Add
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {niceToHaveSkills.map((sk, i) => (
                    <span key={i} className="px-2.5 py-1 bg-slate-100 border border-slate-200 rounded-lg text-xs font-medium text-slate-700 flex items-center gap-1.5">
                      <span>{sk}</span>
                      <button
                        type="button"
                        onClick={() => setNiceToHaveSkills(niceToHaveSkills.filter((s) => s !== sk))}
                        className="text-slate-400 hover:text-rose-600 font-bold"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              </div>

            </div>
          )}

          {/* TAB 2: STUDENT-FACING DETAILED DESCRIPTION */}
          {activeFormTab === 'student_reading' && (
            <div className="space-y-4">
              
              <div className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-3 flex items-start gap-2.5 text-emerald-900">
                <BookOpen className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <div className="text-[11px] leading-relaxed">
                  <strong>Student Portal Comprehensive Reading Area:</strong> This detailed description is displayed exclusively to students when they explore the job, evaluate responsibilities, and prepare inquiries. It is kept separate from technical skill-matching signals!
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-slate-700 font-semibold flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Detailed Job Description & Candidate Guide</span>
                  </label>
                  <span className="text-[10px] text-slate-500">Supports Markdown / Bullet Points</span>
                </div>
                <textarea
                  rows={10}
                  placeholder="### About the Role&#10;Write comprehensive day-to-day responsibilities, what a typical week looks like, team rituals, company perks, and interview process for candidates to read..."
                  value={detailedDescription}
                  onChange={(e) => setDetailedDescription(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-xs text-slate-800 focus:outline-none focus:border-emerald-500 font-mono leading-relaxed"
                />
              </div>

              {/* Preview callout */}
              <div className="bg-slate-50 border border-slate-200 p-3 rounded-xl text-slate-600 text-xs">
                <div className="font-bold text-slate-800 mb-1 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  What students will see:
                </div>
                <p className="text-[11px] text-slate-500">
                  When candidates click "Read Job Details" or explore this role in their Job Feed, they will view this detailed guide side-by-side with their ATS match score and skill gap analysis, allowing them to send informed inquiries or apply.
                </p>
              </div>

            </div>
          )}

          {/* Auto Expiry Duration Control (Always Visible) */}
          <div className="bg-amber-50/70 p-3 rounded-2xl border border-amber-200/80 space-y-1">
            <label className="block text-amber-900 font-bold text-xs flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-amber-700" />
                <span>Automatic Job Expiration & Deletion Timer:</span>
              </span>
              <span className="text-[10px] text-amber-800 font-normal">Auto-archive after elapsed duration</span>
            </label>
            <select
              value={expiryDays}
              onChange={(e) => setExpiryDays(parseInt(e.target.value))}
              className="w-full bg-white border border-amber-300 rounded-xl p-2 text-xs font-bold text-amber-900 focus:outline-none"
            >
              <option value={1}>1 Day (24 Hours Flash Hiring)</option>
              <option value={3}>3 Days</option>
              <option value={7}>7 Days (1 Week)</option>
              <option value={10}>10 Days (Standard Corporate TTL)</option>
              <option value={14}>14 Days (2 Weeks)</option>
              <option value={30}>30 Days (1 Month)</option>
              <option value={0}>Never (Manual Deletion Only)</option>
            </select>
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-between pt-4 border-t border-slate-100">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveFormTab(activeFormTab === 'model_fields' ? 'student_reading' : 'model_fields')}
                className="text-xs text-indigo-600 font-bold hover:underline"
              >
                {activeFormTab === 'model_fields' ? 'Switch to Detailed Description →' : '← Back to Model Parameters'}
              </button>
            </div>

            <div className="flex items-center space-x-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 bg-slate-100 text-slate-700 hover:bg-slate-200 rounded-xl font-bold"
              >
                Cancel
              </button>
              <button
                id="submit-create-job-btn"
                type="submit"
                disabled={isGeneratingEmbedding}
                className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-xl font-bold shadow-sm flex items-center gap-2"
              >
                {isGeneratingEmbedding ? (
                  <>
                    <Cpu className="w-4 h-4 animate-spin text-indigo-200" />
                    <span>Publishing Job Posting...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{jobToEdit ? 'Save Job Changes' : 'Publish Structured Job Posting'}</span>
                  </>
                )}
              </button>
            </div>
          </div>

        </form>

      </div>
    </div>
  );
};
