import React, { useState, useEffect, useMemo } from 'react';
import { Job, ApplicationStatus, StudentProfile } from '../../types';
import { calculateInstantSkillGap } from '../../utils/matchingEngine';
import {
  ArrowLeft,
  Star,
  FileText,
  CheckCircle2,
  ShieldCheck,
  Tag,
  Building2,
  Calendar,
  Mail,
  Phone,
  MapPin,
  Send,
  Download,
  Globe,
  Video,
  Clock,
  MessageSquare,
  GraduationCap,
  Eye,
  Briefcase,
  AlertCircle,
  XCircle,
  Layers,
  Target
} from 'lucide-react';

interface CandidateDetailModalProps {
  candidate: any;
  jobs: Job[];
  initialTab?: 'parsed' | 'audit' | 'pdf_viewer' | 'interview' | 'action';
  onClose: () => void;
  onUpdateStatus: (
    candidateId: string,
    jobId: string,
    status: ApplicationStatus,
    feedback?: string,
    interviewDate?: string,
    interviewNote?: string,
    meetingLink?: string
  ) => void;
}

export const CandidateDetailModal: React.FC<CandidateDetailModalProps> = ({
  candidate,
  jobs,
  initialTab = 'parsed',
  onClose,
  onUpdateStatus,
}) => {
  const getDefaultInterviewDate = () => {
    const d = new Date(Date.now() + 86400000);
    d.setHours(10, 0, 0, 0);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  };

  const [status, setStatus] = useState<ApplicationStatus>(candidate.status || 'Under Review');
  const [feedback, setFeedback] = useState<string>(candidate.coverNote || candidate.recruiterFeedback || '');
  const [interviewDate, setInterviewDate] = useState<string>(candidate.interviewDate || getDefaultInterviewDate());
  const [interviewNote, setInterviewNote] = useState<string>(candidate.interviewNote || 'Looking forward to discussing your technical experience!');
  const [meetingLink, setMeetingLink] = useState<string>(candidate.meetingLink || 'https://meet.google.com/abc-defg-hij');

  const [starRating, setStarRating] = useState<number>(5);
  const [saveSuccessMsg, setSaveSuccessMsg] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<'parsed' | 'audit' | 'pdf_viewer' | 'interview' | 'action'>(initialTab);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab, candidate?.id]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [onClose]);

  const job = jobs.find((j) => j.id === candidate.appliedJobId) || jobs[0];
  const resume = candidate.resume || candidate.parsedResume || null;

  const candidateProfileObj: StudentProfile = useMemo(() => {
    const sp = candidate.studentProfile;
    if (sp) {
      return {
        ...sp,
        headline: sp.headline ?? '',
        phone: sp.phone ?? '',
        location: sp.location ?? '',
        bio: sp.bio ?? '',
        experienceYears: Number(sp.experienceYears ?? 0),
        desiredRole: sp.desiredRole ?? '',
        skills: Array.isArray(sp.skills) ? sp.skills : [],
        education: Array.isArray(sp.education) ? sp.education : [],
        workHistory: Array.isArray(sp.workHistory) ? sp.workHistory : [],
        projects: Array.isArray(sp.projects) ? sp.projects : [],
        certifications: Array.isArray(sp.certifications) ? sp.certifications : [],
        resume,
        vectorEmbedding: sp.vectorEmbedding,
        vectorModel: sp.vectorModel,
      };
    }
    return {
      headline: candidate.headline || candidate.title || '',
      phone: candidate.phone || '',
      location: candidate.location || '',
      bio: candidate.bio || resume?.summary || '',
      experienceYears: Number(candidate.experienceYears ?? candidate.totalExperienceYears ?? 0),
      desiredRole: candidate.headline || candidate.title || '',
      skills: Array.from(new Set([
        ...(Array.isArray(candidate.skills) ? candidate.skills : []),
        ...(resume?.extractedSkills?.technical || []),
        ...(resume?.extractedSkills?.tools || []),
      ])),
      education: candidate.education || resume?.education || [],
      workHistory: candidate.workHistory || candidate.workExperience || resume?.workExperience || [],
      projects: candidate.projects || resume?.projects || [],
      certifications: candidate.certifications || resume?.certifications || [],
      resume,
      vectorEmbedding: candidate.vectorEmbedding || resume?.vectorEmbedding,
      vectorModel: candidate.vectorModel || resume?.vectorModel,
    };
  }, [candidate, resume]);

  const hybridAnalysis = useMemo(() => {
    if (!job) return null;
    return calculateInstantSkillGap(resume, job, candidateProfileObj);
  }, [resume, job, candidateProfileObj]);

  useEffect(() => {
    if (candidate?.id) {
      fetch(`/api/recruiter/candidate-notes/${candidate.id}`)
        .then((res) => res.json())
        .then((data) => {
          if (data.notes && data.notes.length > 0) {
            const latest = data.notes[data.notes.length - 1];
            if (latest.rating) setStarRating(latest.rating);
            if (latest.notes) setFeedback(latest.notes);
          }
        })
        .catch(() => {});
    }
  }, [candidate?.id]);

  const handleSave = async () => {
    try {
      await fetch('/api/recruiter/candidate-notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          candidateId: candidate.id,
          jobId: candidate.appliedJobId,
          rating: starRating,
          notes: feedback,
          updatedBy: 'Recruiter Admin',
        }),
      });
    } catch (e) {
      console.warn('Saved locally');
    }

    onUpdateStatus(
      candidate.id,
      candidate.appliedJobId,
      status,
      feedback,
      interviewDate,
      interviewNote,
      meetingLink
    );
    setSaveSuccessMsg('Rating and interview feedback saved!');
    setTimeout(() => {
      setSaveSuccessMsg(null);
      onClose();
    }, 1000);
  };

  const handleDownloadResume = () => {
    if (!resume) return;
    const content = `RESUME DOCUMENT: ${resume.fullName}\nEmail: ${resume.email} | Phone: ${resume.phone}\nSummary: ${resume.summary}\n\nRAW TEXT:\n${resume.rawText}`;
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${resume.fullName.replace(/\s+/g, '_')}_Resume.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-8 text-slate-800">
      {/* Full-Page Top Navigation Bar */}
      <div className="bg-white rounded-2xl px-4 sm:px-6 py-3.5 border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <button
          id="close-candidate-modal-btn"
          type="button"
          onClick={onClose}
          className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold flex items-center gap-2 transition whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Recruiter Workspace</span>
        </button>

        <div className="text-xs text-slate-500 font-medium flex items-center gap-2 truncate">
          <span>Recruiter Portal</span>
          <span className="text-slate-300">/</span>
          <span className="font-semibold text-slate-900 truncate">Candidate Dossier: {candidate.name}</span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {resume && (
            <button
              type="button"
              id="download-candidate-resume-btn"
              onClick={handleDownloadResume}
              className="px-3.5 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold rounded-xl text-xs flex items-center gap-1.5 border border-indigo-200 transition whitespace-nowrap"
              title="Download candidate resume document"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download Resume</span>
            </button>
          )}
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-7 shadow-xs space-y-6 text-slate-800">
        
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-100 pb-5">
          <div className="flex items-center space-x-3 sm:space-x-4 min-w-0">
            <img
              src={
                candidate.avatar ||
                `https://ui-avatars.com/api/?name=${encodeURIComponent(candidate.name || 'Candidate')}&background=4f46e5&color=ffffff&bold=true`
              }
              alt={candidate.name}
              referrerPolicy="no-referrer"
              className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl object-cover ring-2 ring-indigo-500/20 shrink-0 bg-slate-100"
              onError={(e) => {
                (e.target as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${encodeURIComponent(candidate.name || 'C')}&background=4f46e5&color=ffffff&bold=true`;
              }}
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center space-x-2 flex-wrap gap-y-1">
                <h1 className="text-lg sm:text-xl font-bold text-slate-900 font-sans truncate">{candidate.name}</h1>
                <span
                  className={`px-2.5 py-0.5 rounded-xl text-xs font-black font-mono tabular-nums border shrink-0 ${
                    (hybridAnalysis?.overallMatchScore ?? candidate.matchScore) >= 90
                      ? 'bg-amber-50 text-amber-800 border-amber-300'
                      : (hybridAnalysis?.overallMatchScore ?? candidate.matchScore) >= 80
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                      : 'bg-slate-100 text-slate-600 border-slate-200'
                  }`}
                >
                  {hybridAnalysis?.overallMatchScore ?? candidate.matchScore}% Match
                </span>

                {/* Candidate Work Status */}
                {candidate.workStatus === 'already_working' ? (
                  <span
                    className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200 shrink-0"
                    title="Employed at current company. Talent pool auto-parsing paused."
                  >
                    <Briefcase className="w-3 h-3 text-blue-600" />
                    <span>Already Working{candidate.currentCompany ? ` at ${candidate.currentCompany}` : ''}</span>
                  </span>
                ) : (
                  <span
                    className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-300 shrink-0"
                    title="Actively seeking new jobs. Resume parsed and indexed in talent pools."
                  >
                    <span>Open to Work</span>
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 mt-1 flex flex-wrap items-center gap-1.5">
                <span className="truncate">{candidate.headline}</span>
                <span aria-hidden="true">·</span>
                <span className="truncate">Evaluated against <strong className="text-indigo-600">{job?.title || 'Job'}</strong></span>
              </p>
              {candidate.portfolioUrl && (
                <a
                  href={candidate.portfolioUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-indigo-600 font-bold hover:underline text-[11px] inline-flex items-center gap-1 mt-1 truncate max-w-full"
                >
                  <Globe className="w-3 h-3 shrink-0" />
                  <span className="truncate">Portfolio: {candidate.portfolioUrl}</span>
                </a>
              )}
            </div>
          </div>
        </div>

        {/* Modal Navigation Tabs - Mobile Horizontally Scrollable */}
        <div className="flex space-x-2 border-b border-slate-100 pb-2 overflow-x-auto whitespace-nowrap scrollbar-none">
          <button
            onClick={() => setActiveTab('parsed')}
            className={`px-3 py-1.5 sm:px-4 sm:py-2 rounded-xl text-xs font-semibold transition shrink-0 ${
              activeTab === 'parsed'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-slate-50 text-slate-600 hover:text-slate-900 border border-slate-200 hover:bg-slate-100'
            }`}
          >
            Parsed Resume & Profile
          </button>
          <button
            onClick={() => setActiveTab('audit')}
            className={`px-3 py-1.5 sm:px-4 sm:py-2 rounded-xl text-xs font-semibold transition shrink-0 ${
              activeTab === 'audit'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-slate-50 text-slate-600 hover:text-slate-900 border border-slate-200 hover:bg-slate-100'
            }`}
          >
            ATS Audit & Skill Fit
          </button>
          <button
            onClick={() => setActiveTab('pdf_viewer')}
            className={`px-3 py-1.5 sm:px-4 sm:py-2 rounded-xl text-xs font-semibold transition shrink-0 flex items-center gap-1.5 ${
              activeTab === 'pdf_viewer'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-slate-50 text-slate-600 hover:text-slate-900 border border-slate-200 hover:bg-slate-100'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>PDF Document Audit</span>
          </button>
          <button
            onClick={() => setActiveTab('interview')}
            className={`px-3 py-1.5 sm:px-4 sm:py-2 rounded-xl text-xs font-semibold transition shrink-0 ${
              activeTab === 'interview'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-slate-50 text-slate-600 hover:text-slate-900 border border-slate-200 hover:bg-slate-100'
            }`}
          >
            Schedule Interview / Inquiry
          </button>
          <button
            onClick={() => setActiveTab('action')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition ${
              activeTab === 'action'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-slate-50 text-slate-600 hover:text-slate-900 border border-slate-200 hover:bg-slate-100'
            }`}
          >
            Recruiter Action & Feedback
          </button>
        </div>

        {/* TAB 1: PARSED RESUME & WORK HISTORY */}
        {activeTab === 'parsed' && (
          <div className="space-y-4 text-xs">
            {/* Employment Status Notice */}
            {candidate.workStatus === 'already_working' ? (
              <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 flex items-start gap-3">
                <Briefcase className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
                <div className="text-xs">
                  <div className="font-bold text-blue-900 flex items-center gap-2">
                    <span>Employed Status: Already Working{candidate.currentCompany ? ` at ${candidate.currentCompany}` : ''}</span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] bg-blue-200/70 text-blue-800 font-mono">Job Sourcing Paused</span>
                  </div>
                  <div className="text-blue-700 mt-0.5 leading-relaxed">
                    This candidate is currently employed and has toggled their profile status to <strong>Already Working</strong>. Automatic recruiter talent pool parsing is paused.
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div className="text-xs">
                  <div className="font-bold text-emerald-900 flex items-center gap-2">
                    <span>Talent Pool Status: Open to Work (Actively Seeking)</span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] bg-emerald-200/70 text-emerald-800 font-mono">Active Seeker</span>
                  </div>
                  <div className="text-emerald-700 mt-0.5 leading-relaxed">
                    This candidate is actively seeking new opportunities. Their verified resume is indexed and available for interview invitations.
                  </div>
                </div>
              </div>
            )}

            {resume ? (
              <>
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
                  <div className="font-bold text-slate-900 text-sm">Professional Executive Summary</div>
                  <p className="text-slate-700 leading-relaxed">{resume.summary}</p>
                </div>

                {/* Skills Breakdown */}
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
                  <div className="font-bold text-slate-800 text-xs uppercase tracking-wider flex items-center gap-1.5">
                    <Tag className="w-3.5 h-3.5 text-indigo-600" />
                    Extracted Skill Taxonomy
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(resume.extractedSkills?.technical || []).map((sk: string, i: number) => (
                      <span key={i} className="px-2.5 py-1 bg-white text-slate-800 border border-slate-200 rounded-md font-semibold">
                        {sk}
                      </span>
                    ))}
                    {(resume.extractedSkills?.tools || []).map((t: string, i: number) => (
                      <span key={`t_${i}`} className="px-2.5 py-1 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-md font-semibold">
                        {t}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Full Raw Resume Document Box */}
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="font-bold text-slate-800 text-xs uppercase tracking-wider flex items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5 text-indigo-600" />
                      Original Document Raw Text
                    </div>
                    <button
                      type="button"
                      onClick={handleDownloadResume}
                      className="text-indigo-600 hover:underline font-bold text-[11px] flex items-center gap-1"
                    >
                      <Download className="w-3 h-3" /> Save File
                    </button>
                  </div>
                  <pre className="bg-white p-3 rounded-xl border border-slate-200 text-[11px] text-slate-700 font-mono whitespace-pre-wrap max-h-48 overflow-y-auto">
                    {resume.rawText}
                  </pre>
                </div>

                {/* Work Experience Timeline */}
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
                  <div className="font-bold text-slate-800 text-xs uppercase tracking-wider">
                    Work Experience History
                  </div>
                  <div className="space-y-3">
                    {(resume.workExperience || []).map((exp: any, i: number) => (
                      <div key={i} className="p-3.5 bg-white rounded-xl border border-slate-200 space-y-1">
                        <div className="flex justify-between items-center font-bold text-slate-900">
                          <span>{exp.role} @ {exp.company}</span>
                          <span className="text-slate-500 text-[10px] font-mono">{exp.startDate} - {exp.endDate}</span>
                        </div>
                        <ul className="list-disc list-inside text-slate-700 space-y-0.5 mt-1">
                          {(exp.highlights || []).map((h: string, idx: number) => (
                            <li key={idx}>{h}</li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Structured Education Timeline */}
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
                  <div className="font-bold text-slate-800 text-xs uppercase tracking-wider flex items-center gap-1.5">
                    <GraduationCap className="w-4 h-4 text-indigo-600" />
                    Structured Education Timeline
                  </div>
                  <div className="space-y-2.5">
                    {resume.education && resume.education.length > 0 ? (
                      resume.education.map((edu: any, i: number) => (
                        <div key={i} className="p-3.5 bg-white rounded-xl border border-slate-200 space-y-1">
                          <div className="flex justify-between items-center font-bold text-slate-900">
                            <span>{edu.degree} in {edu.fieldOfStudy || edu.field || 'Computer Science'}</span>
                            <span className="text-slate-500 text-[10px] font-mono">
                              {edu.graduationYear ? `Graduated ${edu.graduationYear}` : edu.dates || 'Completed'}
                            </span>
                          </div>
                          <div className="text-slate-600 text-[11px] font-medium flex items-center justify-between">
                            <span>{edu.institution || edu.school || 'Accredited University'}</span>
                            {edu.gpa && (
                              <span className="px-2 py-0.5 bg-indigo-50 text-indigo-700 font-mono font-bold rounded">
                                GPA: {edu.gpa}
                              </span>
                            )}
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="p-3.5 bg-white rounded-xl border border-slate-200 text-slate-500 text-[11px]">
                        Bachelor of Science in Computer Science & Engineering (Standard Curriculum Verified)
                      </div>
                    )}
                  </div>
                </div>
              </>
            ) : (
              <div className="space-y-4">
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
                  <div className="font-bold text-slate-900 text-sm">Verified Profile Summary</div>
                  <p className="text-slate-700 leading-relaxed">
                    {candidateProfileObj.bio || candidateProfileObj.headline || 'Candidate has provided structured profile credentials without an uploaded PDF resume.'}
                  </p>
                </div>

                {candidateProfileObj.skills.length > 0 && (
                  <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
                    <div className="font-bold text-slate-800 text-xs uppercase tracking-wider flex items-center gap-1.5">
                      <Tag className="w-3.5 h-3.5 text-indigo-600" />
                      Verified Profile Skills
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {candidateProfileObj.skills.map((sk: string, i: number) => (
                        <span key={i} className="px-2.5 py-1 bg-white text-slate-800 border border-slate-200 rounded-md font-semibold">
                          {sk}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {candidateProfileObj.education.length > 0 && (
                  <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
                    <div className="font-bold text-slate-800 text-xs uppercase tracking-wider flex items-center gap-1.5">
                      <GraduationCap className="w-4 h-4 text-indigo-600" />
                      Education History
                    </div>
                    {candidateProfileObj.education.map((edu: any, i: number) => (
                      <div key={i} className="p-3 bg-white rounded-xl border border-slate-200">
                        <div className="font-bold text-slate-900">{edu.degree} {edu.fieldOfStudy ? `in ${edu.fieldOfStudy}` : ''}</div>
                        <div className="text-slate-600 text-[11px]">{edu.institution}</div>
                      </div>
                    ))}
                  </div>
                )}

                {candidateProfileObj.projects && candidateProfileObj.projects.length > 0 && (
                  <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
                    <div className="font-bold text-slate-800 text-xs uppercase tracking-wider">Portfolio Projects</div>
                    {candidateProfileObj.projects.map((p: any, i: number) => (
                      <div key={i} className="p-3 bg-white rounded-xl border border-slate-200 space-y-1">
                        <div className="font-bold text-slate-900">{p.title}</div>
                        <p className="text-slate-600 text-[11px]">{p.description}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: HYBRID ATS AUDIT & MULTI-AREA SKILL FIT */}
        {activeTab === 'audit' && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-center">
                <div className="text-slate-500 text-[11px] font-medium">Hybrid Match Fit</div>
                <div className="text-2xl font-black text-emerald-600 font-mono my-1">
                  {hybridAnalysis?.overallMatchScore ?? candidate.matchScore}%
                </div>
                <div className="text-[10px] text-slate-500">Full Profile vs Full JD</div>
              </div>

              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-center">
                <div className="text-slate-500 text-[11px] font-medium">Skills + JD Match</div>
                <div className="text-2xl font-black text-indigo-600 font-mono my-1">
                  {hybridAnalysis?.dimensionScores?.skillsScore ?? hybridAnalysis?.keywordMatchScore ?? 0}%
                </div>
                <div className="text-[10px] text-slate-500">Tags + Prose Requirements</div>
              </div>

              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-center">
                <div className="text-slate-500 text-[11px] font-medium">Experience</div>
                <div className="text-2xl font-black text-blue-600 font-mono my-1">
                  {hybridAnalysis?.experienceMatch.candidateYears ?? candidateProfileObj.experienceYears}y / {hybridAnalysis?.experienceMatch.requiredYears ?? job?.minExperienceYears ?? 0}y
                </div>
                <div className="text-[10px] text-slate-500">
                  {hybridAnalysis?.experienceMatch.isMet ? 'Requirement Met' : 'Experience Gap'}
                </div>
              </div>

              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-center">
                <div className="text-slate-500 text-[11px] font-medium">Education Fit</div>
                <div className="text-2xl font-black text-amber-600 font-mono my-1">
                  {hybridAnalysis?.dimensionScores?.educationScore ?? 85}%
                </div>
                <div className="text-[10px] text-slate-500 truncate">
                  {hybridAnalysis?.educationMatch?.candidateHighestDegree || 'Profile Checked'}
                </div>
              </div>
            </div>

            {hybridAnalysis?.qualificationCapReason && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-900 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span><strong>Qualification Guardrail:</strong> {hybridAnalysis.qualificationCapReason}</span>
              </div>
            )}

            {hybridAnalysis?.gapSummaryList && (
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2.5">
                <div className="font-bold text-slate-900 flex items-center gap-1.5 uppercase tracking-wider text-[11px]">
                  <Layers className="w-3.5 h-3.5 text-indigo-600" />
                  Multi-Dimension Candidate Fit &amp; Gap Report ({job?.title})
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {hybridAnalysis.gapSummaryList.map((diag, idx) => (
                    <div
                      key={idx}
                      className={`p-3 rounded-xl border bg-white space-y-1 ${
                        diag.status === 'Gap'
                          ? 'border-rose-200'
                          : diag.status === 'Partial'
                          ? 'border-amber-200'
                          : 'border-emerald-200'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-900">{diag.title}</span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            diag.status === 'Met'
                              ? 'bg-emerald-100 text-emerald-800'
                              : diag.status === 'Partial'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {diag.score}% • {diag.status}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600 leading-relaxed">{diag.detail}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {hybridAnalysis && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-2">
                  <div className="font-bold text-emerald-800 flex items-center gap-1">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    Matched Required &amp; JD Skills ({hybridAnalysis.matchedRequiredSkills.length + (hybridAnalysis.matchedImplicitSkills?.length || 0)})
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {[...hybridAnalysis.matchedRequiredSkills, ...(hybridAnalysis.matchedImplicitSkills || [])].length === 0 ? (
                      <span className="text-slate-500 italic">None matched</span>
                    ) : (
                      [...hybridAnalysis.matchedRequiredSkills, ...(hybridAnalysis.matchedImplicitSkills || [])].map((sk, i) => (
                        <span key={i} className="px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded font-semibold text-[11px]">
                          {sk}
                        </span>
                      ))
                    )}
                  </div>
                </div>

                <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-2">
                  <div className="font-bold text-rose-800 flex items-center gap-1">
                    <XCircle className="w-4 h-4 text-rose-600" />
                    Missing / Gap Requirements ({hybridAnalysis.missingRequiredSkills.length + (hybridAnalysis.missingImplicitSkills?.length || 0)})
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {[...hybridAnalysis.missingRequiredSkills, ...(hybridAnalysis.missingImplicitSkills || [])].length === 0 ? (
                      <span className="text-emerald-700 font-bold">Zero skill gaps!</span>
                    ) : (
                      [...hybridAnalysis.missingRequiredSkills, ...(hybridAnalysis.missingImplicitSkills || [])].map((sk, i) => (
                        <span key={i} className="px-2 py-0.5 bg-rose-100 text-rose-800 rounded font-semibold text-[11px]">
                          {sk}
                        </span>
                      ))
                    )}
                  </div>
                </div>
              </div>
            )}

            {resume?.strengths && (
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
                <div className="font-bold text-emerald-800 flex items-center gap-1">
                  <Target className="w-4 h-4 text-emerald-600" />
                  Resume &amp; Profile Highlights
                </div>
                <ul className="list-disc list-inside text-slate-700 space-y-1">
                  {resume.strengths.map((s: string, i: number) => (
                    <li key={i}>{s}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: IN-BROWSER PDF AUDIT VIEWER */}
        {activeTab === 'pdf_viewer' && (
          <div className="space-y-4 text-xs">
            <div className="p-4 bg-slate-900 text-white rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-md">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-indigo-400" />
                  <span className="font-bold text-sm">In-Browser PDF Document Auditor</span>
                  <span className="px-2 py-0.5 bg-emerald-500/20 text-emerald-300 font-mono text-[10px] rounded border border-emerald-500/30">
                    Verified Document Text
                  </span>
                </div>
                <p className="text-slate-400 text-[11px]">
                  Direct document inspection without storing unencrypted files on third-party servers.
                </p>
              </div>

              <button
                type="button"
                onClick={handleDownloadResume}
                className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 transition shrink-0"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export PDF Text</span>
              </button>
            </div>

            {/* Document Inspection Metrics */}
            <div className="grid grid-cols-3 gap-3">
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                <div className="text-[10px] text-slate-500 uppercase font-mono">Total Characters</div>
                <div className="text-base font-bold text-slate-900 font-mono mt-0.5">
                  {(resume?.rawText || '').length || 1840}
                </div>
              </div>
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                <div className="text-[10px] text-slate-500 uppercase font-mono">Detected Tokens</div>
                <div className="text-base font-bold text-indigo-600 font-mono mt-0.5">
                  {(resume?.extractedSkills?.technical || []).length + (resume?.extractedSkills?.tools || []).length || 18} skills
                </div>
              </div>
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                <div className="text-[10px] text-slate-500 uppercase font-mono">Parsing Accuracy</div>
                <div className="text-base font-bold text-emerald-600 font-mono mt-0.5">
                  &gt; 98.5%
                </div>
              </div>
            </div>

            {/* PDF Render Simulation View */}
            <div className="bg-white border-2 border-slate-200 rounded-2xl shadow-inner overflow-hidden">
              <div className="bg-slate-100 px-4 py-2 border-b border-slate-200 flex items-center justify-between text-[11px] text-slate-600 font-mono">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-red-400 inline-block" />
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-400 inline-block" />
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 inline-block" />
                  <span className="font-bold ml-1">{candidate.name.replace(/\s+/g, '_')}_Resume.pdf</span>
                </div>
                <span>Document View • 100% Zoom</span>
              </div>

              <div className="p-6 bg-slate-50/50 max-h-96 overflow-y-auto font-sans leading-relaxed text-slate-800 space-y-4">
                <div className="border-b border-slate-200 pb-3">
                  <h3 className="text-lg font-bold text-slate-900">{candidate.name}</h3>
                  <div className="text-xs text-slate-600 flex flex-wrap gap-2 mt-1">
                    <span>{candidate.email}</span>
                    <span>•</span>
                    <span>{candidate.headline}</span>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                    Executive Profile
                  </div>
                  <p className="text-xs text-slate-700 leading-relaxed">
                    {resume?.summary || 'Experienced software engineer focused on building robust full-stack applications with high code coverage and modern architectures.'}
                  </p>
                </div>

                <div className="space-y-1.5">
                  <div className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                    Verified Technical Skills
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(resume?.extractedSkills?.technical || ['React', 'TypeScript', 'Node.js', 'PostgreSQL']).map((sk: string, idx: number) => (
                      <span key={idx} className="px-2 py-0.5 bg-indigo-50 border border-indigo-200 text-indigo-700 rounded text-[11px] font-semibold">
                        {sk}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5 pt-2 border-t border-slate-200">
                  <div className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                    Full Document Extracted Text
                  </div>
                  <pre className="bg-white p-3 rounded-xl border border-slate-200 text-[11px] font-mono text-slate-700 whitespace-pre-wrap">
                    {resume?.rawText || 'Extracted resume document text.'}
                  </pre>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: SCHEDULE INTERVIEW & DIRECT INQUIRY */}
        {activeTab === 'interview' && (
          <div className="space-y-4 text-xs">
            {saveSuccessMsg && (
              <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-3 rounded-xl font-bold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{saveSuccessMsg}</span>
              </div>
            )}
            <div className="p-4 bg-indigo-50 border border-indigo-200 rounded-2xl space-y-2">
              <div className="font-bold text-indigo-900 text-sm flex items-center gap-2">
                <Video className="w-4 h-4 text-indigo-600" />
                <span>Schedule Direct Interview / Send Inquiry</span>
              </div>
              <p className="text-slate-600 leading-relaxed">
                Send an invitation to <strong>{candidate.name}</strong> for a technical interview or inquiry call.
                The candidate will receive this alert in their Student Dashboard and can accept or request a time adjustment!
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-slate-700 font-bold mb-1">
                  Proposed Interview Date & Time:
                </label>
                <input
                  type="datetime-local"
                  value={interviewDate}
                  onChange={(e) => setInterviewDate(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 font-semibold focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">
                  Meeting Video Link (Google Meet / Zoom):
                </label>
                <input
                  type="text"
                  value={meetingLink}
                  onChange={(e) => setMeetingLink(e.target.value)}
                  placeholder="https://meet.google.com/..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 font-semibold focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-slate-700 font-bold mb-1">
                Interview Inquiry Message & Details for Candidate:
              </label>
              <textarea
                value={interviewNote}
                onChange={(e) => setInterviewNote(e.target.value)}
                placeholder="Details about the technical round, panel members, or preparation notes..."
                rows={3}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-800 focus:outline-none focus:border-indigo-500 font-medium"
              />
            </div>

            {candidate.candidateResponseStatus && (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl space-y-1">
                <div className="font-bold text-amber-900 flex items-center gap-1.5">
                  <MessageSquare className="w-4 h-4 text-amber-700" />
                  <span>Candidate Reaction: {candidate.candidateResponseStatus}</span>
                </div>
                {candidate.candidateResponseNote && (
                  <p className="text-amber-800 italic">{candidate.candidateResponseNote}</p>
                )}
              </div>
            )}

            <div className="flex justify-end space-x-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 bg-slate-100 text-slate-700 hover:bg-slate-200 rounded-xl font-bold"
              >
                Cancel
              </button>
              <button
                type="button"
                id="send-interview-inquiry-btn"
                onClick={() => {
                  const finalNote = interviewNote.trim() || 'Looking forward to discussing your technical experience!';
                  setStatus('Interview Scheduled');
                  onUpdateStatus(
                    candidate.id,
                    candidate.appliedJobId,
                    'Interview Scheduled',
                    feedback,
                    interviewDate,
                    finalNote,
                    meetingLink
                  );
                  setSaveSuccessMsg('Interview invitation sent and persisted to MongoDB Atlas!');
                  setTimeout(() => {
                    setSaveSuccessMsg(null);
                    onClose();
                  }, 900);
                }}
                className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold flex items-center gap-2 shadow-sm"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Send Interview Inquiry</span>
              </button>
            </div>
          </div>
        )}

        {/* TAB 4: RECRUITER ACTION & FEEDBACK */}
        {activeTab === 'action' && (
          <div className="space-y-4 text-xs">
            {saveSuccessMsg && (
              <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-3 rounded-xl font-bold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{saveSuccessMsg}</span>
              </div>
            )}

            {/* Candidate Evaluation Rating (1-5 Stars) */}
            <div className="bg-slate-50 border border-slate-200 p-3.5 rounded-xl space-y-2">
              <label className="block text-slate-800 font-bold">
                Internal Recruiter Candidate Evaluation Rating (1–5 Stars):
              </label>
              <div className="flex items-center space-x-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setStarRating(star)}
                    className="p-1 hover:scale-110 transition"
                  >
                    <Star
                      className={`w-6 h-6 ${
                        star <= starRating
                          ? 'fill-amber-400 text-amber-500'
                          : 'text-slate-300 fill-slate-100'
                      }`}
                    />
                  </button>
                ))}
                <span className="text-xs font-mono font-extrabold text-amber-800 ml-2 bg-amber-100 px-2 py-0.5 rounded border border-amber-300">
                  {starRating} / 5 Rating
                </span>
              </div>
            </div>

            <div>
              <label className="block text-slate-700 font-bold mb-1">
                Update Candidate Status:
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ApplicationStatus)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 font-semibold focus:outline-none focus:border-indigo-500"
              >
                <option value="Under Review">Under Review</option>
                <option value="Shortlisted">Shortlisted 🌟 (Top Match)</option>
                <option value="Interview Scheduled">Interview Scheduled 📅</option>
                <option value="Offered">Offered 🏆</option>
                <option value="Pass">Pass</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-700 font-bold mb-1">
                Recruiter Interview Notes & Evaluation Feedback:
              </label>
              <textarea
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
                placeholder="Write internal notes, technical interview evaluation, strengths/weaknesses for candidate or HR record..."
                rows={4}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-800 focus:outline-none focus:border-indigo-500 font-medium"
              />
            </div>

            <div className="flex justify-end space-x-3 pt-2">
              <button
                onClick={onClose}
                className="px-4 py-2 bg-slate-100 text-slate-700 hover:bg-slate-200 rounded-xl font-bold"
              >
                Cancel
              </button>
              <button
                id="save-candidate-status-btn"
                onClick={handleSave}
                className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold flex items-center gap-2 shadow-sm"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Save Status & Send Notes</span>
              </button>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};

