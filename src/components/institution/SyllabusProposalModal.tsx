import React, { useState } from 'react';
import { CurriculumSyllabusProposal } from '../../types';
import {
  ArrowLeft,
  BookOpen,
  Calendar,
  Award,
  CheckCircle2,
  Copy,
  Check,
  Download,
  Code,
  Sparkles,
  ShieldCheck,
  Building,
  Target
} from 'lucide-react';

interface SyllabusProposalModalProps {
  proposal: CurriculumSyllabusProposal;
  onClose: () => void;
  onShowToast?: (msg: string) => void;
}

export const SyllabusProposalModal: React.FC<SyllabusProposalModalProps> = ({
  proposal,
  onClose,
  onShowToast,
}) => {
  const [copied, setCopied] = useState(false);
  const [activeWeekTab, setActiveWeekTab] = useState<number>(1);

  const markdownContent = `# ${proposal.title}
**Target Role Track:** ${proposal.roleTrack}  
**Core Technology:** ${proposal.skill}  
**Duration:** ${proposal.durationWeeks} Weeks Intensive  
**Expected ATS Impact:** ${proposal.atsImpactEstimate}  

## Course Overview & Industry Objective
${proposal.industryOutcome}

## Recommended Prerequisites
${proposal.recommendedPrerequisites.map((p) => `- ${p}`).join('\n')}

---

## Weekly Curriculum Breakdown

${proposal.weeklyModules
  .map(
    (m) => `### Week ${m.week}: ${m.theme}
**Topics Covered:**
${m.topics.map((t) => `- ${t}`).join('\n')}

**Hands-On Lab:**
${m.labProject}

**Student Deliverable:**
${m.deliverable}
`
  )
  .join('\n')}

---

## Capstone Project: ${proposal.capstoneProject.title}
${proposal.capstoneProject.description}

### Verified Deliverables:
${proposal.capstoneProject.deliverables.map((d) => `- ${d}`).join('\n')}
`;

  const handleCopyMarkdown = () => {
    navigator.clipboard.writeText(markdownContent);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    if (onShowToast) {
      onShowToast('Curriculum syllabus copied to clipboard as Markdown!');
    }
  };

  const handleDownloadMarkdown = () => {
    const blob = new Blob([markdownContent], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Syllabus_${proposal.skill.replace(/[^a-zA-Z0-9]/g, '_')}_Module.md`;
    a.click();
    URL.revokeObjectURL(url);
    if (onShowToast) {
      onShowToast('Downloaded curriculum module document.');
    }
  };

  const currentModule =
    proposal.weeklyModules.find((m) => m.week === activeWeekTab) || proposal.weeklyModules[0];

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Full-Page Top Navigation Bar */}
      <div className="bg-white rounded-2xl px-4 sm:px-6 py-3.5 border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <button
          onClick={onClose}
          className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold flex items-center gap-2 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Curriculum Intelligence</span>
        </button>

        <div className="text-xs text-slate-500 font-medium flex items-center gap-2">
          <span>Institute Portal</span>
          <span className="text-slate-300">/</span>
          <span className="font-bold text-indigo-700">Syllabus Blueprint: {proposal.skill}</span>
        </div>
      </div>

      {/* Main Full-Page Card */}
      <div className="w-full bg-white rounded-3xl shadow-xl border border-slate-200 overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-indigo-900 via-blue-900 to-slate-900 text-white p-6 sm:p-8">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-3 py-1 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-indigo-200 text-xs font-mono font-bold flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                  Academic Curriculum Intervention
                </span>
                <span className="px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-xs font-mono font-bold">
                  {proposal.durationWeeks} Weeks • High Placement Impact
                </span>
              </div>
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
                {proposal.title}
              </h2>
              <p className="text-xs sm:text-sm text-slate-300">
                Target Role: <strong className="text-white">{proposal.roleTrack}</strong> • Technology:{' '}
                <strong className="text-amber-300">{proposal.skill}</strong>
              </p>
            </div>
          </div>

          {/* Impact Banner */}
          <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3 pt-4 border-t border-white/10 text-xs">
            <div className="bg-white/10 rounded-xl p-3 border border-white/10 flex items-center gap-2.5">
              <Target className="w-4 h-4 text-emerald-300 shrink-0" />
              <div>
                <span className="text-slate-300 block text-[10px] uppercase font-mono">ATS Placement Impact</span>
                <span className="font-bold text-emerald-300">{proposal.atsImpactEstimate}</span>
              </div>
            </div>
            <div className="bg-white/10 rounded-xl p-3 border border-white/10 flex items-center gap-2.5">
              <Building className="w-4 h-4 text-blue-300 shrink-0" />
              <div>
                <span className="text-slate-300 block text-[10px] uppercase font-mono">Recruiter Expectation</span>
                <span className="font-bold text-white">Production Portfolios & Clean Code Standards</span>
              </div>
            </div>
          </div>
        </div>

        {/* Action Controls */}
        <div className="px-6 py-3.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-slate-600 font-semibold">
            <BookOpen className="w-4 h-4 text-indigo-600" />
            <span>Curriculum Committee & Faculty Syllabus Proposal</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleCopyMarkdown}
              className="px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-xl font-bold flex items-center gap-1.5 shadow-sm transition"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied Markdown' : 'Copy Markdown'}</span>
            </button>
            <button
              onClick={handleDownloadMarkdown}
              className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold flex items-center gap-1.5 shadow-sm transition"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download .MD Document</span>
            </button>
          </div>
        </div>

        {/* Page Body */}
        <div className="p-6 sm:p-8 space-y-6">
          {/* Prerequisites */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-2">
            <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-indigo-600" />
              Recommended Prerequisites for Students
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
              {proposal.recommendedPrerequisites.map((req, i) => (
                <div
                  key={i}
                  className="bg-white px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-700 flex items-center gap-2"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-600 shrink-0" />
                  <span>{req}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Weekly Modules Tabs */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Calendar className="w-4 h-4 text-indigo-600" />
                <span>4-Week Industrial Execution Schedule</span>
              </h3>
              <span className="text-xs text-slate-500 font-mono">10-12 hrs hands-on lab work/week</span>
            </div>

            {/* Week Tab Buttons */}
            <div className="flex items-center gap-2 border-b border-slate-200 pb-2 overflow-x-auto">
              {proposal.weeklyModules.map((m) => (
                <button
                  key={m.week}
                  onClick={() => setActiveWeekTab(m.week)}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 shrink-0 ${
                    activeWeekTab === m.week
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                  }`}
                >
                  <span>Week {m.week}</span>
                  <span className="text-[10px] opacity-80 hidden sm:inline">• {m.theme.split('&')[0]}</span>
                </button>
              ))}
            </div>

            {/* Active Module Details */}
            {currentModule && (
              <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 shadow-sm">
                <div>
                  <div className="text-[11px] font-mono text-indigo-600 font-bold uppercase">
                    Week {currentModule.week} Core Theme
                  </div>
                  <h4 className="text-base font-bold text-slate-900 mt-0.5">{currentModule.theme}</h4>
                </div>

                <div className="space-y-2">
                  <div className="text-xs font-bold text-slate-700">Lecture & Architecture Topics:</div>
                  <ul className="space-y-1.5 text-xs text-slate-600 pl-1">
                    {currentModule.topics.map((t, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{t}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                  <div className="p-3.5 bg-blue-50/70 border border-blue-200 rounded-xl space-y-1 text-xs">
                    <div className="font-bold text-blue-900 flex items-center gap-1.5">
                      <Code className="w-3.5 h-3.5 text-blue-700" />
                      <span>Hands-On Engineering Lab</span>
                    </div>
                    <p className="text-blue-950 text-[11px] leading-relaxed">{currentModule.labProject}</p>
                  </div>

                  <div className="p-3.5 bg-emerald-50/70 border border-emerald-200 rounded-xl space-y-1 text-xs">
                    <div className="font-bold text-emerald-900 flex items-center gap-1.5">
                      <Award className="w-3.5 h-3.5 text-emerald-700" />
                      <span>Student Portfolio Deliverable</span>
                    </div>
                    <p className="text-emerald-950 text-[11px] leading-relaxed">{currentModule.deliverable}</p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Capstone Showcase */}
          <div className="bg-gradient-to-br from-indigo-50 to-purple-50 border border-indigo-200 rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-indigo-950 flex items-center gap-2">
                <Award className="w-4 h-4 text-indigo-600" />
                <span>Capstone Project: {proposal.capstoneProject.title}</span>
              </h4>
              <span className="px-2.5 py-0.5 bg-indigo-200 text-indigo-900 rounded-full text-[10px] font-mono font-bold">
                Final Evaluation
              </span>
            </div>

            <p className="text-xs text-indigo-900 leading-relaxed">
              {proposal.capstoneProject.description}
            </p>

            <div className="space-y-1 pt-1">
              <div className="text-[11px] font-bold text-indigo-950">Accredited Deliverables for Employers:</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-indigo-900">
                {proposal.capstoneProject.deliverables.map((deliv, i) => (
                  <div key={i} className="flex items-center gap-2 bg-white/70 px-3 py-1.5 rounded-lg border border-indigo-100">
                    <CheckCircle2 className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                    <span className="text-[11px]">{deliv}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 sm:p-5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="text-slate-500 text-[11px]">
            Faculty can export this blueprint directly to introduce accelerated elective courses or bootcamp sprints.
          </div>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-xl font-bold flex items-center gap-1.5 transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Curriculum</span>
          </button>
        </div>
      </div>
    </div>
  );
};
