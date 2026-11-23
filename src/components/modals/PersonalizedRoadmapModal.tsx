import React, { useState, useEffect } from 'react';
import { Job, User, SkillGapAnalysis, MindmapNode } from '../../types';
import {
  generatePersonalizedRoadmapClient,
  PersonalizedRoadmapResult,
  getBYOAKConfig,
} from '../../utils/byoakClient';
import {
  BookOpen,
  Sparkles,
  CheckCircle2,
  Clock,
  ExternalLink,
  Layers,
  Award,
  ChevronRight,
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
  X,
  RefreshCw,
  Key,
  Network,
  GitBranch,
  Target,
  Download,
  AlertCircle,
  Briefcase,
  GraduationCap,
  Code2,
  FolderGit2,
  Lightbulb,
  Check
} from 'lucide-react';

interface PersonalizedRoadmapModalProps {
  isOpen: boolean;
  onClose: () => void;
  job: Job | null;
  user: User;
  analysis?: SkillGapAnalysis | null;
  onOpenBYOAKSettings?: () => void;
}

export const PersonalizedRoadmapModal: React.FC<PersonalizedRoadmapModalProps> = ({
  isOpen,
  onClose,
  job,
  user,
  analysis,
  onOpenBYOAKSettings,
}) => {
  const [loading, setLoading] = useState(false);
  const [roadmap, setRoadmap] = useState<PersonalizedRoadmapResult | null>(null);
  const [activeViewTab, setActiveViewTab] = useState<'mindmap' | 'curriculum' | 'strategy'>('mindmap');
  const [selectedNode, setSelectedNode] = useState<MindmapNode | null>(null);
  const [copiedNotification, setCopiedNotification] = useState(false);

  useEffect(() => {
    if (isOpen && job) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      loadRoadmap();
    }
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, job?.id, user.id, analysis?.overallMatchScore]);

  if (!isOpen || !job) return null;

  const loadRoadmap = async () => {
    setLoading(true);
    setSelectedNode(null);
    try {
      const profile = user.studentProfile;
      const resume = profile?.resume;

      const combinedSkills = Array.from(
        new Set([
          ...(profile?.skills || []),
          ...(resume?.extractedSkills?.technical || []),
          ...(resume?.extractedSkills?.tools || []),
          ...(resume?.extractedSkills?.soft || []),
        ].filter(Boolean))
      );

      const missing =
        analysis?.missingRequiredSkills && analysis.missingRequiredSkills.length > 0
          ? Array.from(
              new Set([
                ...analysis.missingRequiredSkills,
                ...(analysis.missingImplicitSkills || []),
              ])
            )
          : job.requiredSkills.filter(
              (s) => !combinedSkills.some((sk) => sk.toLowerCase() === s.toLowerCase())
            );

      const combinedWorkHistory = (
        profile?.workHistory?.length
          ? profile.workHistory
          : resume?.workExperience || []
      ).map((w) => ({
        role: w.role,
        company: w.company,
        duration: w.duration || [w.startDate, w.endDate || (w.current ? 'Present' : '')].filter(Boolean).join(' - '),
        highlights: w.highlights || (w.description ? [w.description] : []),
      }));

      const combinedEducation = (
        profile?.education?.length
          ? profile.education
          : resume?.education || []
      ).map((e) => ({
        degree: e.degree,
        fieldOfStudy: e.fieldOfStudy,
        institution: e.institution,
        endYear: e.endYear,
      }));

      const combinedProjects = (
        profile?.projects?.length
          ? profile.projects
          : resume?.projects || []
      ).map((p) => ({
        title: p.title,
        description: p.description,
        technologies: p.technologies || [],
      }));

      const combinedCertifications = (
        profile?.certifications?.length
          ? profile.certifications
          : resume?.certifications || []
      ).map((c) => ({
        name: c.name,
        issuer: c.issuer,
      }));

      const result = await generatePersonalizedRoadmapClient({
        jobTitle: job.title,
        companyName: job.companyName,
        jobDesignation: job.designation,
        jobExperienceLevel: job.experienceLevel,
        jobMinExperienceYears: job.minExperienceYears,
        jobMinEducation: job.minEducation,
        jobLocation: job.location,
        jobLocationType: job.locationType,
        field1TechnicalScope:
          job.shortSummary || job.description || job.requiredSkills.join(', '),
        jobDetailedDescription: job.detailedDescription,
        requiredSkills: job.requiredSkills,
        niceToHaveSkills: job.niceToHaveSkills,
        missingSkills: missing.length > 0 ? missing : job.requiredSkills.slice(0, 3),
        candidateName: user.name,
        candidateHeadline: profile?.headline,
        candidateDesiredRole: profile?.desiredRole,
        candidateLocation: profile?.location,
        candidateBio: profile?.bio,
        candidateSkills: combinedSkills,
        candidateExperienceYears: profile?.experienceYears ?? 0,
        candidateWorkHistory: combinedWorkHistory,
        candidateEducation: combinedEducation,
        candidateProjects: combinedProjects,
        candidateCertifications: combinedCertifications,
        candidateResumeSummary: resume?.summary,
        atsHealthScore: resume?.atsHealthScore,
        gapAnalysis: analysis || null,
      });

      setRoadmap(result);
    } catch (err) {
      console.error('Error generating roadmap:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleExportMarkdown = () => {
    if (!roadmap) return;
    const nonSkillSection =
      roadmap.nonSkillGapsToAddress && roadmap.nonSkillGapsToAddress.length > 0
        ? `\n---\n\n### Multi-Area Profile & Alignment Gaps\n${roadmap.nonSkillGapsToAddress
            .map((g) => `- **${g.area} (${g.status})**: ${g.gapDetail} -> *Action:* ${g.remediationAction}`)
            .join('\n')}\n`
        : '';

    const content = `# Career Mindmap & Learning Roadmap
## Target Position: ${job.title} at ${job.companyName}
**Candidate:** ${user.name}${user.studentProfile?.headline ? ` (${user.studentProfile.headline})` : ''}
**Engine Used:** ${roadmap.providerUsed}
**Estimated Duration:** ~${roadmap.totalEstimatedWeeks} Weeks (${roadmap.weeklyHoursRecommended} hrs/week)

---

### Strategic Overview
${roadmap.overviewSummary}

---

### 1. What You Already Have (Current Baseline)
${roadmap.currentSkillsVerified.map((s) => `- [x] ${s} (Verified from Profile/Resume)`).join('\n')}

---

### 2. Skill Gaps to Bridge
${roadmap.missingSkillsToAcquire
  .map((g) => `- [ ] **${g.skill}** (${g.priority} Priority): ${g.reason}`)
  .join('\n')}
${nonSkillSection}
---

### 3. Step-by-Step Execution Curriculum
${roadmap.steps
  .map(
    (st) => `#### ${st.phase} (Est. ${st.estimatedWeeks} Weeks)
**Target Skills:** ${st.targetSkills.join(', ')}
**Action Items:**
${st.actionItems.map((a) => `  - ${a}`).join('\n')}
**Portfolio Milestone Project:** ${st.practicalProject || 'Self-contained repository'}
**Recommended Resources:** ${st.resources.join(', ')}
`
  )
  .join('\n')}

---

### 4. Bridge Action Plan & Effort Estimation
| Missing Skill | Priority | Action Plan | Est. Hours |
|---|---|---|---|
${roadmap.actionPlan
  .map(
    (item) =>
      `| ${item.missingSkill} | ${item.importance} | ${item.learningAction} | ${item.estimatedHours} hrs |`
  )
  .join('\n')}
`;

    const blob = new Blob([content], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Roadmap_${job.title.replace(/\s+/g, '_')}_${job.companyName}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    setCopiedNotification(true);
    setTimeout(() => setCopiedNotification(false), 2000);
  };

  const byoakConfig = getBYOAKConfig();
  const hasCustomKey = Boolean(
    (byoakConfig.activeProvider === 'gemini' && byoakConfig.geminiApiKey?.trim()) ||
    (byoakConfig.activeProvider === 'grok' && byoakConfig.grokApiKey?.trim()) ||
    (byoakConfig.activeProvider === 'claude' && byoakConfig.claudeApiKey?.trim()) ||
    (byoakConfig.activeProvider === 'openai' && byoakConfig.openaiApiKey?.trim()) ||
    (byoakConfig.activeProvider === 'groq' && byoakConfig.groqApiKey?.trim()) ||
    (byoakConfig.activeProvider === 'openrouter' && byoakConfig.openRouterApiKey?.trim())
  );

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-8 text-slate-800">
      {/* Full-Page Top Navigation Bar */}
      <div className="bg-white rounded-2xl px-4 sm:px-6 py-3.5 border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onClose}
          className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold flex items-center gap-2 transition whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Student Portal</span>
        </button>

        <div className="text-xs text-slate-500 font-medium flex items-center gap-2 truncate">
          <span>Student Portal</span>
          <span className="text-slate-300">/</span>
          <span className="font-semibold text-slate-900 truncate">Career Roadmap: {job.title} at {job.companyName}</span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {onOpenBYOAKSettings && (
            <button
              type="button"
              id="byoak-configure-btn"
              onClick={onOpenBYOAKSettings}
              className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold flex items-center gap-1.5 border border-slate-200 transition whitespace-nowrap"
              title="Configure Optional Personal API Keys"
            >
              <Key className="w-3.5 h-3.5 text-indigo-600" />
              <span>BYOAK Keys</span>
            </button>
          )}

          <button
            type="button"
            id="refresh-roadmap-btn"
            onClick={loadRoadmap}
            disabled={loading}
            className="p-2 text-slate-600 hover:text-indigo-600 bg-slate-50 hover:bg-indigo-50 border border-slate-200 rounded-xl transition"
            title="Regenerate Mindmap & Roadmap"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-indigo-600' : ''}`} />
          </button>

          <button
            type="button"
            onClick={handleExportMarkdown}
            disabled={!roadmap || loading}
            className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition whitespace-nowrap"
            title="Download formatted roadmap markdown file"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Plan</span>
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl p-6 sm:p-8 shadow-xs border border-slate-200 space-y-6 flex flex-col">
        
        {/* Page Header */}
        <div className="border-b border-slate-100 pb-5 space-y-2">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 font-medium">
            <span className="inline-flex items-center gap-1 text-indigo-700 font-semibold">
              <Network className="w-3.5 h-3.5" />
              AI Career Mindmap &amp; Learning Roadmap
            </span>
            {roadmap?.isClientKeyUsed ? (
              <>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                  <Key className="w-3 h-3" />
                  Live BYOAK: {roadmap.providerUsed}
                </span>
              </>
            ) : roadmap ? (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-slate-600 font-semibold">
                  {roadmap.providerUsed}
                </span>
              </>
            ) : hasCustomKey ? (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-purple-700 font-semibold">
                  Calling Personal {byoakConfig.activeProvider.toUpperCase()} BYOAK Key...
                </span>
              </>
            ) : null}
            {analysis && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono font-semibold text-indigo-700">
                  Match Score: {analysis.overallMatchScore}% ({analysis.skillGapSeverity} Gap)
                </span>
              </>
            )}
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            {job.title} <span className="text-slate-400 font-normal">at</span> <span className="text-indigo-600">{job.companyName}</span>
          </h1>

          <p className="text-xs sm:text-sm text-slate-600 max-w-3xl">
            Personalized for <strong>{user.name}</strong>
            {user.studentProfile?.headline ? ` (${user.studentProfile.headline})` : ''} using your full profile ({user.studentProfile?.experienceYears ?? 0} yrs exp, {user.studentProfile?.projects?.length || 0} projects, {user.studentProfile?.education?.length || 0} degrees) and 5-area skill gap diagnostics.
          </p>
        </div>

        {roadmap?.apiError && (
          <div className="p-3.5 bg-amber-50 border border-amber-300 rounded-2xl text-amber-950 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <div className="font-bold">
                  Personal {byoakConfig.activeProvider.toUpperCase()} BYOAK Key Call Failed — Showing Profile-Aware Local Fallback
                </div>
                <div className="text-amber-800 font-mono text-[11px] break-all">
                  {roadmap.apiError}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={loadRoadmap}
                className="px-3 py-1.5 bg-white border border-amber-300 hover:bg-amber-100 rounded-xl font-bold text-amber-900 transition"
              >
                Retry API
              </button>
              {onOpenBYOAKSettings && (
                <button
                  type="button"
                  onClick={onOpenBYOAKSettings}
                  className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl font-bold transition"
                >
                  Fix BYOAK Key
                </button>
              )}
            </div>
          </div>
        )}

        {copiedNotification && (
          <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs font-semibold flex items-center gap-2 animate-in fade-in">
            <Check className="w-4 h-4 text-emerald-600" />
            <span>Roadmap exported as Markdown file successfully!</span>
          </div>
        )}

        {/* View Switcher Tabs */}
        <div className="flex items-center justify-between border-b border-slate-200 pb-2 shrink-0">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              id="view-tab-mindmap"
              onClick={() => setActiveViewTab('mindmap')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition ${
                activeViewTab === 'mindmap'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <Network className="w-3.5 h-3.5" />
              <span>Interactive Mindmap View</span>
            </button>

            <button
              type="button"
              id="view-tab-curriculum"
              onClick={() => setActiveViewTab('curriculum')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition ${
                activeViewTab === 'curriculum'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Step-by-Step Curriculum</span>
            </button>

            <button
              type="button"
              id="view-tab-strategy"
              onClick={() => setActiveViewTab('strategy')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition ${
                activeViewTab === 'strategy'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <Lightbulb className="w-3.5 h-3.5" />
              <span>Crack This Role</span>
            </button>
          </div>

          <div className="hidden sm:flex items-center gap-3 text-xs text-slate-500 font-mono">
            <span>Pacing: ~{roadmap?.weeklyHoursRecommended || 10} hrs/wk</span>
            <span>•</span>
            <span>Duration: ~{roadmap?.totalEstimatedWeeks || 4} wks</span>
          </div>
        </div>

        {/* Content Body */}
        {loading ? (
          <div className="py-20 text-center space-y-4 my-auto">
            <RefreshCw className="w-10 h-10 text-indigo-600 animate-spin mx-auto" />
            <div className="space-y-1">
              <h3 className="text-base font-bold text-slate-900">
                Synthesizing Career Mindmap & Roadmap...
              </h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
                Analyzing verified candidate skills vs <strong>{job.title}</strong> technical requirements. Mapping foundations, priority gap severity, and production milestones.
              </p>
            </div>
          </div>
        ) : roadmap ? (
          <div className="space-y-6 flex-1">

            {/* TAB 1: INTERACTIVE MINDMAP VIEW */}
            {activeViewTab === 'mindmap' && (
              <div className="space-y-5">
                
                {/* Visual Mindmap Explainer Banner */}
                <div className="bg-gradient-to-r from-indigo-50/80 via-purple-50/40 to-slate-50 p-3.5 rounded-2xl border border-indigo-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 bg-indigo-600 text-white rounded-xl shrink-0 shadow-sm">
                      <GitBranch className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="font-bold text-slate-900 block">
                        Hierarchical Career Growth Mindmap
                      </span>
                      <span className="text-slate-600 text-[11px]">
                        Click on any node to expand details, learning tasks, and practical milestones.
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                      What You Have
                    </span>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800">
                      <span className="w-1.5 h-1.5 rounded-full bg-rose-600" />
                      Skill Gaps
                    </span>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 text-indigo-800">
                      <span className="w-1.5 h-1.5 rounded-full bg-indigo-600" />
                      Execution Path
                    </span>
                  </div>
                </div>

                {/* Mindmap Interactive Canvas Grid */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  
                  {/* Column 1: What You Already Have */}
                  <div className="bg-slate-50/70 border border-emerald-200/80 rounded-2xl p-4 space-y-3">
                    <div className="flex items-center justify-between border-b border-emerald-200 pb-2">
                      <div className="flex items-center gap-1.5 font-bold text-xs text-emerald-900">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        <span>What You Already Have</span>
                      </div>
                      <span className="text-[10px] font-mono font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
                        {roadmap.currentSkillsVerified.length} Verified
                      </span>
                    </div>
                    
                    <p className="text-[11px] text-slate-500">
                      Skills matched from your current resume providing foundational transferability:
                    </p>

                    <div className="space-y-2">
                      {roadmap.currentSkillsVerified.map((sk, idx) => (
                        <div
                          key={idx}
                          onClick={() => setSelectedNode({
                            id: `cur-${idx}`,
                            label: sk,
                            type: 'current_skills',
                            details: `Verified requirement match. Candidate currently demonstrates technical baseline in ${sk}.`,
                            badge: 'Verified Match',
                          })}
                          className={`p-2.5 bg-white border rounded-xl cursor-pointer transition shadow-xs flex items-center justify-between ${
                            selectedNode?.label === sk
                              ? 'border-emerald-500 ring-2 ring-emerald-500/20 bg-emerald-50/30'
                              : 'border-slate-200 hover:border-emerald-300'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full bg-emerald-500" />
                            <span className="text-xs font-bold text-slate-800">{sk}</span>
                          </div>
                          <span className="text-[10px] font-mono text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">
                            Matched
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Column 2: What You Must Learn (Gaps) */}
                  <div className="bg-slate-50/70 border border-rose-200/80 rounded-2xl p-4 space-y-3">
                    <div className="flex items-center justify-between border-b border-rose-200 pb-2">
                      <div className="flex items-center gap-1.5 font-bold text-xs text-rose-900">
                        <AlertCircle className="w-4 h-4 text-rose-600" />
                        <span>Skill Gaps to Bridge</span>
                      </div>
                      <span className="text-[10px] font-mono font-bold bg-rose-100 text-rose-800 px-2 py-0.5 rounded-full">
                        {roadmap.missingSkillsToAcquire.length} Gaps
                      </span>
                    </div>

                    <p className="text-[11px] text-slate-500">
                      Required skills blocking the 80% ATS pass threshold for this role:
                    </p>

                    <div className="space-y-2">
                      {roadmap.missingSkillsToAcquire.map((item, idx) => (
                        <div
                          key={idx}
                          onClick={() => setSelectedNode({
                            id: `gap-${idx}`,
                            label: item.skill,
                            type: 'missing_skills',
                            details: item.reason,
                            badge: `${item.priority} Priority`,
                          })}
                          className={`p-2.5 bg-white border rounded-xl cursor-pointer transition shadow-xs flex items-center justify-between ${
                            selectedNode?.label === item.skill
                              ? 'border-rose-500 ring-2 ring-rose-500/20 bg-rose-50/30'
                              : 'border-slate-200 hover:border-rose-300'
                          }`}
                        >
                          <div className="flex items-center gap-2 truncate">
                            <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
                            <span className="text-xs font-bold text-slate-800 truncate">{item.skill}</span>
                          </div>
                          <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded shrink-0 ${
                            item.priority === 'Critical'
                              ? 'bg-rose-100 text-rose-800 border border-rose-200'
                              : 'bg-amber-100 text-amber-800 border border-amber-200'
                          }`}>
                            {item.priority}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Column 3: How to Learn (Execution Phases) */}
                  <div className="bg-slate-50/70 border border-indigo-200/80 rounded-2xl p-4 space-y-3">
                    <div className="flex items-center justify-between border-b border-indigo-200 pb-2">
                      <div className="flex items-center gap-1.5 font-bold text-xs text-indigo-900">
                        <Layers className="w-4 h-4 text-indigo-600" />
                        <span>How to Reach Goal</span>
                      </div>
                      <span className="text-[10px] font-mono font-bold bg-indigo-100 text-indigo-800 px-2 py-0.5 rounded-full">
                        {roadmap.steps.length} Phases
                      </span>
                    </div>

                    <p className="text-[11px] text-slate-500">
                      Sequential phases with actionable tasks and hands-on portfolio milestones:
                    </p>

                    <div className="space-y-2">
                      {roadmap.steps.map((st, idx) => (
                        <div
                          key={idx}
                          onClick={() => setSelectedNode({
                            id: `step-${idx}`,
                            label: st.phase,
                            type: 'phase',
                            details: `Action Items: ${st.actionItems.join(' • ')}. Milestone Project: ${st.practicalProject || 'Demonstration app'}`,
                            badge: `~${st.estimatedWeeks} Wks`,
                          })}
                          className={`p-3 bg-white border rounded-xl cursor-pointer transition shadow-xs space-y-1.5 ${
                            selectedNode?.label === st.phase
                              ? 'border-indigo-500 ring-2 ring-indigo-500/20 bg-indigo-50/30'
                              : 'border-slate-200 hover:border-indigo-300'
                          }`}
                        >
                          <div className="flex items-center justify-between text-xs font-bold text-slate-900">
                            <span className="truncate">Phase {idx + 1}</span>
                            <span className="text-[10px] font-mono bg-indigo-50 text-indigo-700 px-1.5 py-0.5 rounded">
                              ~{st.estimatedWeeks}w
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-600 font-semibold line-clamp-1">
                            {st.targetSkills.join(', ')}
                          </div>
                          <div className="text-[10px] text-slate-500 flex items-center gap-1">
                            <FolderGit2 className="w-3 h-3 text-indigo-600 shrink-0" />
                            <span className="truncate">{st.practicalProject || 'Portfolio Showcase'}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Column 4: Milestone to Unlock & Crack Role */}
                  <div className="bg-slate-50/70 border border-purple-200/80 rounded-2xl p-4 space-y-3">
                    <div className="flex items-center justify-between border-b border-purple-200 pb-2">
                      <div className="flex items-center gap-1.5 font-bold text-xs text-purple-900">
                        <Award className="w-4 h-4 text-purple-600" />
                        <span>Job Unlock Milestone</span>
                      </div>
                      <span className="text-[10px] font-mono font-bold bg-purple-100 text-purple-800 px-2 py-0.5 rounded-full">
                        Goal
                      </span>
                    </div>

                    <p className="text-[11px] text-slate-500">
                      Unlocking application eligibility and cracking recruiter screening:
                    </p>

                    <div className="space-y-2">
                      <div
                        onClick={() => setSelectedNode({
                          id: 'unlock-ats',
                          label: 'Surpass 80% ATS Threshold',
                          type: 'milestone',
                          details: 'Re-audit updated resume with new project keywords and verified bridged skills to raise your ATS match score above 80%.',
                          badge: '>= 80% Threshold',
                        })}
                        className="p-3 bg-white border border-slate-200 hover:border-purple-300 rounded-xl cursor-pointer transition shadow-xs space-y-1"
                      >
                        <div className="flex items-center gap-1.5 text-xs font-bold text-purple-900">
                          <Target className="w-3.5 h-3.5 text-purple-600" />
                          <span>1. Re-Audit ATS to &gt;=80%</span>
                        </div>
                        <p className="text-[11px] text-slate-600 leading-relaxed">
                          Unlocks direct 1-click application and sends high-match recruiter alert.
                        </p>
                      </div>

                      <div
                        onClick={() => setSelectedNode({
                          id: 'crack-interview',
                          label: 'Crack Technical Interview',
                          type: 'milestone',
                          details: `Present the portfolio project built during Phase 2 to demonstrate real-world mastery of ${roadmap.missingSkillsToAcquire.map(m => m.skill).slice(0, 2).join(' and ')}.`,
                          badge: 'Final Step',
                        })}
                        className="p-3 bg-white border border-slate-200 hover:border-purple-300 rounded-xl cursor-pointer transition shadow-xs space-y-1"
                      >
                        <div className="flex items-center gap-1.5 text-xs font-bold text-purple-900">
                          <Briefcase className="w-3.5 h-3.5 text-purple-600" />
                          <span>2. Ace Technical Interview</span>
                        </div>
                        <p className="text-[11px] text-slate-600 leading-relaxed">
                          Demonstrate bridged capabilities with running architecture demo.
                        </p>
                      </div>
                    </div>
                  </div>

                </div>

                {/* Selected Node Details Box */}
                {selectedNode && (
                  <div className="p-4 bg-indigo-50/70 border border-indigo-200 rounded-2xl space-y-2 animate-in fade-in">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold font-mono bg-indigo-100 text-indigo-800">
                          {selectedNode.badge || selectedNode.type}
                        </span>
                        <h4 className="text-sm font-bold text-slate-900">{selectedNode.label}</h4>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedNode(null)}
                        className="text-slate-400 hover:text-slate-600 text-xs font-bold"
                      >
                        Dismiss
                      </button>
                    </div>
                    <p className="text-xs text-slate-700 leading-relaxed">
                      {selectedNode.details}
                    </p>
                  </div>
                )}

              </div>
            )}

            {/* TAB 2: STEP-BY-STEP CURRICULUM VIEW */}
            {activeViewTab === 'curriculum' && (
              <div className="space-y-6">
                
                {/* Strategic Overview Card */}
                <div className="p-4 bg-indigo-50 border border-indigo-200 rounded-2xl space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold text-indigo-950">
                    <span className="flex items-center gap-1.5">
                      <BookOpen className="w-4 h-4 text-indigo-600" />
                      Strategic Acceleration Overview
                    </span>
                    <span className="text-[11px] font-mono text-indigo-700 bg-white px-2.5 py-0.5 rounded-md border border-indigo-200">
                      Target Role: {job.title}
                    </span>
                  </div>
                  <p className="text-xs text-indigo-950 leading-relaxed font-sans">
                    {roadmap.overviewSummary}
                  </p>
                </div>

                {/* Structured Acceleration Phases */}
                <div className="space-y-4">
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <Layers className="w-4 h-4 text-indigo-600" />
                    Structured Learning Curriculum & Project Milestones
                  </h3>

                  <div className="space-y-3.5">
                    {roadmap.steps.map((step, idx) => (
                      <div
                        key={idx}
                        className="p-4 sm:p-5 bg-white border border-slate-200 rounded-2xl shadow-xs space-y-3 hover:border-indigo-300 transition"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                          <div className="font-bold text-sm text-slate-900 flex items-center gap-2.5">
                            <span className="w-6 h-6 rounded-full bg-indigo-600 text-white text-xs flex items-center justify-center font-mono font-bold">
                              {idx + 1}
                            </span>
                            <span>{step.phase}</span>
                          </div>
                          <span className="text-xs font-bold text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-lg border border-indigo-200">
                            ~{step.estimatedWeeks} Weeks ({step.estimatedWeeks * 10} Total Hours)
                          </span>
                        </div>

                        {/* Target Skills */}
                        <div className="space-y-1.5">
                          <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                            Target Skills to Master:
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {step.targetSkills.map((sk, sIdx) => (
                              <span
                                key={sIdx}
                                className="px-2.5 py-1 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-lg text-xs font-semibold"
                              >
                                {sk}
                              </span>
                            ))}
                          </div>
                        </div>

                        {/* Tangible Portfolio Project */}
                        {step.practicalProject && (
                          <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
                            <div className="text-[11px] font-bold text-indigo-900 flex items-center gap-1.5">
                              <FolderGit2 className="w-3.5 h-3.5 text-indigo-600" />
                              <span>Tangible Portfolio Project Milestone:</span>
                            </div>
                            <p className="text-xs text-slate-700 font-medium">
                              {step.practicalProject}
                            </p>
                          </div>
                        )}

                        {/* Action items */}
                        <div className="space-y-1.5 text-xs text-slate-700">
                          <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                            Actionable Study & Execution Tasks:
                          </div>
                          <ul className="space-y-1.5 pl-1">
                            {step.actionItems.map((act, aIdx) => (
                              <li key={aIdx} className="flex items-start gap-2">
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                                <span>{act}</span>
                              </li>
                            ))}
                          </ul>
                        </div>

                        {/* Recommended Resources */}
                        {step.resources && step.resources.length > 0 && (
                          <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                            <span className="font-semibold text-slate-700">Curated Resources:</span>
                            {step.resources.map((res, rIdx) => (
                              <span
                                key={rIdx}
                                className="bg-slate-50 px-2 py-0.5 rounded border border-slate-200 text-slate-700"
                              >
                                {res}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Non-Skill & Multi-Area Profile Alignment Gaps */}
                {roadmap.nonSkillGapsToAddress && roadmap.nonSkillGapsToAddress.length > 0 && (
                  <div className="space-y-3">
                    <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                      <GraduationCap className="w-4 h-4 text-amber-600" />
                      Multi-Area Profile Alignment Gaps (Experience, Education, Proof &amp; Role)
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {roadmap.nonSkillGapsToAddress.map((ng, ngIdx) => (
                        <div
                          key={ngIdx}
                          className="p-4 bg-amber-50/60 border border-amber-200 rounded-2xl space-y-1.5 text-xs"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-slate-900">{ng.area}</span>
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
                              {ng.status}
                            </span>
                          </div>
                          <p className="text-slate-700 leading-relaxed">{ng.gapDetail}</p>
                          <p className="text-indigo-900 font-semibold pt-1">
                            Action: {ng.remediationAction}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Effort Estimation Table */}
                {roadmap.actionPlan && roadmap.actionPlan.length > 0 && (
                  <div className="space-y-3">
                    <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                      <Award className="w-4 h-4 text-emerald-600" />
                      Target Skill-Bridge Effort Estimation
                    </h3>
                    <div className="border border-slate-200 rounded-2xl overflow-hidden text-xs shadow-xs">
                      <table className="w-full text-left">
                        <thead className="bg-slate-50 text-slate-600 border-b border-slate-200 font-bold">
                          <tr>
                            <th className="p-3">Missing Skill</th>
                            <th className="p-3">Priority</th>
                            <th className="p-3">Action Item</th>
                            <th className="p-3 text-right">Est. Hours</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {roadmap.actionPlan.map((item, pIdx) => (
                            <tr key={pIdx} className="hover:bg-slate-50/50">
                              <td className="p-3 font-bold text-slate-900">{item.missingSkill}</td>
                              <td className="p-3">
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                    item.importance === 'Critical'
                                      ? 'bg-rose-100 text-rose-800'
                                      : 'bg-amber-100 text-amber-800'
                                  }`}
                                >
                                  {item.importance}
                                </span>
                              </td>
                              <td className="p-3 text-slate-600">{item.learningAction}</td>
                              <td className="p-3 text-right font-mono font-bold text-slate-800">
                                {item.estimatedHours} hrs
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

              </div>
            )}

            {/* TAB 3: CRACK THIS ROLE STRATEGY */}
            {activeViewTab === 'strategy' && (
              <div className="space-y-5">
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Card 1: Beating the ATS 80% Filter */}
                  <div className="p-4 bg-white border border-slate-200 rounded-2xl space-y-3 shadow-xs">
                    <div className="flex items-center gap-2 text-indigo-900 font-bold text-xs">
                      <Target className="w-4 h-4 text-indigo-600" />
                      <span>1. How {user.name.split(' ')[0]} Surpasses the 80% Match Guard</span>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {analysis?.qualificationCapReason
                        ? `Current blocker: ${analysis.qualificationCapReason}.`
                        : `AuraATS locks applications below 80% compatibility. Currently at ${analysis?.overallMatchScore ?? '—'}%.`}
                    </p>
                    <ul className="space-y-2 text-xs text-slate-700">
                      {(roadmap.atsUnlockChecklist && roadmap.atsUnlockChecklist.length > 0
                        ? roadmap.atsUnlockChecklist
                        : [
                            `Build the projects from Phase 1 and Phase 2.`,
                            `Update your resume & profile with: ${roadmap.missingSkillsToAcquire.slice(0, 3).map(m => m.skill).join(', ')}.`,
                            `Re-run ATS Audit to unlock direct 1-click Apply Now at >=80%.`,
                          ]
                      ).map((item, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Card 2: Cracking the Technical Interview */}
                  <div className="p-4 bg-white border border-slate-200 rounded-2xl space-y-3 shadow-xs">
                    <div className="flex items-center gap-2 text-indigo-900 font-bold text-xs">
                      <Briefcase className="w-4 h-4 text-indigo-600" />
                      <span>2. Personalized Interview Defense for {job.companyName}</span>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      Tailored talking points connecting your background to <strong>{job.title}</strong> at <strong>{job.companyName}</strong>:
                    </p>
                    <ul className="space-y-2 text-xs text-slate-700">
                      {(roadmap.interviewStrategy && roadmap.interviewStrategy.length > 0
                        ? roadmap.interviewStrategy
                        : [
                            `Discuss architecture trade-offs in your milestone projects.`,
                            `Demonstrate production readiness, CI/CD, and edge-case testing.`,
                            `Align responses directly to ${job.companyName}'s ${job.requiredSkills.slice(0, 3).join(', ')} stack.`,
                          ]
                      ).map((item, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Candidate Inquiries Tip */}
                <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl space-y-1.5">
                  <div className="font-bold text-xs text-emerald-950 flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-emerald-600" />
                    <span>Recruiter Direct Inquiry Superpower (at &gt;=90% Match)</span>
                  </div>
                  <p className="text-xs text-emerald-800 leading-relaxed">
                    Once your match reaches 90% or higher, the <strong>Direct Recruiter Inquiry</strong> button activates on the job card, enabling you to message hiring managers directly before or after submitting your application.
                  </p>
                </div>

              </div>
            )}

          </div>
        ) : null}

        {/* Modal Footer */}
        <div className="flex items-center justify-between pt-4 border-t border-slate-100 text-xs shrink-0">
          <div className="flex items-center gap-2 text-slate-500 text-[11px]">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Private Browser Session • Instant Career Blueprint</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleExportMarkdown}
              disabled={!roadmap || loading}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl transition flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download Plan</span>
            </button>

            <button
              onClick={onClose}
              className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl transition"
            >
              Close Roadmap
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
