import React, { useState, useEffect, useMemo } from 'react';
import { User, Job, ParsedResume, JobApplication, SkillGapAnalysis, WorkExperience, Education, NotificationMessage, WorkStatus } from '../../types';
import { ResumeUploader } from './ResumeUploader';
import { SkillGapView } from './SkillGapView';
import { NotificationCenter } from '../common/NotificationCenter';
import { CompanyDetailModal } from '../modals/CompanyDetailModal';
import { BYOAKSettingsModal } from '../modals/BYOAKSettingsModal';
import { PersonalizedRoadmapModal } from '../modals/PersonalizedRoadmapModal';
import { SendInquiryModal } from '../modals/SendInquiryModal';
import { StudentAccountSettings } from './StudentAccountSettings';
import { calculateInstantSkillGap } from '../../utils/matchingEngine';
import {
  Search,
  Filter,
  Briefcase,
  FileText,
  Target,
  CheckCircle2,
  AlertCircle,
  Clock,
  Sparkles,
  Building2,
  MapPin,
  DollarSign,
  Lock,
  Unlock,
  ShieldCheck,
  ArrowUpRight,
  UserCheck,
  Bookmark,
  BookmarkCheck,
  Settings,
  User as UserIcon,
  Phone,
  Eye,
  EyeOff,
  Bell,
  Save,
  HelpCircle,
  Check,
  RefreshCw,
  Plus,
  Trash2,
  Tag,
  GraduationCap,
  Globe,
  Calendar,
  Video,
  Send,
  XCircle,
  MessageSquare,
  SlidersHorizontal,
  Image,
  ExternalLink,
  Upload,
  Camera,
  Mail,
  Key,
  Compass,
  Network
} from 'lucide-react';

interface StudentDashboardProps {
  user: User;
  jobs: Job[];
  applications: JobApplication[];
  onApplyJob: (jobId: string, coverNote: string) => void;
  onUpdateResume: (parsed: ParsedResume) => void;
  onUpdateProfile: (updatedProfile: any) => void;
  onCandidateApplicationResponse?: (
    appId: string,
    status: 'Accepted' | 'Declined' | 'Reschedule Requested' | 'Pending',
    note?: string,
    notifId?: string
  ) => void;
  onWithdrawApplication?: (appId: string) => void;
  onWithdrawAllApplications?: () => void;
  isParsing: boolean;
  setIsParsing: (loading: boolean) => void;
  notifications: NotificationMessage[];
  onMarkAsRead: (id: string) => void;
  onSendReply: (id: string, replyMessage: string) => void;
  onSendNewMessage: (msg: Partial<NotificationMessage>) => void;
  onRefreshNotifications?: () => void;
  activeTab?: 'feed' | 'resume' | 'skillgap' | 'applications' | 'notifications' | 'settings';
  onTabChange?: (tab: 'feed' | 'resume' | 'skillgap' | 'applications' | 'notifications' | 'settings') => void;
}

