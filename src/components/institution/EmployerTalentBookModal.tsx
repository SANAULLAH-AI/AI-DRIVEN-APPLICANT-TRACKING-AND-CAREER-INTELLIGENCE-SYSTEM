import React, { useState } from 'react';
import { TalentBookBatch } from '../../types';
import {
  ArrowLeft,
  Share2,
  Copy,
  Check,
  GraduationCap,
  ShieldCheck,
  Users,
  Award,
  Download,
  Briefcase,
  Eye,
  EyeOff
} from 'lucide-react';

interface CandidateDisplay {
  id: string;
  name: string;
  email?: string;
  role?: string;
  skills: string[];
  atsScore: number;
  workStatus: string;
  experienceYears?: number;
  education?: string;
}

interface EmployerTalentBookModalProps {
  batch: TalentBookBatch;
  candidates: CandidateDisplay[];
  institutionName: string;
  onClose: () => void;
  onShowToast?: (msg: string) => void;
}

export const EmployerTalentBookModal: React.FC<EmployerTalentBookModalProps> = ({
  batch,
  candidates,
  institutionName,
  onClose,
  onShowToast,
}) => {
  const [copiedLink, setCopiedLink] = useState(false);
  const [anonymizeNames, setAnonymizeNames] = useState(false);

  const shareableUrl = `${window.location.origin}/?talentbook=${batch.employerAccessKey}&inst=${encodeURIComponent(institutionName)}`;

  const handleCopyLink = () => {
    navigator.clipboard.writeText(shareableUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
    if (onShowToast) {
      onShowToast('Shareable employer talent book link copied to clipboard!');
    }
  };

  const handleExportTalentBook = () => {
    const exportData = {
      institution: institutionName,
      batchTitle: batch.title,
      targetRole: batch.targetRole,
      minimumAtsThreshold: `${batch.minAtsScore}%`,
      curatedStudentCount: candidates.length,
      students: candidates.map((c, idx) => ({
        candidateReference: anonymizeNames ? `CAND-ID-${8800 + idx}` : c.name,
        atsHealthScore: `${c.atsScore}%`,
        workStatus: c.workStatus,
        verifiedSkills: c.skills,
        experienceYears: c.experienceYears ?? 0,
        education: c.education || 'Not specified',
      })),
      verifiedBy: 'AuraATS Institutional Campus Placement Engine',
      generatedAt: new Date().toISOString(),
    };

    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `TalentBook_${batch.title.replace(/[^a-zA-Z0-9]/g, '_')}.json`;
    a.click();
    URL.revokeObjectURL(url);
    if (onShowToast) {
      onShowToast('Talent Book exported successfully for corporate partners!');
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Full-Page Top Navigation Bar */}
      <div className="bg-white rounded-2xl px-4 sm:px-6 py-3.5 border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <button
          onClick={onClose}
          className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold flex items-center gap-2 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Institute Dashboard</span>
        </button>

        <div className="text-xs text-slate-500 font-medium flex items-center gap-2">
          <span>Institute Portal</span>
          <span className="text-slate-300">/</span>
          <span className="font-bold text-indigo-700">Employer Talent Book Showcase</span>
        </div>
      </div>

      {/* Main Full-Page Card */}
      <div className="w-full bg-white rounded-3xl shadow-xl border border-slate-200 overflow-hidden">
        {/* Top Header */}
        <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-blue-900 text-white p-6 sm:p-8">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-xs font-mono font-bold flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Verified Campus Talent Book
                </span>
                <span className="px-3 py-1 rounded-full bg-blue-500/20 border border-blue-400/30 text-blue-200 text-xs font-mono font-bold">
                  {candidates.length} Pre-Vetted Candidates (≥{batch.minAtsScore}% ATS Score)
                </span>
              </div>
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
                {batch.title}
              </h2>
              <p className="text-xs sm:text-sm text-slate-300">
                Curated by <strong>{institutionName}</strong> for Partner Recruiters • Track:{' '}
                <strong className="text-amber-300">{batch.targetRole}</strong>
              </p>
            </div>
          </div>

          {/* Shareable Link Box */}
          <div className="mt-5 p-3.5 bg-white/10 backdrop-blur-md rounded-2xl border border-white/15 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 overflow-hidden">
              <Share2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <div className="truncate">
                <span className="text-slate-300 text-[10px] block font-mono uppercase">Private Employer Access Link</span>
                <span className="font-mono text-emerald-300 text-xs font-semibold truncate block">{shareableUrl}</span>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={handleCopyLink}
                className="px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-900 rounded-xl font-bold flex items-center gap-1.5 transition shadow-sm"
              >
                {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedLink ? 'Copied' : 'Copy Employer Link'}</span>
              </button>
              <button
                onClick={handleExportTalentBook}
                className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold flex items-center gap-1.5 transition shadow-sm"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export JSON</span>
              </button>
            </div>
          </div>
        </div>

        {/* View Options & Filters Bar */}
        <div className="px-6 py-3.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-3">
            <span className="text-slate-600 font-bold flex items-center gap-1.5">
              <Users className="w-4 h-4 text-indigo-600" />
              Showing {candidates.length} Verified Students
            </span>
            <span className="text-slate-300">•</span>
            <span className="text-slate-500 font-mono text-[11px]">
              Strict ≥{batch.minAtsScore}% Match Guard Active
            </span>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setAnonymizeNames(!anonymizeNames)}
              className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition ${
                anonymizeNames
                  ? 'bg-amber-50 text-amber-900 border-amber-300'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
              title="Toggle between Candidate Name and Anonymized Candidate ID"
            >
              {anonymizeNames ? <EyeOff className="w-3.5 h-3.5 text-amber-600" /> : <Eye className="w-3.5 h-3.5 text-slate-500" />}
              <span>{anonymizeNames ? 'Privacy Mask: On (ID Only)' : 'Privacy Mask: Off (Show Names)'}</span>
            </button>
          </div>
        </div>

        {/* Candidates Showcase Grid */}
        <div className="p-6 sm:p-8 space-y-4">
          {candidates.length === 0 ? (
            <div className="p-10 text-center bg-slate-50 rounded-2xl border border-slate-200 space-y-2">
              <Users className="w-8 h-8 text-slate-300 mx-auto" />
              <div className="text-sm font-bold text-slate-800">No students match this Talent Book threshold yet</div>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Lower the minimum ATS threshold in the Talent Book toolbar or ask students to complete their profile skills and upload their resumes.
              </p>
            </div>
          ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {candidates.map((cand, idx) => {
              const displayName = anonymizeNames ? `Candidate #STU-${8840 + idx}` : cand.name;

              return (
                <div
                  key={`${cand.id || 'cand'}_${idx}`}
                  className="bg-white rounded-2xl border border-slate-200 hover:border-indigo-300 p-5 shadow-sm hover:shadow-md transition space-y-3.5 relative flex flex-col justify-between"
                >
                  <div className="space-y-2">
                    {/* Card Header */}
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="font-bold text-slate-900 text-sm">{displayName}</h4>
                          <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                            {cand.workStatus}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1">
                          <Briefcase className="w-3 h-3 text-slate-400" />
                          <span>{cand.role || batch.targetRole}</span>
                          <span className="text-slate-300">•</span>
                          <span>{cand.experienceYears && cand.experienceYears > 0 ? `${cand.experienceYears} yrs exp` : 'Entry / Fresher'}</span>
                        </p>
                      </div>

                      {/* ATS Score Badge */}
                      <div className="shrink-0 text-right">
                        <div className="px-2.5 py-1 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white font-mono font-bold text-xs shadow-sm flex items-center gap-1">
                          <Award className="w-3.5 h-3.5 text-amber-300" />
                          <span>{cand.atsScore}% ATS</span>
                        </div>
                        <span className="text-[10px] text-emerald-700 font-semibold block mt-0.5">
                          {cand.atsScore >= 80 ? 'Placement Ready' : cand.atsScore >= 50 ? 'Developing Profile' : 'Needs Upskilling'}
                        </span>
                      </div>
                    </div>

                    {/* Education */}
                    <div className="text-[11px] text-slate-600 flex items-center gap-1.5 bg-slate-50 px-2.5 py-1.5 rounded-lg border border-slate-100">
                      <GraduationCap className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                      <span className="truncate">{cand.education || 'Education details not added yet'}</span>
                    </div>

                    {/* Skills Matrix */}
                    <div>
                      <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                        Verified Technical Stack ({cand.skills.length})
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {cand.skills.length === 0 ? (
                          <span className="px-2 py-0.5 bg-amber-50 text-amber-700 rounded-lg text-[11px] font-medium border border-amber-200">
                            No technical skills listed yet
                          </span>
                        ) : (
                          cand.skills.slice(0, 7).map((sk, i) => (
                            <span
                              key={i}
                              className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded-lg text-[11px] font-medium border border-slate-200"
                            >
                              {sk}
                            </span>
                          ))
                        )}
                        {cand.skills.length > 7 && (
                          <span className="px-1.5 py-0.5 bg-slate-50 text-slate-500 rounded text-[10px]">
                            +{cand.skills.length - 7} more
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Card Metadata Footer */}
                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
                    <span className="text-[11px] text-slate-500">
                      Ref: <span className="font-mono font-bold text-slate-700">#ATS-{cand.id.slice(-4)}</span>
                    </span>
                    {!anonymizeNames && cand.email && (
                      <span className="text-[11px] text-slate-500 truncate max-w-[200px]" title={cand.email}>
                        {cand.email}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 sm:p-5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
          <span className="text-slate-500 text-[11px]">
            Partner companies can browse and export verified student portfolios from this institutional Talent Book.
          </span>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-xl font-bold flex items-center gap-1.5 transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Dashboard</span>
          </button>
        </div>
      </div>
    </div>
  );
};
