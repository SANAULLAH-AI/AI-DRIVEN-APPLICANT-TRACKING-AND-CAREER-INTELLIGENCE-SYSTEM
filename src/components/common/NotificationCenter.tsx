import React, { useState } from 'react';
import { NotificationMessage, UserRole, ApplicationStatus } from '../../types';
import {
  Inbox,
  Send,
  Calendar,
  MessageSquare,
  CheckCircle2,
  XCircle,
  Clock,
  Search,
  Filter,
  Trash2,
  CornerUpLeft,
  Mail,
  Video,
  Sparkles,
  UserCheck,
  AlertCircle,
  RefreshCw,
  Check,
  ArrowLeft,
  Lock,
  Target,
  User as UserIcon,
  Briefcase
} from 'lucide-react';

interface NotificationCenterProps {
  currentRole: UserRole;
  currentUserEmail?: string;
  currentUserId?: string;
  notifications: NotificationMessage[];
  onMarkAsRead: (id: string) => void;
  onSendReply: (notificationId: string, replyMessage: string) => void;
  onSendNewMessage: (msg: Partial<NotificationMessage>) => void;
  onRefreshNotifications?: () => void;
  onCandidateApplicationResponse?: (
    applicationId: string,
    status: 'Accepted' | 'Declined' | 'Reschedule Requested',
    note?: string,
    notifId?: string
  ) => void;
  onSelectCandidate?: (candidate: any, initialTab?: 'parsed' | 'audit' | 'pdf_viewer' | 'interview' | 'action') => void;
  onUpdateCandidateStatus?: (
    candidateId: string,
    jobId: string,
    newStatus: ApplicationStatus,
    feedback?: string,
    interviewDate?: string,
    interviewNote?: string,
    meetingLink?: string
  ) => void;
  applications?: any[];
  jobs?: any[];
  jobMatchScores?: Record<string, number>;
  candidates?: any[];
}

