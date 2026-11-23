import React, { useEffect } from 'react';
import { Job, RecruiterProfile, SkillGapAnalysis } from '../../types';
import {
  ArrowLeft,
  Building2,
  MapPin,
  Globe,
  Users,
  Briefcase,
  Calendar,
  CheckCircle2,
  DollarSign,
  ShieldCheck,
  Lock,
  Unlock,
  Send,
  Target,
  Compass,
  AlertCircle
} from 'lucide-react';

interface CompanyDetailModalProps {
  job: Job;
  companyProfile?: RecruiterProfile;
  matchScore?: number;
  analysis?: SkillGapAnalysis | null;
  onClose: () => void;
  onApply?: () => void;
  onApplyJob?: (jobId: string) => void;
  onSendInquiry?: (job: Job) => void;
  onOpenSkillGap?: (job: Job) => void;
  onOpenRoadmap?: (job: Job) => void;
  hasApplied?: boolean;
  isEligible?: boolean;
  canSendInquiry?: boolean;
}

export const CompanyDetailModal: React.FC<CompanyDetailModalProps> = ({
  job,
  companyProfile,
  matchScore = 0,
  analysis,
  onClose,
  onApply,
  onApplyJob,
  onSendInquiry,
  onOpenSkillGap,
  onOpenRoadmap,
  hasApplied = false,
  isEligible,
  canSendInquiry,
}) => {
  const effectiveScore = Math.max(0, Math.round(matchScore));
  const applyUnlocked = typeof isEligible === 'boolean' ? isEligible : effectiveScore >= 80;
  const inquiryUnlocked = typeof canSendInquiry === 'boolean' ? canSendInquiry : effectiveScore >= 90;
  const showFullJobSpecs = inquiryUnlocked || hasApplied;

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [onClose]);

  const matchedSkillsSet = new Set(
    (analysis?.matchedRequiredSkills || []).map((s) => s.toLowerCase())
  );

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-8 text-slate-800">
      {/* Full-Page Top Navigation Bar */}
      <div className="bg-white rounded-2xl px-4 sm:px-6 py-3.5 border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <button
          id="close-company-modal-btn"
          type="button"
          onClick={onClose}
          className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold flex items-center gap-2 transition whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Jobs Feed</span>
        </button>

        <div className="text-xs text-slate-500 font-medium flex items-center gap-2 truncate">
          <span>Student Portal</span>
          <span className="text-slate-300">/</span>
          <span className="font-semibold text-slate-900 truncate">{job.companyName} — {job.title}</span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {onOpenSkillGap && (
            <button
              type="button"
              onClick={() => onOpenSkillGap(job)}
              className="px-3 py-2 bg-slate-50 hover:bg-slate-100 text-indigo-700 border border-slate-200 rounded-xl text-xs font-bold flex items-center gap-1.5 transition whitespace-nowrap"
            >
              <Target className="w-3.5 h-3.5" />
              <span>View Skill Gap</span>
            </button>
          )}
          {onOpenRoadmap && (
            <button
              type="button"
              onClick={() => onOpenRoadmap(job)}
              className="px-3 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-xl text-xs font-bold flex items-center gap-1.5 transition whitespace-nowrap"
            >
              <Compass className="w-3.5 h-3.5" />
              <span>Career Roadmap</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Executive Header Card */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-xs space-y-6">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-5 border-b border-slate-100 pb-6">
          <div className="flex items-start gap-4 min-w-0">
            <img
              src={
                job.companyLogo ||
                companyProfile?.companyLogo ||
                `https://ui-avatars.com/api/?name=${encodeURIComponent(job.companyName || 'Company')}&background=4f46e5&color=ffffff&bold=true`
              }
              alt={job.companyName}
              referrerPolicy="no-referrer"
              className="w-16 h-16 rounded-2xl object-cover border border-slate-200 shrink-0 bg-slate-100"
              onError={(e) => {
                (e.target as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${encodeURIComponent(job.companyName || 'C')}&background=4f46e5&color=ffffff&bold=true`;
              }}
            />
            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span className="font-semibold text-indigo-700">{job.companyName}</span>
                <span aria-hidden="true">·</span>
                <span>{companyProfile?.industry || job.department || 'Enterprise Technology'}</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" />
                  {job.location} ({job.locationType || 'Hybrid'})
                </span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                {job.title}
              </h1>

              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 pt-0.5">
                {job.designation && <span>{job.designation}</span>}
                {job.designation && <span aria-hidden="true">·</span>}
                <span>{job.employmentType || 'Full-Time'}</span>
                <span aria-hidden="true">·</span>
                <span>{job.experienceLevel || 'Mid-level'} ({job.minExperienceYears}+ yrs)</span>
                {job.minEducation && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>Min Education: {job.minEducation}</span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Match Eligibility Summary Box */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 min-w-[220px] shrink-0 space-y-2">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-semibold text-slate-600">Your Hybrid Match</span>
              <span
                className={`text-lg font-extrabold font-mono tabular-nums ${
                  effectiveScore >= 90
                    ? 'text-emerald-700'
                    : effectiveScore >= 80
                    ? 'text-blue-700'
                    : 'text-amber-700'
                }`}
              >
                {effectiveScore}%
              </span>
            </div>
            <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
              <div
                className={`h-full transition-all ${
                  effectiveScore >= 90
                    ? 'bg-emerald-600'
                    : effectiveScore >= 80
                    ? 'bg-blue-600'
                    : 'bg-amber-500'
                }`}
                style={{ width: `${Math.min(100, effectiveScore)}%` }}
              />
            </div>
            <div className="text-[11px] font-medium text-slate-600 flex items-center gap-1.5">
              {inquiryUnlocked ? (
                <>
                  <Unlock className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span className="text-emerald-800 font-semibold">Apply &amp; Direct Inquiry Unlocked</span>
                </>
              ) : applyUnlocked ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                  <span className="text-blue-800 font-semibold">Apply Unlocked · Inquiry needs ≥90%</span>
                </>
              ) : (
                <>
                  <Lock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  <span className="text-amber-800 font-semibold">Locked · Need ≥80% Apply / ≥90% Inquiry</span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Overview Metrics Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
            <div className="text-slate-500 text-[11px] font-semibold flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-indigo-600" />
              <span>Company Size</span>
            </div>
            <div className="font-bold text-slate-900 tabular-nums">
              {companyProfile?.companySize || '100-500 employees'}
            </div>
          </div>

          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
            <div className="text-slate-500 text-[11px] font-semibold flex items-center gap-1.5">
              <Briefcase className="w-3.5 h-3.5 text-indigo-600" />
              <span>Experience Required</span>
            </div>
            <div className="font-bold text-slate-900 tabular-nums">
              {job.minExperienceYears}+ years
            </div>
          </div>

          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
            <div className="text-slate-500 text-[11px] font-semibold flex items-center gap-1.5">
              <DollarSign className="w-3.5 h-3.5 text-indigo-600" />
              <span>Compensation Band</span>
            </div>
            <div className="font-bold text-slate-900 tabular-nums">
              {job.salaryRange || 'Competitive'}
            </div>
          </div>

          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
            <div className="text-slate-500 text-[11px] font-semibold flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-indigo-600" />
              <span>Posted Date</span>
            </div>
            <div className="font-bold text-slate-900 tabular-nums">
              {job.postedDate}
            </div>
          </div>
        </div>

        {/* Two-Column Content Body */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left 2 Columns: Role Specs & Company Overview */}
          <div className="lg:col-span-2 space-y-5">
            <div className="space-y-2">
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Building2 className="w-4 h-4 text-indigo-600" />
                <span>About {job.companyName}</span>
              </h2>
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed bg-slate-50 p-4 rounded-xl border border-slate-200">
                {companyProfile?.description ||
                  `${job.companyName} builds high-impact software systems with engineering rigor, collaborative technical teams, and modern cloud practices.`}
              </p>
            </div>

            <div className="space-y-2">
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-indigo-600" />
                <span>Role Summary &amp; Technical Scope</span>
              </h2>
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed bg-slate-50 p-4 rounded-xl border border-slate-200">
                {job.shortSummary || job.description}
              </p>
            </div>

            {/* Progressive Disclosure Field 2: Detailed Guide (Unlocked only at >= 90% or Already Applied) */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-900">
                  Detailed Job Guide, Responsibilities &amp; Perks
                </h2>
                <span className="text-xs font-mono font-semibold text-slate-500">
                  {showFullJobSpecs ? 'Unlocked (≥90% Threshold)' : `Locked (${effectiveScore}% / 90%)`}
                </span>
              </div>

              {showFullJobSpecs ? (
                <div className="p-4 bg-emerald-50/50 border border-emerald-200 rounded-xl text-xs sm:text-sm text-slate-700 whitespace-pre-line leading-relaxed">
                  {job.detailedDescription || job.description}
                </div>
              ) : (
                <div className="p-5 bg-amber-50/70 border border-dashed border-amber-300 rounded-xl space-y-3">
                  <div className="flex items-start gap-2.5 text-xs text-amber-900">
                    <Lock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <div className="font-bold">
                        Progressive Disclosure Protection Active (Need {Math.max(0, 90 - effectiveScore)}% more for Full Guide &amp; Direct Inquiry)
                      </div>
                      <p className="text-amber-800 leading-relaxed">
                        Full team perks, internal hiring details, and Direct Recruiter Inquiry unlock once your Hybrid ATS Match reaches <strong>90% or higher</strong>. Update your skills or follow a Career Roadmap to close your remaining gaps.
                      </p>
                    </div>
                  </div>

                  {onOpenRoadmap && (
                    <button
                      type="button"
                      onClick={() => onOpenRoadmap(job)}
                      className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition"
                    >
                      <Compass className="w-3.5 h-3.5" />
                      <span>Build Roadmap to Unlock 90%+</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Skill Alignment & Qualification Action Panel */}
          <div className="space-y-5">
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3">
              <div className="text-xs font-bold text-slate-900">Required Technical Competencies</div>
              <div className="flex flex-wrap gap-1.5">
                {job.requiredSkills.map((sk) => {
                  const isMatched = matchedSkillsSet.has(sk.toLowerCase());
                  return (
                    <span
                      key={sk}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold border ${
                        isMatched
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : 'bg-white text-slate-700 border-slate-200'
                      }`}
                    >
                      {sk}
                    </span>
                  );
                })}
              </div>

              {job.niceToHaveSkills && job.niceToHaveSkills.length > 0 && (
                <div className="pt-2 border-t border-slate-200 space-y-2">
                  <div className="text-xs font-bold text-slate-800">Preferred / Nice-to-Have</div>
                  <div className="flex flex-wrap gap-1.5">
                    {job.niceToHaveSkills.map((sk) => (
                      <span
                        key={sk}
                        className="px-2.5 py-1 bg-white text-slate-600 border border-slate-200 rounded-lg text-xs font-medium"
                      >
                        {sk}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {analysis?.qualificationCapReason && (
              <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-900 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold">Eligibility Guardrail Triggered</div>
                  <p className="mt-0.5 leading-relaxed">{analysis.qualificationCapReason}</p>
                </div>
              </div>
            )}

            {/* Strict Gated Action Panel */}
            <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
              <div className="text-xs font-bold text-slate-900">Candidate Actions</div>

              {/* 1-Click Apply Action (Strictly >= 80%) */}
              {(onApply || onApplyJob) && (
                hasApplied ? (
                  <div className="w-full py-2.5 px-4 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-xl text-xs font-bold flex items-center justify-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>Application Already Submitted</span>
                  </div>
                ) : applyUnlocked ? (
                  <button
                    type="button"
                    id="company-page-apply-btn"
                    onClick={() => {
                      if (onApplyJob) onApplyJob(job.id);
                      else if (onApply) onApply();
                    }}
                    className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition shadow-xs"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Apply For This Position</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled
                    aria-disabled="true"
                    title="Applications require at least 80% hybrid ATS match score"
                    className="w-full py-2.5 px-4 bg-slate-100 text-slate-500 border border-slate-200 rounded-xl text-xs font-bold flex items-center justify-center gap-2 cursor-not-allowed"
                  >
                    <Lock className="w-4 h-4 text-amber-600" />
                    <span>Apply Locked ({effectiveScore}% / 80% Required)</span>
                  </button>
                )
              )}

              {/* Direct Inquiry Action (Strictly >= 90%) */}
              {onSendInquiry && (
                inquiryUnlocked ? (
                  <button
                    type="button"
                    id="company-page-inquiry-btn"
                    onClick={() => onSendInquiry(job)}
                    className="w-full py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition shadow-xs"
                  >
                    <Send className="w-4 h-4" />
                    <span>Send Direct Recruiter Inquiry</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled
                    aria-disabled="true"
                    title="Direct Recruiter Inquiry unlocks at 90% or higher ATS match score"
                    className="w-full py-2.5 px-4 bg-slate-100 text-slate-500 border border-slate-200 rounded-xl text-xs font-bold flex items-center justify-center gap-2 cursor-not-allowed"
                  >
                    <Lock className="w-4 h-4 text-slate-400" />
                    <span>Inquiry Locked ({effectiveScore}% / 90% Required)</span>
                  </button>
                )
              )}

              {companyProfile?.website && (
                <a
                  href={companyProfile.website}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full py-2 px-4 bg-slate-50 hover:bg-slate-100 text-indigo-700 border border-slate-200 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition"
                >
                  <Globe className="w-3.5 h-3.5" />
                  <span>Visit Company Website</span>
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
