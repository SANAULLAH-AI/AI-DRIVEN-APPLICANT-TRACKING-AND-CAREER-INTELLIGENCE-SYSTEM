import React, { useState, useEffect } from 'react';
import { Job, User } from '../../types';
import {
  Send,
  CheckCircle2,
  Building2,
  Lock,
  Unlock,
  ArrowLeft,
  ShieldCheck,
  Compass
} from 'lucide-react';

interface SendInquiryModalProps {
  isOpen: boolean;
  onClose: () => void;
  job: Job | null;
  user: User;
  matchScore: number;
  onSendInquiry: (jobId: string, inquiryMessage: string) => void;
  onOpenRoadmap?: (job: Job) => void;
}

export const SendInquiryModal: React.FC<SendInquiryModalProps> = ({
  isOpen,
  onClose,
  job,
  user,
  matchScore,
  onSendInquiry,
  onOpenRoadmap,
}) => {
  const [inquiryText, setInquiryText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [sentSuccess, setSentSuccess] = useState(false);

  useEffect(() => {
    if (isOpen) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  if (!isOpen || !job) return null;

  const effectiveScore = Math.max(0, Math.round(matchScore));
  const isInquiryEligible = effectiveScore >= 90;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isInquiryEligible || !inquiryText.trim()) return;

    setIsSubmitting(true);
    setTimeout(() => {
      onSendInquiry(job.id, inquiryText.trim());
      setIsSubmitting(false);
      setSentSuccess(true);
      setTimeout(() => {
        setSentSuccess(false);
        setInquiryText('');
        onClose();
      }, 1200);
    }, 300);
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-8 text-slate-800">
      {/* Full-Page Top Navigation Bar */}
      <div className="bg-white rounded-2xl px-4 sm:px-6 py-3.5 border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onClose}
          className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold flex items-center gap-2 transition whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Jobs Feed</span>
        </button>

        <div className="text-xs text-slate-500 font-medium flex items-center gap-2">
          <span>Student Portal</span>
          <span className="text-slate-300">/</span>
          <span className="font-semibold text-slate-900">Direct Recruiter Inquiry: {job.title}</span>
        </div>
      </div>

      {/* Main Content Workspace */}
      {!isInquiryEligible ? (
        <div className="bg-white border border-amber-200 rounded-2xl p-8 text-center space-y-4 shadow-xs">
          <div className="w-14 h-14 bg-amber-50 border border-amber-200 rounded-2xl flex items-center justify-center mx-auto text-amber-600">
            <Lock className="w-7 h-7" />
          </div>
          <div className="max-w-lg mx-auto space-y-2">
            <h1 className="text-xl font-bold text-slate-900">
              Direct Recruiter Inquiry Locked ({effectiveScore}% Match)
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Direct Recruiter Inquiries for <strong>{job.title}</strong> at <strong>{job.companyName}</strong> require a verified Hybrid ATS Match score of <strong>90% or higher</strong>. You need <strong>{90 - effectiveScore}%</strong> more alignment across skills, experience, or education to unlock direct outreach.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-xl transition"
            >
              Return to Jobs Feed
            </button>
            {onOpenRoadmap && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenRoadmap(job);
                }}
                className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 transition"
              >
                <Compass className="w-4 h-4" />
                <span>Open Career Learning Roadmap</span>
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Context Sidebar */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5 shadow-xs">
            <div className="flex items-start gap-3">
              <div className="w-11 h-11 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 shrink-0">
                <Unlock className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-mono font-bold text-emerald-700 tabular-nums">
                  {effectiveScore}% Match Verified
                </div>
                <h2 className="text-base font-bold text-slate-900 mt-0.5">{job.title}</h2>
                <p className="text-xs text-slate-500">{job.companyName} · {job.location}</p>
              </div>
            </div>

            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2 text-xs">
              <div className="font-bold text-slate-800 flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5 text-indigo-600" />
                <span>Role Context &amp; Expectations</span>
              </div>
              <p className="text-slate-600 leading-relaxed whitespace-pre-line">
                {job.detailedDescription || job.shortSummary || job.description}
              </p>
            </div>

            <div className="p-3.5 bg-emerald-50/70 border border-emerald-200 rounded-xl text-xs text-emerald-900 flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>
                Your candidate profile, ATS compatibility matrix, and verified resume will accompany this inquiry in the recruiter&apos;s Inquiry Center.
              </span>
            </div>
          </div>

          {/* Right Composer Panel */}
          <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-xs">
            {sentSuccess ? (
              <div className="py-16 text-center space-y-3">
                <div className="w-14 h-14 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-7 h-7" />
                </div>
                <h2 className="text-lg font-bold text-slate-900">Inquiry Dispatched Successfully</h2>
                <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto">
                  Your message and verified candidate dossier have been routed directly to the {job.companyName} recruiting team.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="border-b border-slate-100 pb-4">
                  <h1 className="text-xl font-bold text-slate-900">Compose Direct Recruiter Inquiry</h1>
                  <p className="text-xs text-slate-500 mt-1">
                    Sending as <strong className="text-slate-700">{user.name}</strong> ({user.email}) to <strong className="text-slate-700">{job.companyName}</strong> Hiring Team.
                  </p>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-700 flex items-center justify-between">
                    <span>Personalized Introduction &amp; Inquiry Message *</span>
                    <span className="text-[11px] text-slate-400 font-normal">Saved to MongoDB Inbox</span>
                  </label>
                  <textarea
                    rows={8}
                    required
                    value={inquiryText}
                    onChange={(e) => setInquiryText(e.target.value)}
                    placeholder="Hello! I reviewed your role requirements and noticed strong alignment across the core engineering stack and my recent project deliverables. I would love to discuss how I can contribute..."
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs sm:text-sm text-slate-800 focus:outline-none focus:border-indigo-500 font-medium leading-relaxed"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-100">
                  <span className="text-xs text-slate-500 flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    <span>Verified Match ≥90% Progressive Disclosure Clearance</span>
                  </span>

                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={onClose}
                      className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 rounded-xl transition"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={!inquiryText.trim() || isSubmitting}
                      className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-bold rounded-xl flex items-center gap-2 shadow-xs transition"
                    >
                      <Send className="w-4 h-4" />
                      <span>{isSubmitting ? 'Sending...' : 'Send Direct Inquiry'}</span>
                    </button>
                  </div>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