export const NotificationCenter: React.FC<NotificationCenterProps> = ({
  currentRole,
  currentUserEmail,
  currentUserId,
  notifications,
  onMarkAsRead,
  onSendReply,
  onSendNewMessage,
  onRefreshNotifications,
  onCandidateApplicationResponse,
  onSelectCandidate,
  onUpdateCandidateStatus,
  applications = [],
  jobs = [],
  jobMatchScores = {},
  candidates = [],
}) => {
  const [filterType, setFilterType] = useState<'ALL' | 'INVITATION' | 'STATUS_UPDATE' | 'INQUIRY' | 'UNREAD' | 'SENT'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [replyText, setReplyText] = useState('');
  const [isComposing, setIsComposing] = useState(false);
  const [composeSubject, setComposeSubject] = useState('');
  const [composeContent, setComposeContent] = useState('');
  const [composeJobId, setComposeJobId] = useState('');
  const [composeCandidateId, setComposeCandidateId] = useState('');
  const [composeError, setComposeError] = useState<string | null>(null);
  const [isRefreshingInbox, setIsRefreshingInbox] = useState(false);
  const [rescheduleOpenForId, setRescheduleOpenForId] = useState<string | null>(null);
  const [rescheduleNoteText, setRescheduleNoteText] = useState('');
  const [recruiterActionFeedback, setRecruiterActionFeedback] = useState<string | null>(null);

  const emailLower = (currentUserEmail || '').toLowerCase();
  const isDemoStudent = emailLower === 'alex.morgan@email.com' || currentUserId === 'usr_student_01';
  const isDemoRecruiter = emailLower === 'sarah.j@techforge.io' || emailLower === 'recruiter@techforge.io' || currentUserId === 'usr_recruiter_01';

  const isSentMessage = (n: NotificationMessage) => {
    if (n.senderRole !== currentRole) return false;
    if (currentRole === 'student' && isDemoStudent) {
      return n.senderEmail?.toLowerCase() === 'alex.morgan@email.com' || n.senderId === 'usr_student_01' || n.senderId === currentUserId;
    }
    if (currentRole === 'recruiter' && isDemoRecruiter) {
      return n.senderEmail?.toLowerCase() === 'sarah.j@techforge.io' || n.senderEmail?.toLowerCase() === 'recruiter@techforge.io' || n.senderId === 'usr_recruiter_01' || n.senderId === currentUserId;
    }
    return Boolean(
      (emailLower && n.senderEmail?.toLowerCase() === emailLower) ||
      (currentUserId && n.senderId === currentUserId)
    );
  };

  const isIncomingMessage = (n: NotificationMessage) => {
    if (currentRole === 'admin') return true;
    if (n.recipientRole && n.recipientRole !== currentRole) return false;

    if (currentRole === 'student') {
      if (isDemoStudent) return true;
      const matchesEmail = Boolean(emailLower && n.recipientEmail && n.recipientEmail.toLowerCase() === emailLower);
      const matchesId = Boolean(currentUserId && (n.candidateId === currentUserId || n.recipientId === currentUserId));
      return matchesEmail || matchesId;
    }

    if (currentRole === 'recruiter') {
      if (isDemoRecruiter) return true;
      const matchesEmail = Boolean(emailLower && n.recipientEmail && n.recipientEmail.toLowerCase() === emailLower);
      const matchesId = Boolean(currentUserId && (n.recipientId === currentUserId || (n as any).recruiterId === currentUserId));
      return matchesEmail || matchesId;
    }

    return true;
  };

  // Deduplicate candidates for the compose dropdown
  const uniqueCandidates = React.useMemo(() => {
    const seen = new Set<string>();
    return candidates.filter((c) => {
      if (!c) return false;
      const key = (c.email || c.id || '').toLowerCase();
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [candidates]);

  const incomingNotifications = notifications.filter(isIncomingMessage);
  const sentNotifications = notifications.filter(isSentMessage);

  // Scoped notifications for list selection
  const userNotifications = filterType === 'SENT' ? sentNotifications : incomingNotifications;

  const [selectedNotificationId, setSelectedNotificationId] = useState<string | null>(
    incomingNotifications.length > 0 ? incomingNotifications[0].id : (sentNotifications[0]?.id || null)
  );

  React.useEffect(() => {
    if (selectedNotificationId && !notifications.some((n) => n.id === selectedNotificationId)) {
      const pool = filterType === 'SENT' ? sentNotifications : incomingNotifications;
      setSelectedNotificationId(pool.length > 0 ? pool[0].id : null);
    }
  }, [notifications, selectedNotificationId, filterType]);

  const filteredNotifications = userNotifications.filter((n) => {
    if (filterType === 'UNREAD') {
      if (n.read) return false;
    } else if (filterType !== 'ALL' && filterType !== 'SENT') {
      if (n.type !== filterType) return false;
    }

    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase().trim();
    const subj = (n.subject || '').toLowerCase();
    const body = (n.content || '').toLowerCase();
    const sender = (n.senderName || '').toLowerCase();
    const cand = (n.candidateName || '').toLowerCase();
    const job = (n.jobTitle || '').toLowerCase();
    return (
      subj.includes(q) ||
      body.includes(q) ||
      sender.includes(q) ||
      cand.includes(q) ||
      job.includes(q)
    );
  });

  const selectedNotification =
    filteredNotifications.find((n) => n.id === selectedNotificationId) ||
    notifications.find((n) => n.id === selectedNotificationId) ||
    filteredNotifications[0];

  const handleSelect = (n: NotificationMessage) => {
    setSelectedNotificationId(n.id);
    setRescheduleOpenForId(null);
    if (!n.read && isIncomingMessage(n)) {
      onMarkAsRead(n.id);
    }
  };

  const handleSubmitReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyText.trim() || !selectedNotification) return;

    onSendReply(selectedNotification.id, replyText.trim());
    setReplyText('');
  };

  const handleSendCompose = (e: React.FormEvent) => {
    e.preventDefault();
    setComposeError(null);
    if (!composeSubject.trim() || !composeContent.trim()) return;

    if (currentRole === 'student') {
      const isGeneralSupport = composeJobId === 'general_support' || !composeJobId;
      const job = !isGeneralSupport ? jobs.find((j) => j.id === composeJobId) : undefined;
      if (job) {
        const jobScore = jobMatchScores?.[job.id];
        if (typeof jobScore === 'number' && jobScore < 90) {
          setComposeError(
            `Direct Job Inquiry for "${job.title}" is locked at ${jobScore}%. You need at least 90% ATS Match to message this recruiter directly.`
          );
          return;
        }
      }
      onSendNewMessage({
        recipientRole: 'recruiter',
        recipientEmail: job?.recruiterEmail || 'sarah.j@techforge.io',
        recipientId: job?.recruiterId || 'usr_recruiter_01',
        senderRole: 'student',
        senderName: currentUserEmail ? currentUserEmail.split('@')[0] : 'Student Applicant',
        senderEmail: currentUserEmail,
        senderId: currentUserId,
        subject: composeSubject.trim(),
        content: composeContent.trim(),
        type: 'INQUIRY',
        jobId: job?.id,
        jobTitle: job ? job.title : 'General Career Inquiry',
        candidateId: currentUserId,
      });
    } else {
      const selCand =
        uniqueCandidates.find((c) => c.id === composeCandidateId) ||
        candidates.find((c) => c.id === composeCandidateId);
      const candJob = jobs.find((j) => j.id === (selCand ? selCand.appliedJobId : composeJobId));
      onSendNewMessage({
        recipientRole: 'student',
        recipientEmail: selCand?.email,
        recipientId: selCand?.id,
        senderRole: 'recruiter',
        senderName: currentUserEmail ? currentUserEmail.split('@')[0] : 'AuraATS Talent Team',
        senderEmail: currentUserEmail,
        senderId: currentUserId,
        subject: composeSubject.trim(),
        content: composeContent.trim(),
        type: 'INQUIRY',
        candidateId: selCand ? selCand.id : undefined,
        candidateName: selCand ? (selCand.name || selCand.fullName) : undefined,
        jobId: selCand ? selCand.appliedJobId : composeJobId || undefined,
        jobTitle: candJob ? candJob.title : 'Career Opportunity',
      });
    }

    setComposeSubject('');
    setComposeContent('');
    setComposeJobId('');
    setComposeCandidateId('');
    setComposeError(null);
    setIsComposing(false);
    setFilterType('SENT');
  };

  // Resolve candidate record for Recruiter Inbox inspection & pipeline actions
  const resolvedCandidateForSelected = React.useMemo(() => {
    if (currentRole !== 'recruiter' || !selectedNotification) return null;
    const isSentByRecruiter = selectedNotification.senderRole === 'recruiter';
    const targetId = isSentByRecruiter
      ? selectedNotification.candidateId || selectedNotification.recipientId
      : selectedNotification.candidateId || selectedNotification.senderId;
    const targetEmail = (
      isSentByRecruiter
        ? selectedNotification.recipientEmail
        : selectedNotification.senderEmail
    )?.toLowerCase();
    const targetName = (
      selectedNotification.candidateName ||
      (!isSentByRecruiter ? selectedNotification.senderName : '')
    )?.toLowerCase();

    if (!targetId && !targetEmail && !targetName) return null;

    const matchingCands = candidates.filter((c) => {
      if (!c) return false;
      const cEmail = (c.email || '').toLowerCase();
      const cName = (c.name || c.fullName || '').toLowerCase();
      return (
        (targetId && c.id === targetId) ||
        (targetEmail && cEmail === targetEmail) ||
        (!targetId && !targetEmail && targetName && cName === targetName)
      );
    });

    if (matchingCands.length === 0) return null;

    const exactJobCand = selectedNotification.jobId
      ? matchingCands.find((c) => c.appliedJobId === selectedNotification.jobId)
      : null;
    const baseCand = exactJobCand || matchingCands[0];

    if (
      selectedNotification.jobId &&
      baseCand.appliedJobId !== selectedNotification.jobId &&
      baseCand.jobMatchScores &&
      typeof baseCand.jobMatchScores[selectedNotification.jobId] === 'number'
    ) {
      return {
        ...baseCand,
        appliedJobId: selectedNotification.jobId,
        matchScore: baseCand.jobMatchScores[selectedNotification.jobId],
      };
    }

    return baseCand;
  }, [currentRole, selectedNotification, candidates]);

  const unreadCount = incomingNotifications.filter((n) => !n.read).length;

  // Full-Page Compose Inquiry Screen
  if (isComposing) {
    return (
      <div className="space-y-6 max-w-4xl mx-auto pb-6 text-slate-800">
        <div className="bg-white rounded-2xl px-4 sm:px-6 py-3.5 border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              setIsComposing(false);
              setComposeError(null);
            }}
            className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold flex items-center gap-2 transition whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Inquiry Center</span>
          </button>

          <div className="text-xs text-slate-500 font-medium flex items-center gap-2">
            <span>Inquiry Center</span>
            <span className="text-slate-300">/</span>
            <span className="font-semibold text-slate-900">Compose Direct Inquiry</span>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-xs space-y-5">
          <div className="border-b border-slate-100 pb-4">
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 flex items-center gap-2">
              <Send className="w-5 h-5 text-indigo-600" />
              <span>Compose Direct Inquiry Message</span>
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              {currentRole === 'student'
                ? 'Direct job inquiries unlock once your hybrid ATS match score reaches 90% or higher.'
                : 'Send direct outreach messages to matched candidates or active job applicants.'}
            </p>
          </div>

          {composeError && (
            <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 font-semibold flex items-start gap-2">
              <Lock className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{composeError}</span>
            </div>
          )}

          <form onSubmit={handleSendCompose} className="space-y-4 text-xs">
            {currentRole === 'student' ? (
              <div>
                <label className="block text-slate-800 font-bold mb-1.5">
                  To (Select Unlocked Job Recruiter or General Advisory) *
                </label>
                <select
                  required
                  value={composeJobId}
                  onChange={(e) => {
                    setComposeJobId(e.target.value);
                    setComposeError(null);
                  }}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-800 font-medium focus:outline-none focus:border-indigo-500"
                >
                  <option value="">-- Choose Target Recipient --</option>
                  {jobs.map((j) => {
                    const score = jobMatchScores?.[j.id];
                    const hasScore = typeof score === 'number';
                    const locked = hasScore && score < 90;
                    return (
                      <option key={j.id} value={j.id} disabled={locked}>
                        {locked
                          ? `🔒 ${j.companyName} — ${j.title} (Locked: ${score}% / ≥90% required)`
                          : `${j.companyName} — ${j.title}${hasScore ? ` (${score}% Match Unlocked)` : ''}`}
                      </option>
                    );
                  })}
                  <option value="general_support">AuraATS Career Advisory Team (General Support)</option>
                </select>

                {composeJobId && (
                  <div className="mt-2 bg-indigo-50/90 border border-indigo-200 rounded-xl p-3 text-xs text-indigo-900 font-bold flex items-center gap-2">
                    <UserCheck className="w-4 h-4 text-indigo-600 shrink-0" />
                    <span>
                      Recipient:{' '}
                      {composeJobId === 'general_support'
                        ? 'AuraATS Career Advisory Team'
                        : `${jobs.find((j) => j.id === composeJobId)?.companyName || 'Recruiter'} Talent Acquisition Team`}
                    </span>
                  </div>
                )}
              </div>
            ) : (
              <div>
                <label className="block text-slate-800 font-bold mb-1.5">
                  To (Select Target Candidate / Applicant) *
                </label>
                <select
                  required
                  value={composeCandidateId}
                  onChange={(e) => setComposeCandidateId(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-800 font-medium focus:outline-none focus:border-indigo-500"
                >
                  <option value="">-- Choose Candidate --</option>
                  {uniqueCandidates.map((c, idx) => {
                    const candJob = jobs.find((j) => j.id === c.appliedJobId);
                    const dispName = c.name || c.fullName || 'Candidate';
                    return (
                      <option key={`${c.id}_${c.appliedJobId || idx}`} value={c.id}>
                        {dispName} ({c.email}) — {candJob ? candJob.title : c.headline || 'Candidate'}
                      </option>
                    );
                  })}
                </select>

                {composeCandidateId && (() => {
                  const selCand = uniqueCandidates.find((c) => c.id === composeCandidateId);
                  if (!selCand) return null;
                  return (
                    <div className="mt-2 bg-indigo-50/90 border border-indigo-200 rounded-xl p-3 text-xs text-indigo-900 font-bold flex items-center gap-2">
                      <UserCheck className="w-4 h-4 text-indigo-600 shrink-0" />
                      <span>
                        Recipient: {selCand.name || selCand.fullName} ({selCand.email})
                      </span>
                    </div>
                  );
                })()}
              </div>
            )}

            <div>
              <label className="block text-slate-800 font-bold mb-1.5">Subject Title *</label>
              <input
                type="text"
                required
                placeholder="e.g. Inquiry regarding interview schedule or role specifications"
                value={composeSubject}
                onChange={(e) => setComposeSubject(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs sm:text-sm text-slate-800 font-medium focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-slate-800 font-bold mb-1.5">Message Body *</label>
              <textarea
                required
                rows={7}
                placeholder="Type your message details here..."
                value={composeContent}
                onChange={(e) => setComposeContent(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-xs sm:text-sm text-slate-800 font-medium focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  setIsComposing(false);
                  setComposeError(null);
                }}
                className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 transition shadow-xs"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Send Inquiry</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white border border-slate-200 rounded-3xl shadow-sm overflow-hidden flex flex-col h-[750px]">
      
      {/* Top Header Bar */}
      <div className="bg-slate-900 text-white p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-2xl bg-indigo-600/80 border border-indigo-400/30 flex items-center justify-center shrink-0">
            <Mail className="w-5 h-5 text-indigo-200" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h2 className="text-base sm:text-lg font-bold font-sans">Notifications & Inquiry Center</h2>
              {unreadCount > 0 && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-indigo-500 text-white animate-pulse">
                  {unreadCount} New
                </span>
              )}
            </div>
            <p className="text-xs text-slate-400">
              {currentRole === 'student'
                ? 'Received recruiter interview invitations, application updates, & direct inquiries.'
                : 'Received candidate responses, inquiries, & application interview acknowledgments.'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {onRefreshNotifications && (
            <button
              type="button"
              onClick={async () => {
                setIsRefreshingInbox(true);
                await onRefreshNotifications();
                setTimeout(() => setIsRefreshingInbox(false), 400);
              }}
              className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs rounded-xl flex items-center gap-1.5 border border-slate-700 transition"
              title="Sync latest messages from MongoDB Atlas"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefreshingInbox ? 'animate-spin text-indigo-400' : ''}`} />
              <span>Sync Inbox</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setIsComposing(true)}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl flex items-center gap-2 transition shadow-sm"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Compose Inquiry</span>
          </button>
        </div>
      </div>

      {/* Main Inbox Body Grid */}
      <div className="flex-1 flex flex-col md:flex-row min-h-0 divide-y md:divide-y-0 md:divide-x divide-slate-200">
        
        {/* Left Sidebar Filters */}
        <div className="w-full md:w-56 bg-slate-50 p-3 shrink-0 flex md:flex-col justify-between overflow-x-auto md:overflow-y-auto gap-1 border-b md:border-b-0 border-slate-200">
          <div className="space-y-1 w-full flex md:flex-col gap-1 md:gap-1">
            <button
              type="button"
              onClick={() => setFilterType('ALL')}
              className={`w-full text-left px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-between transition ${
                filterType === 'ALL'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-700 hover:bg-slate-200/60'
              }`}
            >
              <div className="flex items-center gap-2">
                <Inbox className="w-4 h-4" />
                <span>All Inbox</span>
              </div>
              <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono ${filterType === 'ALL' ? 'bg-indigo-500 text-white' : 'bg-slate-200 text-slate-700'}`}>
                {incomingNotifications.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setFilterType('UNREAD')}
              className={`w-full text-left px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-between transition ${
                filterType === 'UNREAD'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-700 hover:bg-slate-200/60'
              }`}
            >
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4" />
                <span>Unread</span>
              </div>
              {unreadCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full text-[10px] font-mono bg-rose-500 text-white font-bold">
                  {unreadCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setFilterType('INVITATION')}
              className={`w-full text-left px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-between transition ${
                filterType === 'INVITATION'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-700 hover:bg-slate-200/60'
              }`}
            >
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-amber-500" />
                <span>Interview Invites</span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setFilterType('STATUS_UPDATE')}
              className={`w-full text-left px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-between transition ${
                filterType === 'STATUS_UPDATE'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-700 hover:bg-slate-200/60'
              }`}
            >
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-emerald-500" />
                <span>Status Updates</span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setFilterType('INQUIRY')}
              className={`w-full text-left px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-between transition ${
                filterType === 'INQUIRY'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-700 hover:bg-slate-200/60'
              }`}
            >
              <div className="flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-indigo-500" />
                <span>Direct Inquiries</span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setFilterType('SENT')}
              className={`w-full text-left px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-between transition ${
                filterType === 'SENT'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-700 hover:bg-slate-200/60'
              }`}
            >
              <div className="flex items-center gap-2">
                <Send className="w-4 h-4 text-blue-500" />
                <span>Sent Messages</span>
              </div>
              <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono ${filterType === 'SENT' ? 'bg-indigo-500 text-white' : 'bg-slate-200 text-slate-700'}`}>
                {sentNotifications.length}
              </span>
            </button>
          </div>
        </div>

        {/* Middle Notification List Panel */}
        <div className="w-full md:w-80 border-r border-slate-200 flex flex-col shrink-0 overflow-hidden bg-white">
          <div className="p-3 border-b border-slate-100 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-5 top-5" />
            <input
              type="text"
              placeholder="Search notifications..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
            {filteredNotifications.map((n) => {
              const isSelected = selectedNotification?.id === n.id;
              return (
                <button
                  key={n.id}
                  onClick={() => handleSelect(n)}
                  className={`w-full text-left p-3.5 transition flex flex-col gap-1.5 relative ${
                    isSelected
                      ? 'bg-indigo-50/80 border-l-4 border-indigo-600'
                      : n.read
                      ? 'bg-white hover:bg-slate-50/80'
                      : 'bg-blue-50/40 hover:bg-blue-50/80 font-bold'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-bold text-slate-900 truncate">{n.senderName}</span>
                    <span className="text-[10px] text-slate-400 font-mono shrink-0">
                      {new Date(n.timestamp).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {!n.read && <span className="w-2 h-2 rounded-full bg-indigo-600 shrink-0" />}
                    <span
                      className={`px-1.5 py-0.5 rounded text-[9px] font-extrabold uppercase font-mono ${
                        n.type === 'INVITATION'
                          ? 'bg-amber-100 text-amber-800 border border-amber-300'
                          : n.type === 'STATUS_UPDATE'
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                          : 'bg-indigo-100 text-indigo-800 border border-indigo-300'
                      }`}
                    >
                      {n.type === 'INVITATION'
                        ? 'Invite'
                        : n.type === 'STATUS_UPDATE'
                        ? 'Status'
                        : 'Inquiry'}
                    </span>
                    <span className="text-xs font-semibold text-slate-800 truncate">{n.subject}</span>
                  </div>

                  <p className="text-[11px] text-slate-500 line-clamp-1 font-normal">{n.content}</p>
                </button>
              );
            })}

            {filteredNotifications.length === 0 && (
              <div className="p-8 text-center text-slate-400 text-xs font-medium space-y-1">
                <Inbox className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                <p>No notifications found.</p>
              </div>
            )}
          </div>
        </div>

        {/* Right Detail & Thread Reply Panel */}
        <div className="flex-1 flex flex-col overflow-y-auto bg-slate-50/50 p-4 sm:p-6 space-y-6">
          {selectedNotification ? (
            <div className="space-y-6 max-w-3xl mx-auto w-full">
              
              {/* Card Header */}
              <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
                <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
                  <div className="flex items-center space-x-3">
                    <img
                      src={
                        selectedNotification.senderAvatar ||
                        `https://ui-avatars.com/api/?name=${encodeURIComponent(selectedNotification.senderName || 'User')}&background=4f46e5&color=ffffff&bold=true`
                      }
                      alt={selectedNotification.senderName}
                      referrerPolicy="no-referrer"
                      className="w-10 h-10 rounded-full object-cover ring-2 ring-indigo-500/20 shrink-0 bg-slate-100"
                    />
                    <div>
                      <div className="font-bold text-slate-900 text-sm">{selectedNotification.senderName}</div>
                      <div className="text-xs text-slate-500">
                        Sender Role: <span className="capitalize font-semibold text-indigo-600">{selectedNotification.senderRole}</span>
                      </div>
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="text-xs text-slate-400 font-mono">
                      {new Date(selectedNotification.timestamp).toLocaleString()}
                    </div>
                    <span
                      className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase mt-1 border ${
                        selectedNotification.type === 'INVITATION'
                          ? 'bg-amber-50 text-amber-800 border-amber-300'
                          : selectedNotification.type === 'STATUS_UPDATE'
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                          : 'bg-indigo-50 text-indigo-800 border-indigo-300'
                      }`}
                    >
                      {selectedNotification.type}
                    </span>
                  </div>
                </div>

                <div>
                  <h3 className="text-base sm:text-lg font-bold text-slate-900 mb-1">{selectedNotification.subject}</h3>
                  {selectedNotification.jobTitle && (
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-slate-100 border border-slate-200 text-slate-700 rounded-lg text-xs font-semibold">
                      <Mail className="w-3.5 h-3.5 text-indigo-600" />
                      <span>Job Context: {selectedNotification.jobTitle}</span>
                    </div>
                  )}
                </div>

                {/* Recruiter Candidate Dossier & Hiring Action Panel */}
                {currentRole === 'recruiter' && resolvedCandidateForSelected && (
                  <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={
                            resolvedCandidateForSelected.avatar ||
                            `https://ui-avatars.com/api/?name=${encodeURIComponent(
                              resolvedCandidateForSelected.name || resolvedCandidateForSelected.fullName || 'Candidate'
                            )}&background=4f46e5&color=ffffff&bold=true`
                          }
                          alt={resolvedCandidateForSelected.name || 'Candidate'}
                          referrerPolicy="no-referrer"
                          className="w-11 h-11 rounded-xl object-cover border border-slate-200 shrink-0 bg-white"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-sm text-slate-900 truncate">
                              {resolvedCandidateForSelected.name || resolvedCandidateForSelected.fullName}
                            </span>
                            <span className="text-xs font-mono font-bold text-emerald-700 tabular-nums">
                              {resolvedCandidateForSelected.matchScore ?? 0}% Match
                            </span>
                            <span className="text-xs text-slate-500">
                              · {resolvedCandidateForSelected.status || 'Under Review'}
                            </span>
                          </div>
                          <div className="text-xs text-slate-500 truncate mt-0.5">
                            {resolvedCandidateForSelected.headline || resolvedCandidateForSelected.email}
                            {' · '}
                            {resolvedCandidateForSelected.workStatus === 'already_working'
                              ? `Employed${resolvedCandidateForSelected.currentCompany ? ` at ${resolvedCandidateForSelected.currentCompany}` : ''}`
                              : 'Open to Work'}
                          </div>
                        </div>
                      </div>

                      {onSelectCandidate && (
                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => onSelectCandidate(resolvedCandidateForSelected, 'parsed')}
                            className="px-3 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition"
                          >
                            <UserIcon className="w-3.5 h-3.5" />
                            <span>View Candidate Profile</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onSelectCandidate(resolvedCandidateForSelected, 'audit')}
                            className="px-3 py-2 bg-white hover:bg-slate-100 text-slate-800 border border-slate-200 rounded-xl text-xs font-bold flex items-center gap-1.5 transition"
                          >
                            <Target className="w-3.5 h-3.5 text-indigo-600" />
                            <span>Skill Fit</span>
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Top Verified Skills + Quick Pipeline Actions */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-slate-200/80">
                      <div className="text-[11px] text-slate-600 truncate max-w-md">
                        <strong className="text-slate-700">Skills:</strong>{' '}
                        {(
                          resolvedCandidateForSelected.skills ||
                          resolvedCandidateForSelected.resume?.extractedSkills?.technical ||
                          []
                        )
                          .slice(0, 6)
                          .join(', ') || 'Profile skills available in full view'}
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {onSelectCandidate && (
                          <button
                            type="button"
                            onClick={() => onSelectCandidate(resolvedCandidateForSelected, 'interview')}
                            className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-lg text-xs font-bold flex items-center gap-1 transition"
                          >
                            <Video className="w-3.5 h-3.5" />
                            <span>Schedule Interview</span>
                          </button>
                        )}
                        {onUpdateCandidateStatus && (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                const jId =
                                  selectedNotification.jobId ||
                                  resolvedCandidateForSelected.appliedJobId ||
                                  jobs[0]?.id ||
                                  '';
                                onUpdateCandidateStatus(
                                  resolvedCandidateForSelected.id,
                                  jId,
                                  'Shortlisted',
                                  'Shortlisted directly from Recruiter Inquiry Center.'
                                );
                                setRecruiterActionFeedback(
                                  `${resolvedCandidateForSelected.name || 'Candidate'} shortlisted and notified.`
                                );
                                setTimeout(() => setRecruiterActionFeedback(null), 3500);
                              }}
                              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold flex items-center gap-1 transition"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Shortlist</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const jId =
                                  selectedNotification.jobId ||
                                  resolvedCandidateForSelected.appliedJobId ||
                                  jobs[0]?.id ||
                                  '';
                                onUpdateCandidateStatus(
                                  resolvedCandidateForSelected.id,
                                  jId,
                                  'Pass',
                                  'Reviewed in Recruiter Inquiry Center.'
                                );
                                setRecruiterActionFeedback(
                                  `${resolvedCandidateForSelected.name || 'Candidate'} marked as Pass.`
                                );
                                setTimeout(() => setRecruiterActionFeedback(null), 3500);
                              }}
                              className="px-3 py-1.5 bg-white hover:bg-rose-50 text-rose-700 border border-rose-200 rounded-lg text-xs font-bold flex items-center gap-1 transition"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              <span>Pass</span>
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    {recruiterActionFeedback && (
                      <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl text-xs font-semibold text-emerald-800 flex items-center gap-1.5">
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span>{recruiterActionFeedback}</span>
                      </div>
                    )}
                  </div>
                )}

                {/* Message Content */}
                <div className="text-xs sm:text-sm text-slate-700 leading-relaxed font-sans whitespace-pre-line bg-slate-50 p-4 rounded-xl border border-slate-200/80">
                  {selectedNotification.content}
                </div>

                {/* Interview Action Card if Type === INVITATION & role === student */}
                {selectedNotification.type === 'INVITATION' && currentRole === 'student' && (
                  <div className="bg-gradient-to-r from-indigo-50 to-blue-50 border border-indigo-200 p-4 rounded-xl space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="font-bold text-indigo-900 text-xs flex items-center gap-1.5">
                        <Video className="w-4 h-4 text-indigo-600" />
                        <span>Interactive Interview Invitation Response Controls</span>
                      </div>
                    </div>

                    {selectedNotification.interviewDate && !isNaN(new Date(selectedNotification.interviewDate).getTime()) && (
                      <div className="text-xs text-slate-700 font-medium">
                        <strong>Proposed Schedule:</strong> {new Date(selectedNotification.interviewDate).toLocaleString()}
                      </div>
                    )}

                    {selectedNotification.meetingLink && (
                      <div className="text-xs text-slate-700 font-medium">
                        <strong>Meeting Link:</strong>{' '}
                        <a href={selectedNotification.meetingLink} target="_blank" rel="noreferrer" className="text-indigo-600 underline font-bold">
                          {selectedNotification.meetingLink}
                        </a>
                      </div>
                    )}

                    {onCandidateApplicationResponse && (() => {
                      const matchedApp = applications.find(
                        (a) =>
                          (selectedNotification.jobId && a.jobId === selectedNotification.jobId) ||
                          (selectedNotification.candidateId && a.id === selectedNotification.candidateId)
                      );
                      const currentStatus = matchedApp?.candidateResponseStatus || selectedNotification.candidateResponseStatus;
                      const currentNote = matchedApp?.candidateResponseNote || selectedNotification.candidateResponseNote;

                      if (currentStatus === 'Accepted') {
                        return (
                          <div className="pt-2">
                            <div className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-100 text-emerald-900 border border-emerald-300 rounded-xl font-bold text-xs shadow-sm">
                              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                              <span>Interview Invitation Accepted ✓ — Your response has been recorded and sent live to the recruiter.</span>
                            </div>
                          </div>
                        );
                      }

                      if (currentStatus === 'Reschedule Requested') {
                        return (
                          <div className="pt-2">
                            <div className="inline-flex items-center gap-2 px-4 py-2 bg-amber-100 text-amber-900 border border-amber-300 rounded-xl font-bold text-xs shadow-sm">
                              <Clock className="w-4 h-4 text-amber-600 shrink-0" />
                              <span>Reschedule Requested ⏰ — Note: &ldquo;{currentNote || 'Preferred time requested.'}&rdquo;</span>
                            </div>
                          </div>
                        );
                      }

                      if (currentStatus === 'Declined') {
                        return (
                          <div className="pt-2">
                            <div className="inline-flex items-center gap-2 px-4 py-2 bg-rose-100 text-rose-900 border border-rose-300 rounded-xl font-bold text-xs shadow-sm">
                              <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
                              <span>Invitation Declined ✕ — Recruiter has been notified.</span>
                            </div>
                          </div>
                        );
                      }

                      return (
                        <div className="pt-2 space-y-2.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                onCandidateApplicationResponse(matchedApp?.id || '', 'Accepted', undefined, selectedNotification.id);
                              }}
                              className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 transition shadow-sm"
                            >
                              <Check className="w-4 h-4" />
                              <span>Accept Interview</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setRescheduleOpenForId(rescheduleOpenForId === selectedNotification.id ? null : selectedNotification.id);
                                setRescheduleNoteText('');
                              }}
                              className="px-3.5 py-2 bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 transition shadow-sm"
                            >
                              <Clock className="w-4 h-4" />
                              <span>Request Reschedule</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                onCandidateApplicationResponse(matchedApp?.id || '', 'Declined', undefined, selectedNotification.id);
                              }}
                              className="px-3.5 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 transition shadow-sm"
                            >
                              <XCircle className="w-4 h-4" />
                              <span>Decline</span>
                            </button>
                          </div>

                          {rescheduleOpenForId === selectedNotification.id && (
                            <div className="p-3 bg-white border border-amber-300 rounded-xl space-y-2">
                              <label className="block text-[11px] font-bold text-slate-700">
                                Preferred Date / Time or Reschedule Note:
                              </label>
                              <div className="flex flex-col sm:flex-row gap-2">
                                <input
                                  type="text"
                                  value={rescheduleNoteText}
                                  onChange={(e) => setRescheduleNoteText(e.target.value)}
                                  placeholder="e.g. Tomorrow after 3:00 PM EST works best"
                                  className="flex-1 bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-amber-500"
                                />
                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    disabled={!rescheduleNoteText.trim()}
                                    onClick={() => {
                                      onCandidateApplicationResponse(matchedApp?.id || '', 'Reschedule Requested', rescheduleNoteText.trim(), selectedNotification.id);
                                      setRescheduleOpenForId(null);
                                      setRescheduleNoteText('');
                                    }}
                                    className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white font-bold text-xs rounded-lg transition"
                                  >
                                    Submit Request
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setRescheduleOpenForId(null)}
                                    className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-lg transition"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })()}
                  </div>
                )}
              </div>

              {/* Thread Replies */}
              {selectedNotification.replies && selectedNotification.replies.length > 0 && (
                <div className="space-y-3">
                  <h4 className="font-bold text-slate-800 text-xs uppercase tracking-wider font-mono">
                    Message Thread Replies ({selectedNotification.replies.length})
                  </h4>
                  {selectedNotification.replies.map((r) => (
                    <div key={r.id} className="bg-white border border-slate-200 p-4 rounded-xl space-y-1 text-xs">
                      <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                        <span className="font-bold text-slate-900">{r.senderName} ({r.senderRole})</span>
                        <span className="text-[10px] text-slate-400 font-mono">
                          {new Date(r.timestamp).toLocaleString()}
                        </span>
                      </div>
                      <p className="text-slate-700 pt-1 font-sans leading-relaxed">{r.message}</p>
                    </div>
                  ))}
                </div>
              )}

              {/* Interactive Reply Box */}
              <form onSubmit={handleSubmitReply} className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-3">
                <label className="block text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <CornerUpLeft className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Send Direct Reply Message:</span>
                </label>

                <textarea
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder={`Write your reply to ${selectedNotification.senderName}...`}
                  rows={3}
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-indigo-500 font-medium"
                />

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={!replyText.trim()}
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 transition"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Send Reply</span>
                  </button>
                </div>
              </form>

            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-slate-400 text-xs font-medium space-y-2">
              <Mail className="w-12 h-12 text-slate-300" />
              <p>Select a notification from the list to view details and reply.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