export const StudentDashboard: React.FC<StudentDashboardProps> = ({
  user,
  jobs,
  applications,
  onApplyJob,
  onUpdateResume,
  onUpdateProfile,
  onCandidateApplicationResponse,
  onWithdrawApplication,
  onWithdrawAllApplications,
  isParsing,
  setIsParsing,
  notifications,
  onMarkAsRead,
  onSendReply,
  onSendNewMessage,
  onRefreshNotifications,
  activeTab: controlledTab,
  onTabChange,
}) => {
  const [activeTab, setActiveTab] = useState<'feed' | 'resume' | 'skillgap' | 'applications' | 'notifications' | 'settings'>(
    controlledTab || 'feed'
  );

  useEffect(() => {
    if (controlledTab) {
      setActiveTab(controlledTab);
    }
  }, [controlledTab]);

  const handleTabSelect = (tab: 'feed' | 'resume' | 'skillgap' | 'applications' | 'notifications' | 'settings') => {
    setActiveTab(tab);
    if (onTabChange) onTabChange(tab);
  };
  const [searchQuery, setSearchQuery] = useState('');
  const [filterEligibleOnly, setFilterEligibleOnly] = useState(false);
  const [filterSavedOnly, setFilterSavedOnly] = useState(false);
  
  // Advanced Filter Controls
  const [dateFilter, setDateFilter] = useState<'all' | '24h' | '7d' | '30d'>('all');
  const [employmentTypeFilter, setEmploymentTypeFilter] = useState<'all' | 'Full-Time' | 'Contract' | 'Remote'>('all');
  const [minMatchScore, setMinMatchScore] = useState<number>(40);

  const [selectedJobForGap, setSelectedJobForGap] = useState<Job | null>(jobs[0] || null);
  const [selectedCompanyJob, setSelectedCompanyJob] = useState<Job | null>(null);
  const [savedJobIds, setSavedJobIds] = useState<string[]>(user.studentProfile?.savedJobIds || []);

  const studentProfile = user.studentProfile || {
    headline: '',
    phone: '',
    location: '',
    bio: '',
    experienceYears: 0,
    desiredRole: '',
    desiredMinSalary: 0,
    skills: [],
    education: [],
    workHistory: [],
    projects: [],
    certifications: [],
    resume: null,
  };
  const currentResume = studentProfile.resume;

  // Candidate Settings Form state
  const [avatarUrl, setAvatarUrl] = useState(user.avatar || '');
  const [portfolioUrl, setPortfolioUrl] = useState(studentProfile.portfolioUrl || '');
  const [headline, setHeadline] = useState(studentProfile.headline || '');
  const [bio, setBio] = useState(studentProfile.bio || '');
  const [desiredRole, setDesiredRole] = useState(studentProfile.desiredRole || '');
  const [location, setLocation] = useState(studentProfile.location || '');
  const [phone, setPhone] = useState(studentProfile.phone || '');
  const [expYears, setExpYears] = useState(studentProfile.experienceYears ?? 0);
  const [desiredMinSalary, setDesiredMinSalary] = useState(studentProfile.desiredMinSalary || 0);
  const [privacyMode, setPrivacyMode] = useState<'public' | 'private'>(studentProfile.privacyMode || 'public');
  const [emailAlerts, setEmailAlerts] = useState<boolean>(studentProfile.emailAlerts ?? true);
  const [workStatus, setWorkStatus] = useState<WorkStatus>(studentProfile.workStatus || 'open_to_work');
  const [currentCompany, setCurrentCompany] = useState<string>(studentProfile.currentCompany || '');
  const [savedSuccessAlert, setSavedSuccessAlert] = useState(false);

  useEffect(() => {
    if (studentProfile.workStatus) {
      setWorkStatus(studentProfile.workStatus);
    }
    if (studentProfile.currentCompany !== undefined) {
      setCurrentCompany(studentProfile.currentCompany);
    }
    if (studentProfile.headline !== undefined) setHeadline(studentProfile.headline);
    if (studentProfile.bio !== undefined) setBio(studentProfile.bio);
    if (studentProfile.desiredRole !== undefined) setDesiredRole(studentProfile.desiredRole);
    if (studentProfile.location !== undefined) setLocation(studentProfile.location);
    if (studentProfile.phone !== undefined) setPhone(studentProfile.phone);
    if (studentProfile.experienceYears !== undefined) setExpYears(studentProfile.experienceYears);
    if (studentProfile.desiredMinSalary !== undefined) setDesiredMinSalary(studentProfile.desiredMinSalary);
    if (studentProfile.portfolioUrl !== undefined) setPortfolioUrl(studentProfile.portfolioUrl);
    if (user.avatar) setAvatarUrl(user.avatar);
  }, [studentProfile, user.avatar]);

  // Candidate Interview Reschedule, Work Status & Withdrawal State
  const [rescheduleNotes, setRescheduleNotes] = useState<Record<string, string>>({});
  const [bannerRescheduleAppId, setBannerRescheduleAppId] = useState<string | null>(null);
  const [appTabRescheduleAppId, setAppTabRescheduleAppId] = useState<string | null>(null);
  const [isEditingWorkCompany, setIsEditingWorkCompany] = useState(false);
  const [workCompanyInput, setWorkCompanyInput] = useState(studentProfile.currentCompany || '');
  const [withdrawingAppId, setWithdrawingAppId] = useState<string | null>(null);

  // Manual Refresh Animation State
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [refreshNotice, setRefreshNotice] = useState<string | null>(null);

  // Progressive Disclosure, BYOAK and Inquiry Modals
  const [isBYOAKOpen, setIsBYOAKOpen] = useState(false);
  const [roadmapJob, setRoadmapJob] = useState<Job | null>(null);
  const [inquiryJob, setInquiryJob] = useState<Job | null>(null);

  // Practice quiz answer tracker
  const [completedQuizzes, setCompletedQuizzes] = useState<Record<string, boolean>>({});

  // INSTANT AUTOMATIC SKILL GAP MATCH CALCULATIONS
  // Re-evaluates whenever resume OR student profile/skills change!
  const activeAnalysisMap = useMemo(() => {
    const map: Record<string, SkillGapAnalysis> = {};
    const effectiveProfile = {
      ...studentProfile,
      headline: user.studentProfile?.headline ?? studentProfile.headline,
      bio: user.studentProfile?.bio ?? studentProfile.bio,
      desiredRole: user.studentProfile?.desiredRole ?? studentProfile.desiredRole,
      location: user.studentProfile?.location ?? studentProfile.location,
      skills: user.studentProfile?.skills ?? studentProfile.skills ?? [],
      experienceYears: Number(user.studentProfile?.experienceYears ?? studentProfile.experienceYears ?? 0),
      workHistory: user.studentProfile?.workHistory ?? studentProfile.workHistory ?? [],
      education: user.studentProfile?.education ?? studentProfile.education ?? [],
      projects: user.studentProfile?.projects ?? studentProfile.projects ?? [],
      certifications: user.studentProfile?.certifications ?? studentProfile.certifications ?? [],
      vectorEmbedding: user.studentProfile?.vectorEmbedding ?? studentProfile.vectorEmbedding,
      vectorModel: user.studentProfile?.vectorModel ?? studentProfile.vectorModel,
    };

    jobs.forEach((job) => {
      map[job.id] = calculateInstantSkillGap(currentResume, job, effectiveProfile);
    });
    return map;
  }, [currentResume, jobs, studentProfile, user]);

  const handleManualRefresh = () => {
    setIsRefreshing(true);
    setRefreshNotice(null);
    setTimeout(() => {
      setIsRefreshing(false);
      setRefreshNotice(`Successfully re-scanned all ${jobs.length} posted jobs against your current profile & resume!`);
      setTimeout(() => setRefreshNotice(null), 4000);
    }, 600);
  };

  // Bookmark / Save Job Handler
  const toggleSaveJob = (jobId: string) => {
    let updated: string[];
    if (savedJobIds.includes(jobId)) {
      updated = savedJobIds.filter((id) => id !== jobId);
    } else {
      updated = [...savedJobIds, jobId];
    }
    setSavedJobIds(updated);
    onUpdateProfile({
      ...studentProfile,
      savedJobIds: updated,
    });
  };

  // Filter jobs safely
  const filteredJobs = jobs.filter((job) => {
    if (!job) return false;
    const q = (searchQuery || '').trim().toLowerCase();
    const jTitle = (job.title || '').toLowerCase();
    const jCompany = (job.companyName || job.department || '').toLowerCase();
    const jDesc = (job.description || '').toLowerCase();
    const skills = job.requiredSkills || [];

    const matchesQuery =
      !q ||
      jTitle.includes(q) ||
      jCompany.includes(q) ||
      skills.some((s) => (s || '').toLowerCase().includes(q)) ||
      jDesc.includes(q);

    const analysis = activeAnalysisMap[job.id];
    const score = analysis ? analysis.overallMatchScore : 0;
    const isEligible = score >= 80;
    const isSaved = savedJobIds.includes(job.id);

    // Dynamic Score Range Threshold (40% - 100%)
    if (score < minMatchScore) return false;

    // Date Posted Filter
    if (dateFilter !== 'all') {
      const postedTime = new Date(job.postedDate).getTime();
      const now = Date.now();
      const diffDays = (now - postedTime) / (1000 * 60 * 60 * 24);
      if (dateFilter === '24h' && diffDays > 1) return false;
      if (dateFilter === '7d' && diffDays > 7) return false;
      if (dateFilter === '30d' && diffDays > 30) return false;
    }

    // Employment / Remote Type Filter
    if (employmentTypeFilter !== 'all') {
      if (employmentTypeFilter === 'Remote' && job.locationType !== 'Remote') return false;
      if (employmentTypeFilter === 'Full-Time' && job.employmentType !== 'Full-Time') return false;
      if (employmentTypeFilter === 'Contract' && job.employmentType !== 'Contract') return false;
    }

    if (filterEligibleOnly && !isEligible) return false;
    if (filterSavedOnly && !isSaved) return false;
    return matchesQuery;
  });

  // Filter applications specifically for the logged-in candidate
  const studentApplications = useMemo(() => {
    return applications.filter((app) => {
      if (!app || !app.id) return false;
      if (app.id === 'app_01' || app.id === 'app_cand_01' || app.id.includes('mock')) return false;
      if (app.candidateId && app.candidateId === user.id) return true;
      if (app.candidateEmail && user.email && app.candidateEmail.toLowerCase() === user.email.toLowerCase()) return true;
      return false;
    });
  }, [applications, user.id, user.email]);

  const appliedJobIds = useMemo(() => new Set(studentApplications.map((a) => a.jobId)), [studentApplications]);

  const isDemoStudent = user.email === 'alex.morgan@email.com' || user.id === 'usr_student_01';
  const studentUnreadCount = useMemo(() => {
    return notifications.filter((n) => {
      if (n.read) return false;
      if (n.recipientRole && n.recipientRole !== 'student') return false;
      if (!n.recipientRole && n.senderRole === 'student') return false;
      if (isDemoStudent) return true;
      return (
        (n.recipientEmail && user.email && n.recipientEmail.toLowerCase() === user.email.toLowerCase()) ||
        (n.candidateId && n.candidateId === user.id) ||
        (n.recipientId && n.recipientId === user.id)
      );
    }).length;
  }, [notifications, user.email, user.id, isDemoStudent]);

  const handleToggleWorkStatus = async (newStatus: WorkStatus, companyName?: string) => {
    setWorkStatus(newStatus);
    const updatedCompany = companyName !== undefined ? companyName : (newStatus === 'open_to_work' ? '' : currentCompany);
    if (companyName !== undefined) {
      setCurrentCompany(companyName);
    }

    const updatedProf = {
      ...(user.studentProfile || {}),
      workStatus: newStatus,
      currentCompany: updatedCompany,
    };

    onUpdateProfile(updatedProf);

    // Sync to MongoDB Atlas
    try {
      await fetch('/api/auth/update-profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user.id,
          email: user.email,
          name: user.name,
          avatar: user.avatar,
          studentProfile: updatedProf,
        }),
      });
    } catch (err) {
      console.warn('Profile updated in active session.');
    }
  };

  const interviewApps = useMemo(() => studentApplications.filter((a) => a.status === 'Interview Scheduled'), [studentApplications]);

  const jobMatchScoresMap = useMemo(() => {
    const map: Record<string, number> = {};
    jobs.forEach((j) => {
      map[j.id] = activeAnalysisMap[j.id]?.overallMatchScore ?? 0;
    });
    return map;
  }, [jobs, activeAnalysisMap]);

  // Full-Page Sub-Screens (Zero Popup Overlays)
  if (isBYOAKOpen) {
    return (
      <BYOAKSettingsModal
        isOpen={true}
        onClose={() => setIsBYOAKOpen(false)}
      />
    );
  }

  if (inquiryJob) {
    return (
      <SendInquiryModal
        isOpen={true}
        onClose={() => setInquiryJob(null)}
        job={inquiryJob}
        user={user}
        matchScore={activeAnalysisMap[inquiryJob.id]?.overallMatchScore ?? 0}
        onOpenRoadmap={(j) => {
          setInquiryJob(null);
          setRoadmapJob(j);
        }}
        onSendInquiry={(jobId, msg) => {
          const score = activeAnalysisMap[jobId]?.overallMatchScore ?? 0;
          if (score < 90) return;
          onSendNewMessage({
            recipientRole: 'recruiter',
            recipientEmail: inquiryJob.recruiterEmail || 'sarah.j@techforge.io',
            recipientId: inquiryJob.recruiterId || 'usr_recruiter_01',
            senderRole: 'student',
            senderName: user.name,
            senderEmail: user.email,
            senderId: user.id,
            senderAvatar: user.avatar,
            subject: `Direct Job Inquiry: ${inquiryJob.title} (${inquiryJob.companyName})`,
            content: msg,
            type: 'INQUIRY',
            jobId,
            jobTitle: inquiryJob.title,
            candidateId: user.id,
            candidateName: user.name,
          });
          setRefreshNotice(`Direct inquiry delivered to ${inquiryJob.companyName} recruiter inbox and saved to MongoDB!`);
          setTimeout(() => setRefreshNotice(null), 4000);
        }}
      />
    );
  }

  if (roadmapJob) {
    return (
      <PersonalizedRoadmapModal
        isOpen={true}
        onClose={() => setRoadmapJob(null)}
        job={roadmapJob}
        user={user}
        analysis={activeAnalysisMap[roadmapJob.id]}
        onOpenBYOAKSettings={() => setIsBYOAKOpen(true)}
      />
    );
  }

  if (selectedCompanyJob) {
    const scoreForCompanyJob = activeAnalysisMap[selectedCompanyJob.id]?.overallMatchScore ?? 0;
    return (
      <CompanyDetailModal
        job={selectedCompanyJob}
        matchScore={scoreForCompanyJob}
        analysis={activeAnalysisMap[selectedCompanyJob.id] || null}
        onClose={() => setSelectedCompanyJob(null)}
        onApplyJob={(jobId) => {
          if ((activeAnalysisMap[jobId]?.overallMatchScore ?? 0) < 80) return;
          onApplyJob(jobId, 'Applied directly after viewing company specifications.');
          setSelectedCompanyJob(null);
        }}
        onSendInquiry={(j) => {
          if ((activeAnalysisMap[j.id]?.overallMatchScore ?? 0) < 90) return;
          setSelectedCompanyJob(null);
          setInquiryJob(j);
        }}
        onOpenSkillGap={(j) => {
          setSelectedJobForGap(j);
          setSelectedCompanyJob(null);
          handleTabSelect('skillgap');
        }}
        onOpenRoadmap={(j) => {
          setSelectedCompanyJob(null);
          setRoadmapJob(j);
        }}
        hasApplied={appliedJobIds.has(selectedCompanyJob.id)}
        isEligible={scoreForCompanyJob >= 80}
        canSendInquiry={scoreForCompanyJob >= 90}
      />
    );
  }

  return (
    <div className="space-y-6">
      
      {/* Top Welcome & Metrics Banner */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center space-x-3 sm:space-x-4">
            <img
              src={user.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name || 'Candidate')}&background=4f46e5&color=ffffff&bold=true`}
              alt={user.name}
              className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl object-cover ring-2 ring-indigo-500/30 shadow-sm shrink-0"
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center space-x-2 flex-wrap gap-y-1">
                <h1 className="text-lg sm:text-xl font-bold text-slate-900 font-sans truncate">{user.name}</h1>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200 shrink-0">
                  Candidate Portal
                </span>
                {interviewApps.length > 0 && (
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-blue-600 text-white animate-pulse shrink-0">
                    🎉 {interviewApps.length} Interview Invitation{interviewApps.length > 1 ? 's' : ''}!
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-600 mt-0.5 truncate">
                {(studentProfile.headline || 'Profile Incomplete — Update in Settings') + (studentProfile.location ? ` • ${studentProfile.location}` : '')}
              </p>
            </div>
          </div>

          {/* Quick Metrics Bar */}
          <div className="grid grid-cols-3 gap-2 sm:gap-3 bg-slate-50 p-2.5 sm:p-3 rounded-xl border border-slate-200">
            <div className="text-center px-1 sm:px-2">
              <div className="text-[10px] text-slate-500 font-medium truncate">ATS Score</div>
              <div className="text-sm sm:text-base font-bold text-emerald-600 font-mono">
                {currentResume ? `${currentResume.atsHealthScore}%` : 'N/A'}
              </div>
            </div>
            <div className="text-center px-1 sm:px-2 border-x border-slate-200">
              <div className="text-[10px] text-slate-500 font-medium truncate">Eligible Jobs</div>
              <div className="text-sm sm:text-base font-bold text-indigo-600 font-mono">
                {Object.values(activeAnalysisMap).filter((a: SkillGapAnalysis) => a.overallMatchScore >= 80).length} / {jobs.length}
              </div>
            </div>
            <div className="text-center px-1 sm:px-2">
              <div className="text-[10px] text-slate-500 font-medium truncate">Applied</div>
              <div className="text-sm sm:text-base font-bold text-blue-600 font-mono">
                {studentApplications.length}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* INTERACTIVE EMPLOYMENT STATUS & TALENT POOL SOURCING CONTROL */}
      <div
        id="student-employment-status-banner"
        className={`p-4 sm:p-5 rounded-2xl border transition-all shadow-sm ${
          workStatus === 'already_working'
            ? 'bg-gradient-to-r from-blue-50/90 via-indigo-50/40 to-slate-50 border-blue-200 text-slate-800'
            : 'bg-gradient-to-r from-emerald-50/90 via-teal-50/40 to-white border-emerald-200 text-slate-800'
        }`}
      >
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3.5">
            <div
              className={`p-2.5 sm:p-3 rounded-2xl shrink-0 ${
                workStatus === 'already_working' ? 'bg-blue-100 text-blue-700' : 'bg-emerald-100 text-emerald-700'
              }`}
            >
              {workStatus === 'already_working' ? (
                <Briefcase className="w-5 h-5 sm:w-6 sm:h-6" />
              ) : (
                <CheckCircle2 className="w-5 h-5 sm:w-6 sm:h-6" />
              )}
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-bold text-sm sm:text-base text-slate-900">
                  {workStatus === 'already_working'
                    ? `Employment Status: Already Working${currentCompany ? ` at ${currentCompany}` : ''}`
                    : 'Job Search Status: Open to Work (Actively Seeking)'}
                </span>
                {workStatus === 'already_working' ? (
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800 border border-blue-200">
                    ⏸️ Talent Pool Parsing Paused
                  </span>
                ) : (
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    Indexed for Recruiter Matching
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-600 mt-1 max-w-2xl leading-relaxed">
                {workStatus === 'already_working'
                  ? 'Since you are already working, your resume and profile are paused from automatic recruiter candidate pools. Recruiter jobs will not parse or shortlist your profile.'
                  : 'Recruiters can see your verified profile in active candidate pools and match your resume for high-tier job shortlists.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
            {workStatus === 'open_to_work' ? (
              isEditingWorkCompany ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleToggleWorkStatus('already_working', workCompanyInput.trim() || 'Current Employer');
                    setIsEditingWorkCompany(false);
                  }}
                  className="flex flex-wrap items-center gap-2 bg-white p-1.5 rounded-xl border border-blue-200 shadow-sm"
                >
                  <input
                    type="text"
                    value={workCompanyInput}
                    onChange={(e) => setWorkCompanyInput(e.target.value)}
                    placeholder="Current employer name..."
                    className="px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:border-blue-500 w-44"
                    autoFocus
                  />
                  <button
                    type="submit"
                    className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg text-xs transition"
                  >
                    Confirm
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsEditingWorkCompany(false)}
                    className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-lg text-xs transition"
                  >
                    Cancel
                  </button>
                </form>
              ) : (
                <button
                  type="button"
                  id="toggle-already-working-btn"
                  onClick={() => {
                    setWorkCompanyInput(currentCompany || '');
                    setIsEditingWorkCompany(true);
                  }}
                  className="px-4 py-2.5 bg-white hover:bg-slate-50 text-slate-700 hover:text-blue-700 font-bold rounded-xl text-xs border border-slate-300 hover:border-blue-300 shadow-sm flex items-center gap-2 transition"
                >
                  <Briefcase className="w-4 h-4 text-blue-600" />
                  <span>Switch to "Already Working"</span>
                </button>
              )
            ) : (
              <button
                type="button"
                id="toggle-open-to-work-btn"
                onClick={() => handleToggleWorkStatus('open_to_work')}
                className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs shadow-sm flex items-center gap-2 transition"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Switch to "Open to Work"</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Prominent Active Interview Invitations Notification Banner */}
      {interviewApps.length > 0 && (
        <div className="bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 text-white p-5 rounded-2xl shadow-md space-y-3">
          <div className="flex items-center justify-between border-b border-white/20 pb-2">
            <div className="flex items-center space-x-2 font-bold text-sm">
              <Video className="w-5 h-5 text-blue-200 animate-bounce" />
              <span>Direct Recruiter Interview Invitations Received ({interviewApps.length})</span>
            </div>
            <button
              onClick={() => setActiveTab('applications')}
              className="text-xs bg-white/20 hover:bg-white/30 text-white px-3 py-1 rounded-lg font-bold transition"
            >
              View All Applications
            </button>
          </div>

          <div className="space-y-3">
            {interviewApps.map((app) => {
              const job = jobs.find((j) => j.id === app.jobId);
              return (
                <div key={app.id} className="bg-white/10 backdrop-blur-md p-4 rounded-xl border border-white/20 text-xs space-y-2">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <div className="font-bold text-sm text-white">{job?.title || 'Job Opening'}</div>
                      <div className="text-blue-100 font-medium">{job?.companyName || 'Recruiter Team'}</div>
                    </div>
                    {app.candidateResponseStatus ? (
                      <span className="px-2.5 py-1 bg-white/20 text-white rounded-md font-bold font-mono text-[10px] self-start sm:self-auto">
                        Response: {app.candidateResponseStatus}
                      </span>
                    ) : (
                      <span className="px-2.5 py-1 bg-amber-400 text-slate-900 rounded-md font-extrabold font-mono text-[10px] self-start sm:self-auto">
                        Action Required: Respond Below
                      </span>
                    )}
                  </div>

                  {app.interviewDate && !isNaN(new Date(app.interviewDate).getTime()) && (
                    <div className="text-blue-50 font-semibold flex items-center gap-1.5">
                      <Calendar className="w-4 h-4 text-blue-200" />
                      <span>Proposed Time: {new Date(app.interviewDate).toLocaleString()}</span>
                    </div>
                  )}

                  {app.meetingLink && (
                    <div className="text-blue-100 font-semibold flex items-center gap-1.5">
                      <Video className="w-4 h-4 text-blue-200" />
                      <span>Meeting Link: </span>
                      <a href={app.meetingLink} target="_blank" rel="noreferrer" className="underline font-bold text-white hover:text-blue-200">
                        {app.meetingLink}
                      </a>
                    </div>
                  )}

                  {app.recruiterFeedback && (
                    <div className="p-2 bg-white/10 rounded-lg text-blue-100 font-sans">
                      <strong>Recruiter Note:</strong> {app.recruiterFeedback}
                    </div>
                  )}

                  <div className="pt-2 border-t border-white/20 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setBannerRescheduleAppId(null);
                          if (onCandidateApplicationResponse) {
                            onCandidateApplicationResponse(app.id, 'Accepted');
                          }
                        }}
                        className="px-3 py-1.5 bg-emerald-500 hover:bg-emerald-600 text-white font-bold rounded-lg flex items-center gap-1 transition"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Accept Interview</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setBannerRescheduleAppId((prev) => (prev === app.id ? null : app.id))
                        }
                        className="px-3 py-1.5 bg-amber-400 hover:bg-amber-500 text-slate-900 font-bold rounded-lg flex items-center gap-1 transition"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>Request Reschedule</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setBannerRescheduleAppId(null);
                          if (onCandidateApplicationResponse) {
                            onCandidateApplicationResponse(app.id, 'Declined');
                          }
                        }}
                        className="px-3 py-1.5 bg-rose-500/80 hover:bg-rose-600 text-white font-bold rounded-lg transition"
                      >
                        <span>Decline</span>
                      </button>
                    </div>

                    {bannerRescheduleAppId === app.id && (
                      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 bg-white/15 p-2.5 rounded-xl border border-white/25">
                        <input
                          type="text"
                          value={rescheduleNotes[app.id] || ''}
                          onChange={(e) =>
                            setRescheduleNotes((prev) => ({ ...prev, [app.id]: e.target.value }))
                          }
                          placeholder="Enter preferred date/time or reschedule note..."
                          className="flex-1 bg-white text-slate-900 placeholder:text-slate-400 rounded-lg px-3 py-1.5 text-xs focus:outline-none"
                        />
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            disabled={!(rescheduleNotes[app.id] || '').trim()}
                            onClick={() => {
                              const note = (rescheduleNotes[app.id] || '').trim();
                              if (note && onCandidateApplicationResponse) {
                                onCandidateApplicationResponse(app.id, 'Reschedule Requested', note);
                                setBannerRescheduleAppId(null);
                              }
                            }}
                            className="px-3 py-1.5 bg-amber-400 hover:bg-amber-500 disabled:opacity-50 text-slate-900 font-bold rounded-lg transition"
                          >
                            Send Request
                          </button>
                          <button
                            type="button"
                            onClick={() => setBannerRescheduleAppId(null)}
                            className="px-2.5 py-1.5 bg-white/20 hover:bg-white/30 text-white font-bold rounded-lg transition"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Main Student Navigation Tabs - Mobile Horizontally Scrollable */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 border-b border-slate-200 pb-3">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0 scrollbar-none w-full sm:w-auto">
          <button
            id="student-tab-feed"
            onClick={() => handleTabSelect('feed')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition whitespace-nowrap shrink-0 ${
              activeTab === 'feed'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Briefcase className="w-4 h-4" />
            <span>Jobs Feed ({jobs.length})</span>
          </button>

          <button
            id="student-tab-resume"
            onClick={() => handleTabSelect('resume')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition whitespace-nowrap shrink-0 ${
              activeTab === 'resume'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>My Resume & ATS Audit</span>
          </button>

          <button
            id="student-tab-skillgap"
            onClick={() => handleTabSelect('skillgap')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition whitespace-nowrap shrink-0 ${
              activeTab === 'skillgap'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Target className="w-4 h-4" />
            <span>Skill Gap Analyzer</span>
          </button>

          <button
            id="student-tab-applications"
            onClick={() => handleTabSelect('applications')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition whitespace-nowrap shrink-0 ${
              activeTab === 'applications'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>Applications ({studentApplications.length})</span>
          </button>

          <button
            id="student-tab-notifications"
            onClick={() => handleTabSelect('notifications')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition whitespace-nowrap shrink-0 ${
              activeTab === 'notifications'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Mail className="w-4 h-4" />
            <span>Inquiries & Notifications</span>
            {studentUnreadCount > 0 && (
              <span className="ml-1 px-1.5 py-0.2 rounded-full text-[10px] font-extrabold bg-rose-500 text-white animate-pulse">
                {studentUnreadCount}
              </span>
            )}
          </button>

          <button
            id="student-tab-settings"
            onClick={() => handleTabSelect('settings')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition whitespace-nowrap shrink-0 ${
              activeTab === 'settings'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Settings className="w-4 h-4" />
            <span>Account Settings</span>
          </button>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          {/* BYOAK Local Storage Key Management Button */}
          <button
            type="button"
            id="student-byoak-btn"
            onClick={() => setIsBYOAKOpen(true)}
            className="px-3.5 py-2 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition shadow-sm shrink-0 w-full sm:w-auto"
            title="Manage optional personal API keys for career roadmaps"
          >
            <Key className="w-3.5 h-3.5 text-amber-600" />
            <span>BYOAK API Keys</span>
          </button>

          {/* Dashboard Manual Refresh Button */}
          <button
            type="button"
            id="student-refresh-ats-btn"
            onClick={handleManualRefresh}
            disabled={isRefreshing}
            className="px-3.5 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition shadow-sm shrink-0 w-full sm:w-auto"
            title="Force ATS engine re-scan against all active job postings"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-indigo-600' : ''}`} />
            <span>Refresh ATS Analysis</span>
          </button>
        </div>
      </div>

      {refreshNotice && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-bold rounded-2xl flex items-center justify-between gap-2 animate-fade-in">
          <div className="flex items-center space-x-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>{refreshNotice}</span>
          </div>
          <span className="text-[10px] text-emerald-700 font-mono uppercase">Live Match Engine Synced</span>
        </div>
      )}

      {/* TAB 1: JOBS & MATCH FEED */}
      {activeTab === 'feed' && (
        <div className="space-y-4">
          
          {/* Welcome Onboarding Helper for Fresh / New Signups with no resume or skills */}
          {(!currentResume && (user.studentProfile?.skills?.length || 0) === 0) && (
            <div className="p-4 sm:p-5 bg-gradient-to-r from-indigo-50 via-white to-purple-50 border border-indigo-200 rounded-2xl shadow-xs space-y-3 animate-fade-in">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center space-x-3">
                  <div className="p-2.5 bg-indigo-600 text-white rounded-xl shadow-xs shrink-0">
                    <Sparkles className="w-5 h-5 text-indigo-200" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      Welcome to your ATS Job Feed, {user.name}!
                    </h3>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Upload your resume in the <strong>My Resume</strong> tab or add your skills and academic degrees in <strong>Account Settings</strong> to unlock instant semantic ATS match scores across all active jobs.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleTabSelect('resume')}
                    className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition shadow-xs"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>Upload Resume</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleTabSelect('settings')}
                    className="px-3.5 py-2 bg-white hover:bg-slate-50 text-indigo-700 border border-indigo-200 rounded-xl text-xs font-bold flex items-center gap-1.5 transition"
                  >
                    <Settings className="w-3.5 h-3.5" />
                    <span>Complete Profile</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Search & Filter Bar */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
            <div className="flex flex-col lg:flex-row items-center justify-between gap-3">
              <div className="relative w-full lg:w-96">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="text"
                  placeholder="Search job title, required skills, company..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 font-medium"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto justify-end text-xs">
                {/* Date Posted Filter */}
                <select
                  id="filter-date-posted"
                  value={dateFilter}
                  onChange={(e) => setDateFilter(e.target.value as any)}
                  className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 focus:outline-none focus:border-indigo-500"
                >
                  <option value="all">All Upload/Posted Dates</option>
                  <option value="24h">Past 24 Hours</option>
                  <option value="7d">Past 7 Days</option>
                  <option value="30d">Past 30 Days</option>
                </select>

                {/* Job Type / Remote Filter */}
                <select
                  id="filter-employment-type"
                  value={employmentTypeFilter}
                  onChange={(e) => setEmploymentTypeFilter(e.target.value as any)}
                  className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 focus:outline-none focus:border-indigo-500"
                >
                  <option value="all">All Employment Types</option>
                  <option value="Full-Time">Full-Time Only</option>
                  <option value="Contract">Contract Only</option>
                  <option value="Remote">Remote Only</option>
                </select>

                {/* Saved Jobs Pill */}
                <label className="flex items-center space-x-1.5 text-xs text-slate-700 cursor-pointer bg-slate-50 px-3 py-2 rounded-xl border border-slate-200 font-bold">
                  <input
                    type="checkbox"
                    checked={filterSavedOnly}
                    onChange={(e) => setFilterSavedOnly(e.target.checked)}
                    className="rounded text-amber-600 focus:ring-0"
                  />
                  <Bookmark className="w-3.5 h-3.5 text-amber-500 fill-amber-500 shrink-0" />
                  <span>Saved ({savedJobIds.length})</span>
                </label>
              </div>
            </div>

            {/* Dynamic ATS Match Score Range Slider */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-100 text-xs">
              <div className="flex items-center space-x-3 w-full sm:w-auto">
                <div className="flex items-center space-x-1.5 font-bold text-slate-800 shrink-0">
                  <SlidersHorizontal className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Match Score Range:</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={minMatchScore}
                  onChange={(e) => setMinMatchScore(Number(e.target.value))}
                  className="w-36 sm:w-48 accent-indigo-600 cursor-pointer"
                />
                <span className="px-2.5 py-0.5 bg-indigo-50 text-indigo-800 border border-indigo-200 font-mono font-bold rounded-lg shrink-0">
                  ≥ {minMatchScore}% Match
                </span>
              </div>

              <div className="text-slate-500 text-[11px] font-medium">
                Showing <strong>{filteredJobs.length}</strong> of {jobs.length} jobs matching ATS criteria
              </div>
            </div>
          </div>

          {/* Job Listings Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredJobs.length === 0 ? (
              <div className="col-span-2 p-8 text-center bg-white rounded-2xl border border-slate-200 space-y-3">
                <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center mx-auto text-slate-400">
                  <Search className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <h4 className="text-sm font-bold text-slate-800">No Jobs Match Current Threshold ({minMatchScore}%)</h4>
                  <p className="text-xs text-slate-500 max-w-md mx-auto">
                    Try lowering your ATS Match Score slider, clearing search terms, or completing your profile skills to unlock top rankings.
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setMinMatchScore(0);
                      setSearchQuery('');
                      setDateFilter('all');
                      setEmploymentTypeFilter('all');
                      setFilterEligibleOnly(false);
                      setFilterSavedOnly(false);
                    }}
                    className="px-4 py-2 bg-slate-900 hover:bg-black text-white rounded-xl text-xs font-bold transition shadow-xs"
                  >
                    View All {jobs.length} Active Jobs (Reset Filters)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleTabSelect('settings')}
                    className="px-4 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-xl text-xs font-bold transition"
                  >
                    Complete Profile Skills
                  </button>
                </div>
              </div>
            ) : (
              filteredJobs.map((job) => {
                const analysis = activeAnalysisMap[job.id];
                const score = analysis ? analysis.overallMatchScore : 0;
                const isEligible = score >= 80;
                const isHighMatch = score >= 90;
                const hasApplied = appliedJobIds.has(job.id);
                const isSaved = savedJobIds.includes(job.id);

                return (
                  <div
                    key={job.id}
                    className={`bg-white border rounded-2xl p-5 space-y-4 transition-all hover:shadow-md flex flex-col justify-between ${
                      isHighMatch
                        ? 'border-emerald-400 ring-2 ring-emerald-400/30'
                        : isEligible
                        ? 'border-emerald-300 ring-1 ring-emerald-400/30'
                        : 'border-slate-200'
                    }`}
                  >
                    <div>
                      {/* Top Row: Company Logo, Title, Bookmark, Score Badge */}
                      <div className="flex items-start justify-between gap-3 mb-2">
                        <div className="flex items-center space-x-3">
                          <img
                            src={job.companyLogo}
                            alt={job.companyName}
                            onClick={() => setSelectedCompanyJob(job)}
                            className="w-10 h-10 rounded-xl object-cover border border-slate-200 cursor-pointer hover:opacity-80 transition"
                            title="Click to view company profile & culture"
                          />
                          <div>
                            <div className="flex items-center space-x-2">
                              <h3
                                onClick={() => setSelectedCompanyJob(job)}
                                className="font-bold text-slate-900 text-base leading-snug hover:text-indigo-600 cursor-pointer transition"
                              >
                                {job.title}
                              </h3>
                              <button
                                type="button"
                                id={`bookmark-job-btn-${job.id}`}
                                onClick={() => toggleSaveJob(job.id)}
                                className="text-slate-400 hover:text-amber-500 transition"
                                title={isSaved ? 'Remove from Saved Jobs' : 'Save Job Bookmark'}
                              >
                                {isSaved ? (
                                  <BookmarkCheck className="w-4 h-4 text-amber-500 fill-amber-500" />
                                ) : (
                                  <Bookmark className="w-4 h-4" />
                                )}
                              </button>
                            </div>
                            <button
                              type="button"
                              onClick={() => setSelectedCompanyJob(job)}
                              className="text-xs text-slate-500 hover:text-indigo-600 hover:underline text-left font-medium flex items-center gap-1"
                            >
                              <Building2 className="w-3 h-3 text-slate-400" />
                              <span>{job.companyName}</span>
                              <span>•</span>
                              <span>{job.location}</span>
                            </button>
                          </div>
                        </div>

                        {/* Match Score Badge */}
                        <div className="text-right shrink-0">
                          <div
                            className={`px-3 py-1 rounded-xl font-mono text-xs font-bold border flex items-center gap-1 ${
                              score >= 90
                                ? 'bg-emerald-100 text-emerald-900 border-emerald-400'
                                : score >= 80
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                                : score >= 60
                                ? 'bg-amber-50 text-amber-800 border-amber-300'
                                : 'bg-slate-100 text-slate-600 border-slate-200'
                            }`}
                          >
                            <Target className="w-3 h-3" />
                            <span>{score}% Match</span>
                          </div>
                          <div className="text-[10px] text-slate-500 mt-1 flex items-center justify-end gap-1">
                            <span>{isHighMatch ? 'High Fit (Unlocked)' : isEligible ? 'Eligible' : '<80% Gap'}</span>
                            {analysis?.matchingDataSource === 'profile_verified' && (
                              <span className="px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-800 text-[9px] font-bold" title="Calculated using verified student profile fields">Profile</span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Designation & Education metadata tags */}
                      <div className="flex flex-wrap items-center gap-1.5 mb-2">
                        {job.designation && (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                            {job.designation}
                          </span>
                        )}
                        {job.minEducation && (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200 flex items-center gap-0.5">
                            <GraduationCap className="w-2.5 h-2.5" />
                            {job.minEducation}
                          </span>
                        )}
                        <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-slate-50 text-slate-600 border border-slate-200">
                          {job.experienceLevel || 'Mid-level'} • {job.minExperienceYears}+ yrs
                        </span>
                      </div>

                      {/* Progressive Disclosure: Field 2 Unlocked vs Concealed */}
                      {isHighMatch ? (
                        <div className="p-3 bg-emerald-50/70 border border-emerald-200 rounded-xl space-y-1.5 my-2">
                          <div className="flex items-center justify-between text-[11px] font-bold text-emerald-900">
                            <span className="flex items-center gap-1">
                              <Unlock className="w-3.5 h-3.5 text-emerald-600" />
                              Field 2 Unlocked: Full Company Culture & Specs
                            </span>
                            <span className="px-2 py-0.5 rounded bg-emerald-200/60 text-emerald-800 text-[9px] font-mono">
                              &gt;=90% Progressive Threshold
                            </span>
                          </div>
                          <p className="text-xs text-slate-700 whitespace-pre-line leading-relaxed">
                            {job.detailedDescription || job.description}
                          </p>
                        </div>
                      ) : (
                        <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2 my-2">
                          <p className="text-xs text-slate-700 leading-relaxed line-clamp-2">
                            {job.shortSummary || job.description}
                          </p>
                          <div className="p-2.5 bg-amber-50/80 border border-dashed border-amber-300 rounded-lg flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
                            <div className="flex items-center space-x-1.5 text-[11px] text-amber-900 font-medium">
                              <Lock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                              <span>Field 2 (Culture & Perks) locked ({score}% / 90% threshold)</span>
                            </div>
                            <button
                              type="button"
                              onClick={() => setRoadmapJob(job)}
                              className="px-2.5 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-[10px] font-bold flex items-center gap-1 transition shrink-0 shadow-sm"
                            >
                              <Compass className="w-3 h-3" />
                              <span>Personalized Learning Roadmap</span>
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Skills pills */}
                      <div className="flex flex-wrap gap-1.5 my-3">
                        {job.requiredSkills.map((sk, i) => {
                          const isMatched = analysis?.matchedRequiredSkills.includes(sk);
                          return (
                            <span
                              key={i}
                              className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                                isMatched
                                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                                  : 'bg-slate-100 text-slate-600 border border-slate-200'
                              }`}
                            >
                              {sk}
                            </span>
                          );
                        })}
                      </div>
                    </div>

                    {/* Actions Row */}
                    <div className="flex flex-wrap items-center justify-between border-t border-slate-100 pt-3 text-xs gap-2">
                      <span className="text-slate-600 font-mono font-semibold">{job.salaryRange}</span>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          id={`view-company-modal-btn-${job.id}`}
                          onClick={() => setSelectedCompanyJob(job)}
                          className="px-2.5 py-1.5 bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg font-semibold flex items-center gap-1 transition"
                          title="View Company Culture, Specs, and Description"
                        >
                          <Building2 className="w-3.5 h-3.5 text-indigo-600" />
                          <span className="hidden sm:inline">Company Info</span>
                        </button>

                        <button
                          id={`view-skill-gap-btn-${job.id}`}
                          onClick={() => {
                            setSelectedJobForGap(job);
                            setActiveTab('skillgap');
                          }}
                          className="px-2.5 py-1.5 bg-slate-50 hover:bg-slate-100 text-indigo-700 border border-slate-200 rounded-lg font-semibold flex items-center gap-1 transition"
                          title="View ATS Skill Gap breakdown"
                        >
                          <Target className="w-3.5 h-3.5" />
                          <span>Skill Gap</span>
                        </button>

                        {/* Dedicated Career Mindmap & Roadmap button for every job */}
                        <button
                          type="button"
                          id={`roadmap-mindmap-btn-${job.id}`}
                          onClick={() => setRoadmapJob(job)}
                          className="px-2.5 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-lg font-bold flex items-center gap-1 transition"
                          title="Build AI Career Mindmap & Learning Roadmap (BYOAK)"
                        >
                          <Network className="w-3.5 h-3.5 text-indigo-600" />
                          <span>Roadmap</span>
                        </button>

                        {/* Send Inquiry Engagement Button (Active only if high match >= 90%) */}
                        {isHighMatch ? (
                          <button
                            type="button"
                            onClick={() => setInquiryJob(job)}
                            className="px-2.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg flex items-center gap-1 shadow-sm transition"
                            title="Send direct recruiter inquiry"
                          >
                            <Send className="w-3.5 h-3.5" />
                            <span>Inquiry</span>
                          </button>
                        ) : (
                          <span
                            title="Inquiry locked until candidate reaches 90% match"
                            className="px-2 py-1.5 bg-slate-100 text-slate-400 border border-slate-200 rounded-lg flex items-center gap-1 cursor-not-allowed text-[11px] font-bold"
                          >
                            <Lock className="w-3 h-3 text-slate-400" />
                            <span className="hidden sm:inline">Inquiry</span>
                          </span>
                        )}

                        {hasApplied ? (
                          <span className="px-3 py-1.5 bg-emerald-100 text-emerald-800 font-bold rounded-lg flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Applied
                          </span>
                        ) : isEligible ? (
                          <button
                            id={`quick-apply-btn-${job.id}`}
                            onClick={() => onApplyJob(job.id, 'Standard candidate application submission.')}
                            className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg flex items-center gap-1 shadow-sm transition"
                          >
                            <span>Apply Now</span>
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          </button>
                        ) : (
                          <div className="flex items-center gap-1.5">
                            <span
                              title="Requires at least 80% match score to submit application"
                              className="px-2.5 py-1.5 bg-amber-50 text-amber-800 border border-amber-200 rounded-lg flex items-center gap-1 text-[11px] font-bold"
                            >
                              <Lock className="w-3 h-3 text-amber-600" />
                              <span>Locked (&lt;80%)</span>
                            </span>

                            <button
                              type="button"
                              id={`unlock-roadmap-btn-${job.id}`}
                              onClick={() => setRoadmapJob(job)}
                              className="px-3 py-1.5 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white text-xs font-bold rounded-lg flex items-center gap-1.5 shadow-sm transition group"
                              title="Build AI Career Mindmap & Learning Roadmap to unlock this job"
                            >
                              <Sparkles className="w-3.5 h-3.5 text-amber-300 group-hover:rotate-12 transition-transform" />
                              <span>Build Roadmap</span>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* TAB 2: MY RESUME & ATS AUDIT */}
      {activeTab === 'resume' && (
        <ResumeUploader
          currentResume={currentResume}
          onResumeParsed={onUpdateResume}
          isParsing={isParsing}
          setIsParsing={setIsParsing}
          userId={user.id}
          userEmail={user.email}
          userName={user.name}
        />
      )}

      {/* TAB 3: SKILL GAP ANALYZER */}
      {activeTab === 'skillgap' && selectedJobForGap && (
        <div className="space-y-4">
          
          {/* Job Selection Switcher */}
          <div className="flex items-center space-x-3 bg-white p-3 rounded-xl border border-slate-200 overflow-x-auto shadow-sm">
            <span className="text-xs text-slate-600 shrink-0 font-bold">Select Job To Analyze:</span>
            {jobs.map((j) => (
              <button
                key={j.id}
                id={`select-gap-job-${j.id}`}
                onClick={() => setSelectedJobForGap(j)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold shrink-0 transition ${
                  selectedJobForGap.id === j.id
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-50 text-slate-600 hover:text-slate-900 border border-slate-200'
                }`}
              >
                {j.title}
              </button>
            ))}
          </div>

          <SkillGapView
            job={selectedJobForGap}
            resume={currentResume}
            analysis={activeAnalysisMap[selectedJobForGap.id] || null}
            onApplyClick={() => onApplyJob(selectedJobForGap.id, 'Standard candidate application.')}
            hasApplied={appliedJobIds.has(selectedJobForGap.id)}
            onOpenRoadmap={(j) => setRoadmapJob(j)}
          />
        </div>
      )}

      {/* TAB 4: MY APPLICATIONS */}
      {activeTab === 'applications' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900 font-sans flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                <span>Applied Jobs &amp; Application Status Tracker</span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Track your active job submissions, match scores, recruiter decisions, and interview invitations.
              </p>
            </div>
            <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                Total Submissions: {studentApplications.length}
              </span>
              {studentApplications.length > 0 && onWithdrawAllApplications && (
                <button
                  type="button"
                  onClick={onWithdrawAllApplications}
                  className="px-3 py-1 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 transition"
                  title="Withdraw all your applications"
                >
                  Withdraw All ({studentApplications.length})
                </button>
              )}
            </div>
          </div>

          {studentApplications.length === 0 ? (
            <div className="p-8 text-center bg-slate-50 border border-dashed border-slate-300 rounded-2xl space-y-3">
              <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center mx-auto shadow-xs text-slate-400">
                <CheckCircle2 className="w-6 h-6 text-indigo-500" />
              </div>
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-slate-800">No Job Applications Submitted Yet</h3>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  You haven&apos;t applied to any job requisitions yet. Check the Jobs Feed for eligible positions (≥80% ATS match score) and submit your 1-click application!
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleTabSelect('feed')}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 shadow-xs transition"
              >
                <Briefcase className="w-4 h-4" />
                <span>Browse Active Jobs Feed</span>
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {studentApplications.map((app) => {
                const job = jobs.find((j) => j.id === app.jobId);
                const title = job?.title || app.jobTitle || 'Engineering Position';
                const companyName = job?.companyName || app.companyName || 'Hiring Enterprise';
                const department = job?.department || 'Software Engineering';

                return (
                  <div
                    key={app.id}
                    className="p-5 bg-slate-50 rounded-2xl border border-slate-200 space-y-3"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-3">
                      <div>
                        <div className="flex items-center space-x-2">
                          <h3 className="font-bold text-slate-900 text-sm">{title}</h3>
                          {job && (
                            <button
                              type="button"
                              onClick={() => setSelectedCompanyJob(job)}
                              className="text-xs text-indigo-600 hover:underline font-semibold"
                            >
                              View Specs
                            </button>
                          )}
                        </div>
                        <p className="text-xs text-slate-500">
                          {companyName} • {department} • Applied on {new Date(app.appliedAt).toLocaleDateString()}
                        </p>
                      </div>

                      <div className="flex items-center space-x-3 shrink-0">
                        <div className="text-right">
                          <div className="text-[10px] text-slate-500 font-medium">ATS Match Score</div>
                          <div className="text-sm font-bold text-emerald-600 font-mono">
                            {app.matchScoreAtApplication}%
                          </div>
                        </div>

                        <span
                          className={`px-3 py-1 rounded-full text-xs font-bold ${
                            app.status === 'Shortlisted'
                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                              : app.status === 'Interview Scheduled'
                              ? 'bg-blue-100 text-blue-800 border border-blue-300'
                              : app.status === 'Offered'
                              ? 'bg-purple-100 text-purple-800 border border-purple-300'
                              : 'bg-slate-200 text-slate-700'
                          }`}
                        >
                          {app.status}
                        </span>

                        {onWithdrawApplication && (
                          withdrawingAppId === app.id ? (
                            <div className="flex items-center gap-1 bg-rose-50 border border-rose-200 p-1 rounded-lg">
                              <span className="text-[10px] text-rose-700 font-bold px-1">Withdraw?</span>
                              <button
                                type="button"
                                onClick={() => {
                                  onWithdrawApplication(app.id);
                                  setWithdrawingAppId(null);
                                }}
                                className="px-2 py-0.5 bg-rose-600 text-white rounded text-[10px] font-bold hover:bg-rose-700"
                              >
                                Yes
                              </button>
                              <button
                                type="button"
                                onClick={() => setWithdrawingAppId(null)}
                                className="px-2 py-0.5 bg-white text-slate-700 border border-slate-200 rounded text-[10px] font-bold hover:bg-slate-50"
                              >
                                No
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setWithdrawingAppId(app.id)}
                              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                              title="Withdraw Application"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )
                        )}
                      </div>
                    </div>

                    {app.recruiterFeedback && (
                      <div className="text-xs text-slate-700 bg-white p-3 rounded-xl border border-slate-200">
                        <span className="font-bold text-indigo-700">Recruiter Feedback:</span> {app.recruiterFeedback}
                      </div>
                    )}

                    {/* Interview Invitation Panel */}
                    {app.status === 'Interview Scheduled' && (
                      <div className="p-4 bg-blue-50/80 border border-blue-200 rounded-xl space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-2 text-blue-900 font-bold text-xs">
                            <Calendar className="w-4 h-4 text-blue-600" />
                            <span>Interview Scheduled by Recruiter</span>
                          </div>
                          {app.candidateResponseStatus && (
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase font-mono ${
                                app.candidateResponseStatus === 'Accepted'
                                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                  : app.candidateResponseStatus === 'Reschedule Requested'
                                  ? 'bg-amber-100 text-amber-800 border border-amber-300'
                                  : 'bg-rose-100 text-rose-800 border border-rose-300'
                              }`}
                            >
                              My Response: {app.candidateResponseStatus}
                            </span>
                          )}
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                          {app.interviewDate && !isNaN(new Date(app.interviewDate).getTime()) && (
                            <div className="p-2.5 bg-white rounded-lg border border-blue-100 font-semibold text-slate-800">
                              <span className="text-slate-500 font-medium block text-[10px]">Date & Time:</span>
                              {new Date(app.interviewDate).toLocaleString()}
                            </div>
                          )}
                          {app.meetingLink && (
                            <div className="p-2.5 bg-white rounded-lg border border-blue-100 font-semibold text-slate-800">
                              <span className="text-slate-500 font-medium block text-[10px]">Video Link:</span>
                              <a
                                href={app.meetingLink}
                                target="_blank"
                                rel="noreferrer"
                                className="text-indigo-600 hover:underline flex items-center gap-1"
                              >
                                <Video className="w-3.5 h-3.5 text-indigo-600" />
                                <span>{app.meetingLink}</span>
                              </a>
                            </div>
                          )}
                        </div>

                        {app.interviewNote && (
                          <div className="text-xs text-blue-900 bg-white p-2.5 rounded-lg border border-blue-100">
                            <strong>Recruiter Note:</strong> {app.interviewNote}
                          </div>
                        )}

                        {/* Candidate Action Buttons */}
                        <div className="pt-2 border-t border-blue-200/60 space-y-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="text-[11px] text-slate-600 font-medium">
                              Please respond to confirm your availability:
                            </div>

                            <div className="flex flex-wrap items-center gap-2 text-xs">
                              <button
                                type="button"
                                onClick={() => {
                                  setAppTabRescheduleAppId(null);
                                  if (onCandidateApplicationResponse) {
                                    onCandidateApplicationResponse(app.id, 'Accepted');
                                  }
                                }}
                                className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg flex items-center gap-1 shadow-sm transition"
                              >
                                <Check className="w-3.5 h-3.5" />
                                <span>Accept Interview</span>
                              </button>

                              <button
                                type="button"
                                onClick={() =>
                                  setAppTabRescheduleAppId((prev) => (prev === app.id ? null : app.id))
                                }
                                className="px-3 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 font-bold rounded-lg flex items-center gap-1 transition"
                              >
                                <MessageSquare className="w-3.5 h-3.5" />
                                <span>Request Reschedule</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  setAppTabRescheduleAppId(null);
                                  if (onCandidateApplicationResponse) {
                                    onCandidateApplicationResponse(app.id, 'Declined');
                                  }
                                }}
                                className="px-3 py-1.5 bg-white hover:bg-rose-50 text-rose-700 border border-rose-200 font-bold rounded-lg flex items-center gap-1 transition"
                              >
                                <XCircle className="w-3.5 h-3.5" />
                                <span>Decline</span>
                              </button>
                            </div>
                          </div>

                          {appTabRescheduleAppId === app.id && (
                            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 bg-white p-2.5 rounded-xl border border-amber-200">
                              <input
                                type="text"
                                value={rescheduleNotes[app.id] || ''}
                                onChange={(e) =>
                                  setRescheduleNotes((prev) => ({ ...prev, [app.id]: e.target.value }))
                                }
                                placeholder="Enter preferred date/time or reschedule note..."
                                className="flex-1 bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-indigo-500"
                              />
                              <div className="flex items-center gap-1.5 shrink-0">
                                <button
                                  type="button"
                                  disabled={!(rescheduleNotes[app.id] || '').trim()}
                                  onClick={() => {
                                    const note = (rescheduleNotes[app.id] || '').trim();
                                    if (note && onCandidateApplicationResponse) {
                                      onCandidateApplicationResponse(app.id, 'Reschedule Requested', note);
                                      setAppTabRescheduleAppId(null);
                                    }
                                  }}
                                  className="px-3 py-1.5 bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-white font-bold rounded-lg transition"
                                >
                                  Submit Request
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setAppTabRescheduleAppId(null)}
                                  className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-lg transition"
                                >
                                  Cancel
                                </button>
                              </div>
                            </div>
                          )}
                        </div>

                      </div>
                    )}

                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 4 border-b: NOTIFICATIONS & MESSAGES */}
      {activeTab === 'notifications' && (
        <NotificationCenter
          currentRole="student"
          currentUserEmail={user.email}
          currentUserId={user.id}
          notifications={notifications}
          onMarkAsRead={onMarkAsRead}
          onSendReply={onSendReply}
          onSendNewMessage={onSendNewMessage}
          onRefreshNotifications={onRefreshNotifications}
          onCandidateApplicationResponse={onCandidateApplicationResponse}
          applications={studentApplications}
          jobs={jobs}
          jobMatchScores={jobMatchScoresMap}
          candidates={[]}
        />
      )}

      {/* TAB 5: CANDIDATE ACCOUNT SETTINGS & FULL PROFILE EDITOR (WITH FULL CRUD FOR EDUCATION, WORK, PROJECTS, CERTS) */}
      {activeTab === 'settings' && (
        <StudentAccountSettings
          user={user}
          onUpdateProfile={onUpdateProfile}
          onSaveSuccess={() => {
            setRefreshNotice('Profile successfully updated & synchronized across ATS job rankings and MongoDB Atlas!');
            setTimeout(() => setRefreshNotice(null), 4000);
          }}
        />
      )}

    </div>
  );
};
