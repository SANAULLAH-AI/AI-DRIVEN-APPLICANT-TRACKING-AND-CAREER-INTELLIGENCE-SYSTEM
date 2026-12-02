import React, { useState, useEffect, useMemo } from 'react';
import { UserRole, User, Job, JobApplication, ApplicationStatus, ParsedResume, DeveloperProfile, NotificationMessage } from './types';
import {
  MOCK_STUDENT_USER,
  MOCK_RECRUITER_USER,
  MOCK_INSTITUTION_USER,
  INITIAL_JOBS,
  INITIAL_CANDIDATE_POOL,
  INITIAL_APPLICATIONS,
  INITIAL_NOTIFICATIONS,
} from './data/mockData';
import { Navbar } from './components/Navbar';
import { AuthPortal } from './components/auth/AuthPortal';
import { LandingPage } from './components/landing/LandingPage';
import { StudentDashboard } from './components/student/StudentDashboard';
import { RecruiterDashboard } from './components/recruiter/RecruiterDashboard';
import { InstitutionalDashboard } from './components/institution/InstitutionalDashboard';
import { PostJobModal } from './components/modals/PostJobModal';
import { CandidateDetailModal } from './components/modals/CandidateDetailModal';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { AdminLoginModal } from './components/modals/AdminLoginModal';
import { PythonPipelineLab } from './components/python/PythonPipelineLab';
import { Footer } from './components/Footer';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { calculateInstantSkillGap } from './utils/matchingEngine';
import {
  Sparkles,
  CheckCircle2,
  ShieldCheck,
  ArrowLeft,
  Lock,
  GraduationCap,
  Briefcase,
  Building2,
  LogOut
} from 'lucide-react';

const MOCK_ADMIN_USER: User = {
  id: 'usr_admin_01',
  name: 'Sanaullah',
  email: 'sanaullah786shah92@gmail.com',
  role: 'admin',
  avatar: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=400&auto=format&fit=crop&q=80',
};

const DEFAULT_TEAM_MEMBERS = [
  {
    id: 'dev_sanaullah',
    name: 'Sanaullah',
    title: 'Lead AI / ML Systems Engineer',
    roleBadge: 'Lead AI / ML Engineer',
    bio: 'Specialized in deep learning architectures, language model fine-tuning pipelines (QLoRA), PyTorch, semantic retrieval embeddings, and RAG systems. Developer of the AuraATS parsing and matching algorithms.',
    avatar: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=400&auto=format&fit=crop&q=80',
    githubUrl: 'https://github.com/sanaullah-ai',
    huggingfaceUrl: 'https://huggingface.co/sanaullah7964',
    email: 'sanaullah786shah92@gmail.com',
    skills: ['Python', 'PyTorch', 'Generative AI', 'NLP Pipelines', 'QLoRA', 'Semantic Search', 'RAG Systems', 'Hugging Face', 'Deep Learning'],
  },
  {
    id: 'dev_touseeq',
    name: 'Khawaja Touseeq',
    title: 'Lead Full-Stack Web Developer & UI/UX Architect',
    roleBadge: 'Lead Web Developer',
    bio: 'Specialized in modern full-stack web engineering, scalable React & TypeScript architectures, responsive Tailwind CSS design systems, high-throughput Node.js/Express APIs, MongoDB Atlas databases, and cloud infrastructure optimization.',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&auto=format&fit=crop&q=80',
    githubUrl: 'https://github.com/khawaja-touseeq',
    huggingfaceUrl: 'https://huggingface.co/khawajatouseeq',
    email: 'khawajatouseeq@gmail.com',
    skills: ['React 18', 'TypeScript', 'Node.js', 'Express', 'Tailwind CSS', 'MongoDB Atlas', 'Next.js', 'REST & GraphQL APIs', 'Full-Stack Architecture'],
  },
];

const DEFAULT_DEVELOPER_PROFILE: DeveloperProfile = {
  name: 'Sanaullah & Khawaja Touseeq',
  title: 'Core AI Systems Development & Web Engineering Team',
  bio: 'Architected and engineered by Sanaullah (Lead AI / ML Engineer) & Khawaja Touseeq (Lead Web Developer). Combining high-performance React & Node.js architecture with intelligent resume parsing, skill-gap diagnostics, and semantic search.',
  avatar: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=400&auto=format&fit=crop&q=80',
  githubUrl: 'https://github.com/sanaullah-ai',
  huggingfaceUrl: 'https://huggingface.co/sanaullah7964',
  email: 'sanaullah786shah92@gmail.com',
  location: 'Global / Remote',
  skills: ['Python', 'PyTorch', 'Generative AI', 'React 18', 'TypeScript', 'Node.js', 'MongoDB Atlas', 'Semantic Search', 'RAG Systems'],
  teamMembers: DEFAULT_TEAM_MEMBERS,
};

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    return localStorage.getItem('auraats_is_authenticated') === 'true';
  });
  const [isViewingLanding, setIsViewingLanding] = useState<boolean>(false);
  const [isViewingPythonLab, setIsViewingPythonLab] = useState<boolean>(false);
  const [currentRole, setCurrentRole] = useState<UserRole>(() => {
    const saved = localStorage.getItem('auraats_current_role') as UserRole;
    if (saved === 'student' || saved === 'recruiter' || saved === 'admin' || saved === 'institution') return saved;
    return 'student';
  });
  const [studentUser, setStudentUser] = useState<User>(() => {
    const saved = localStorage.getItem('auraats_student_user');
    if (saved) {
      try { return JSON.parse(saved); } catch (e) {}
    }
    return MOCK_STUDENT_USER;
  });

  const [recruiterUser, setRecruiterUser] = useState<User>(() => {
    const saved = localStorage.getItem('auraats_recruiter_user');
    if (saved) {
      try { return JSON.parse(saved); } catch (e) {}
    }
    return MOCK_RECRUITER_USER;
  });

  const [institutionUser, setInstitutionUser] = useState<User>(() => {
    const saved = localStorage.getItem('auraats_institution_user');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (
          parsed &&
          parsed.id === 'usr_institution_01' &&
          (parsed.name?.includes('Berkeley') || parsed.email === 'curriculum.dean@berkeley-tech.edu')
        ) {
          localStorage.setItem('auraats_institution_user', JSON.stringify(MOCK_INSTITUTION_USER));
          return MOCK_INSTITUTION_USER;
        }
        return parsed;
      } catch (e) {}
    }
    return MOCK_INSTITUTION_USER;
  });

  const [adminUser, setAdminUser] = useState<User>(MOCK_ADMIN_USER);

  useEffect(() => {
    localStorage.setItem('auraats_is_authenticated', isAuthenticated ? 'true' : 'false');
  }, [isAuthenticated]);

  useEffect(() => {
    localStorage.setItem('auraats_current_role', currentRole);
  }, [currentRole]);

  useEffect(() => {
    try {
      localStorage.setItem('auraats_student_user', JSON.stringify(studentUser));
    } catch (e) {}
  }, [studentUser]);

  useEffect(() => {
    try {
      localStorage.setItem('auraats_recruiter_user', JSON.stringify(recruiterUser));
    } catch (e) {}
  }, [recruiterUser]);

  useEffect(() => {
    try {
      localStorage.setItem('auraats_institution_user', JSON.stringify(institutionUser));
    } catch (e) {}
  }, [institutionUser]);

  const [studentTab, setStudentTab] = useState<'feed' | 'resume' | 'skillgap' | 'applications' | 'notifications' | 'settings'>('feed');
  const [recruiterTab, setRecruiterTab] = useState<'candidates' | 'jobs' | 'notifications' | 'analytics' | 'company'>('candidates');

  const [jobs, setJobs] = useState<Job[]>(() => {
    const saved = localStorage.getItem('auraats_jobs');
    if (saved) {
      try { return JSON.parse(saved); } catch (e) {}
    }
    return INITIAL_JOBS;
  });

  const [candidates, setCandidates] = useState<any[]>(() => {
    const saved = localStorage.getItem('auraats_candidates');
    if (saved) {
      try { return JSON.parse(saved); } catch (e) {}
    }
    return INITIAL_CANDIDATE_POOL;
  });

  const [applications, setApplications] = useState<JobApplication[]>(() => {
    const saved = localStorage.getItem('auraats_applications');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed.filter(
            (a) =>
              a &&
              a.id &&
              !a.id.includes('mock') &&
              a.id !== 'app_01' &&
              a.id !== 'app_cand_01' &&
              a.id !== 'app_student_01'
          );
        }
      } catch (e) {}
    }
    return INITIAL_APPLICATIONS;
  });

  const [notifications, setNotifications] = useState<NotificationMessage[]>(() => {
    const saved = localStorage.getItem('auraats_notifications');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        // ignore
      }
    }
    return INITIAL_NOTIFICATIONS;
  });

  useEffect(() => {
    localStorage.setItem('auraats_jobs', JSON.stringify(jobs));
  }, [jobs]);

  useEffect(() => {
    localStorage.setItem('auraats_candidates', JSON.stringify(candidates));
  }, [candidates]);

  useEffect(() => {
    localStorage.setItem('auraats_applications', JSON.stringify(applications));
  }, [applications]);

  useEffect(() => {
    localStorage.setItem('auraats_notifications', JSON.stringify(notifications));
  }, [notifications]);

  // Initial Sync with MongoDB Atlas Cluster
  useEffect(() => {
    // Sync Jobs from DB
    fetch('/api/jobs')
      .then((res) => res.json())
      .then((data) => {
        if (data.success && Array.isArray(data.jobs) && data.jobs.length > 0) {
          setJobs(data.jobs);
        } else if (data.success && Array.isArray(data.jobs) && data.jobs.length === 0) {
          // Seed initial jobs to MongoDB Atlas if collection is fresh
          INITIAL_JOBS.forEach((job) => {
            fetch('/api/jobs', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(job),
            }).catch(() => {});
          });
        }
      })
      .catch(() => {});

    // Sync Candidates from DB
    fetch('/api/candidates')
      .then((res) => res.json())
      .then((data) => {
        if (data.success && Array.isArray(data.candidates) && data.candidates.length > 0) {
          setCandidates(data.candidates);
        }
      })
      .catch(() => {});

    // Sync Applications from DB
    fetch('/api/applications')
      .then((res) => res.json())
      .then((data) => {
        if (data.success && Array.isArray(data.applications)) {
          setApplications(data.applications);
        }
      })
      .catch(() => {});

    // Sync Notifications from DB
    fetch('/api/notifications')
      .then((res) => res.json())
      .then((data) => {
        if (data.success && Array.isArray(data.notifications) && data.notifications.length > 0) {
          setNotifications(data.notifications);
        }
      })
      .catch(() => {});

    // Sync Live Student User Profile from MongoDB Atlas
    if (studentUser && studentUser.id) {
      fetch(`/api/auth/user/${studentUser.id}`)
        .then((res) => res.json())
        .then((data) => {
          if (data.success && data.user && data.user.studentProfile) {
            setStudentUser((prev) => {
              const updated = {
                ...prev,
                name: data.user.name || prev.name,
                avatar: data.user.avatar || prev.avatar,
                studentProfile: {
                  ...(prev.studentProfile || {}),
                  ...data.user.studentProfile,
                },
              };
              localStorage.setItem('auraats_student_user', JSON.stringify(updated));
              return updated;
            });
          }
        })
        .catch(() => {});
    }

    // Sync Live Recruiter User Profile from MongoDB Atlas
    if (recruiterUser && recruiterUser.id) {
      fetch(`/api/auth/user/${recruiterUser.id}`)
        .then((res) => res.json())
        .then((data) => {
          if (data.success && data.user && data.user.recruiterProfile) {
            setRecruiterUser((prev) => {
              const updated = {
                ...prev,
                name: data.user.name || prev.name,
                avatar: data.user.avatar || prev.avatar,
                recruiterProfile: {
                  ...(prev.recruiterProfile || {}),
                  ...data.user.recruiterProfile,
                },
              };
              localStorage.setItem('auraats_recruiter_user', JSON.stringify(updated));
              return updated;
            });
          }
        })
        .catch(() => {});
    }

    // Sync Live Institution User Profile from MongoDB Atlas
    if (institutionUser && institutionUser.id) {
      fetch(`/api/auth/user/${institutionUser.id}`)
        .then((res) => res.json())
        .then((data) => {
          if (data.success && data.user && data.user.institutionProfile) {
            const isStaleBerkeley =
              data.user.id === 'usr_institution_01' &&
              (data.user.name?.includes('Berkeley') || data.user.email === 'curriculum.dean@berkeley-tech.edu');
            if (!isStaleBerkeley) {
              setInstitutionUser((prev) => {
                const updated = {
                  ...prev,
                  name: data.user.name || prev.name,
                  email: data.user.email || prev.email,
                  avatar: data.user.avatar || prev.avatar,
                  institutionProfile: {
                    ...(prev.institutionProfile || {}),
                    ...data.user.institutionProfile,
                  },
                };
                localStorage.setItem('auraats_institution_user', JSON.stringify(updated));
                return updated;
              });
            }
          }
        })
        .catch(() => {});
    }
  }, []);

  // Strict RBAC Data Scoping & Multi-Tenant Isolation
  const isDemoRecruiter = useMemo(() => {
    return recruiterUser.email?.toLowerCase() === 'sarah.j@techforge.io' || recruiterUser.id === 'usr_recruiter_01';
  }, [recruiterUser.email, recruiterUser.id]);

  const recruiterJobs = useMemo(() => {
    if (isDemoRecruiter) {
      return jobs.filter((j) => j.recruiterId === 'usr_recruiter_01' || j.recruiterId === recruiterUser.id);
    }
    return jobs.filter(
      (j) =>
        j.recruiterId === recruiterUser.id ||
        (j.recruiterEmail && j.recruiterEmail.toLowerCase() === recruiterUser.email.toLowerCase())
    );
  }, [jobs, recruiterUser.id, recruiterUser.email, isDemoRecruiter]);

  const recruiterCandidates = useMemo(() => {
    const recruiterJobIdSet = new Set(recruiterJobs.map((j) => j.id));
    if (recruiterJobIdSet.size === 0) return [];

    const result: any[] = [];
    const seenApplicantKeys = new Set<string>();
    const seenIdentityKeys = new Set<string>();

    const getIdentityKeys = (c: any): string[] => {
      const keys: string[] = [];
      const email = (c.email || '').trim().toLowerCase();
      if (email && email !== 'not detected' && email !== 'candidate@example.com' && !email.endsWith('@auraats.internal')) {
        keys.push(`email:${email}`);
      }
      if (c.id) {
        keys.push(`id:${c.id}`);
      }
      if (keys.length === 0) {
        keys.push(`name:${(c.name || c.fullName || '').toLowerCase()}`);
      }
      return keys;
    };

    const getIdentityKey = (c: any) => getIdentityKeys(c)[0];

    const hasSeenCandidate = (c: any) => getIdentityKeys(c).some((k) => seenIdentityKeys.has(k));
    const markCandidateSeen = (c: any) => getIdentityKeys(c).forEach((k) => seenIdentityKeys.add(k));

    const computeScoreForJob = (c: any, job: Job) => {
      const resumeObj = c.resume || c.parsedResume || null;
      const sp = c.studentProfile;
      if (sp) {
        const syncedProfile: any = {
          ...sp,
          headline: sp.headline ?? '',
          bio: sp.bio ?? '',
          desiredRole: sp.desiredRole ?? '',
          location: sp.location ?? '',
          skills: Array.isArray(sp.skills) ? sp.skills : [],
          experienceYears: Number(sp.experienceYears ?? 0),
          workHistory: Array.isArray(sp.workHistory) ? sp.workHistory : [],
          education: Array.isArray(sp.education) ? sp.education : [],
          projects: Array.isArray(sp.projects) ? sp.projects : [],
          certifications: Array.isArray(sp.certifications) ? sp.certifications : [],
          vectorEmbedding: sp.vectorEmbedding,
          vectorModel: sp.vectorModel,
        };
        return calculateInstantSkillGap(resumeObj, job, syncedProfile).overallMatchScore;
      }
      const fallbackProfile: any = {
        headline: c.headline || c.title || '',
        phone: c.phone || '',
        location: c.location || '',
        bio: c.bio || resumeObj?.summary || '',
        experienceYears: Number(c.experienceYears ?? c.totalExperienceYears ?? 0),
        desiredRole: c.headline || c.title || '',
        desiredMinSalary: 0,
        workStatus: c.workStatus || 'open_to_work',
        currentCompany: c.currentCompany || '',
        skills: Array.from(new Set([
          ...(Array.isArray(c.skills) ? c.skills : []),
          ...(resumeObj?.extractedSkills?.technical || []),
          ...(resumeObj?.extractedSkills?.tools || []),
        ])),
        education: c.education || resumeObj?.education || [],
        workHistory: c.workHistory || c.workExperience || resumeObj?.workExperience || [],
        projects: c.projects || resumeObj?.projects || [],
        certifications: c.certifications || resumeObj?.certifications || [],
        vectorEmbedding: c.vectorEmbedding || resumeObj?.vectorEmbedding,
        vectorModel: c.vectorModel || resumeObj?.vectorModel,
      };
      return calculateInstantSkillGap(resumeObj, job, fallbackProfile).overallMatchScore;
    };

    // 1. Include direct applicants for any of this recruiter's jobs
    for (const c of candidates) {
      if (!c || !c.appliedJobId || !recruiterJobIdSet.has(c.appliedJobId)) continue;
      const appKey = `${getIdentityKey(c)}::${c.appliedJobId}`;
      if (seenApplicantKeys.has(appKey)) continue;
      seenApplicantKeys.add(appKey);
      markCandidateSeen(c);

      const matchedJob = recruiterJobs.find((j) => j.id === c.appliedJobId);
      const matchingApp = applications.find(
        (a) =>
          a.jobId === c.appliedJobId &&
          (a.candidateId === c.id || (c.email && a.candidateEmail?.toLowerCase() === c.email.toLowerCase()))
      );
      const computedScore = matchedJob
        ? computeScoreForJob(c, matchedJob)
        : typeof c.matchScore === 'number'
        ? c.matchScore
        : 0;

      result.push({
        ...c,
        matchScore: computedScore,
        status: matchingApp?.status || c.status || 'Under Review',
        recruiterFeedback: matchingApp?.recruiterFeedback || c.recruiterFeedback,
        interviewDate: matchingApp?.interviewDate || c.interviewDate,
        interviewNote: matchingApp?.interviewNote || c.interviewNote,
        meetingLink: matchingApp?.meetingLink || c.meetingLink,
        candidateResponseStatus: matchingApp?.candidateResponseStatus || c.candidateResponseStatus,
        candidateResponseNote: matchingApp?.candidateResponseNote || c.candidateResponseNote,
        isTalentPoolMatch: false,
      });
    }

    // 2. Include applications from MongoDB applications collection whose job belongs to this recruiter
    for (const app of applications) {
      if (!app || !app.jobId || !recruiterJobIdSet.has(app.jobId)) continue;
      const emailKey = app.candidateEmail ? `email:${app.candidateEmail.toLowerCase()}` : `id:${app.candidateId}`;
      const appKey = `${emailKey}::${app.jobId}`;
      if (seenApplicantKeys.has(appKey)) continue;

      const baseCand = candidates.find(
        (c) =>
          c.id === app.candidateId ||
          (app.candidateEmail && c.email?.toLowerCase() === app.candidateEmail.toLowerCase())
      );
      if (!baseCand) continue;
      seenApplicantKeys.add(appKey);
      markCandidateSeen(baseCand);

      const matchedJob = recruiterJobs.find((j) => j.id === app.jobId);
      const score = matchedJob
        ? computeScoreForJob(baseCand, matchedJob)
        : typeof app.matchScoreAtApplication === 'number'
        ? app.matchScoreAtApplication
        : 0;

      result.push({
        ...baseCand,
        appliedJobId: app.jobId,
        appliedAt: app.appliedAt,
        matchScore: score,
        status: app.status || 'Applied',
        coverNote: app.coverNote || baseCand.coverNote,
        recruiterFeedback: app.recruiterFeedback,
        interviewDate: app.interviewDate,
        interviewNote: app.interviewNote,
        meetingLink: app.meetingLink,
        candidateResponseStatus: app.candidateResponseStatus,
        candidateResponseNote: app.candidateResponseNote,
        isTalentPoolMatch: false,
      });
    }

    // 3. Auto-match verified Talent Pool candidates against the recruiter's active posted jobs
    for (const c of candidates) {
      if (!c || (!c.id && !c.email && !c.name && !c.fullName)) continue;
      if (hasSeenCandidate(c)) continue;
      markCandidateSeen(c);

      const candWorkStatus = c.workStatus || c.studentProfile?.workStatus || 'open_to_work';
      if (candWorkStatus === 'already_working') {
        result.push({
          ...c,
          workStatus: 'already_working',
          appliedJobId: recruiterJobs[0].id,
          matchScore: 0,
          jobMatchScores: {},
          status: 'Under Review',
          isTalentPoolMatch: true,
        });
        continue;
      }

      const jobMatchScores: Record<string, number> = {};
      let bestJob = recruiterJobs[0];
      let bestScore = -1;

      for (const job of recruiterJobs) {
        const score = computeScoreForJob(c, job);
        jobMatchScores[job.id] = score;
        if (score > bestScore) {
          bestScore = score;
          bestJob = job;
        }
      }

      const matchingApp = applications.find(
        (a) =>
          a.jobId === bestJob.id &&
          (a.candidateId === c.id || (c.email && a.candidateEmail?.toLowerCase() === c.email.toLowerCase()))
      );

      result.push({
        ...c,
        workStatus: candWorkStatus,
        appliedJobId: bestJob.id,
        matchScore: Math.max(0, bestScore),
        jobMatchScores,
        status: matchingApp?.status || c.status || 'Under Review',
        recruiterFeedback: matchingApp?.recruiterFeedback || c.recruiterFeedback,
        interviewDate: matchingApp?.interviewDate || c.interviewDate,
        interviewNote: matchingApp?.interviewNote || c.interviewNote,
        meetingLink: matchingApp?.meetingLink || c.meetingLink,
        candidateResponseStatus: matchingApp?.candidateResponseStatus || c.candidateResponseStatus,
        candidateResponseNote: matchingApp?.candidateResponseNote || c.candidateResponseNote,
        isTalentPoolMatch: !matchingApp,
      });
    }

    return result.sort((a, b) => (b.matchScore ?? 0) - (a.matchScore ?? 0));
  }, [candidates, applications, recruiterJobs]);

  const syncMessagesAndAppsFromDB = async () => {
    try {
      const [notifRes, appRes, candRes, jobRes] = await Promise.all([
        fetch('/api/notifications').then((r) => r.json()).catch(() => null),
        fetch('/api/applications').then((r) => r.json()).catch(() => null),
        fetch('/api/candidates').then((r) => r.json()).catch(() => null),
        fetch('/api/jobs').then((r) => r.json()).catch(() => null),
      ]);
      if (notifRes?.success && Array.isArray(notifRes.notifications) && notifRes.notifications.length > 0) {
        setNotifications(notifRes.notifications);
      }
      if (appRes?.success && Array.isArray(appRes.applications)) {
        setApplications(appRes.applications);
      }
      if (candRes?.success && Array.isArray(candRes.candidates) && candRes.candidates.length > 0) {
        setCandidates(candRes.candidates);
      }
      if (jobRes?.success && Array.isArray(jobRes.jobs) && jobRes.jobs.length > 0) {
        setJobs(jobRes.jobs);
      }
    } catch {
      // Ignore transient network errors
    }
  };

  useEffect(() => {
    if (!isAuthenticated) return;
    const intervalId = window.setInterval(() => {
      syncMessagesAndAppsFromDB();
    }, 12000);
    return () => window.clearInterval(intervalId);
  }, [isAuthenticated]);

  const isRecruiterIncoming = (n: NotificationMessage) => {
    if (n.recipientRole !== 'recruiter') return false;
    if (isDemoRecruiter) {
      return (
        n.recipientEmail === 'recruiter@techforge.io' ||
        n.recipientEmail === 'sarah.j@techforge.io' ||
        n.recipientId === 'usr_recruiter_01' ||
        !n.recipientEmail
      );
    }
    const rEmail = (recruiterUser.email || '').toLowerCase();
    return Boolean(
      (n.recipientEmail && rEmail && n.recipientEmail.toLowerCase() === rEmail) ||
        (n.recipientId && n.recipientId === recruiterUser.id)
    );
  };

  const isRecruiterSent = (n: NotificationMessage) => {
    if (n.senderRole !== 'recruiter') return false;
    if (isDemoRecruiter) {
      return (
        n.senderEmail === 'recruiter@techforge.io' ||
        n.senderEmail === 'sarah.j@techforge.io' ||
        n.senderId === 'usr_recruiter_01' ||
        n.senderId === recruiterUser.id
      );
    }
    const rEmail = (recruiterUser.email || '').toLowerCase();
    return Boolean(
      (n.senderEmail && rEmail && n.senderEmail.toLowerCase() === rEmail) ||
        (n.senderId && n.senderId === recruiterUser.id)
    );
  };

  const recruiterNotifications = useMemo(() => {
    return notifications.filter((n) => isRecruiterIncoming(n) || isRecruiterSent(n));
  }, [notifications, recruiterUser.email, recruiterUser.id, isDemoRecruiter]);

  const isDemoStudent = useMemo(() => {
    return studentUser.email?.toLowerCase() === 'alex.morgan@email.com' || studentUser.id === 'usr_student_01';
  }, [studentUser.email, studentUser.id]);

  const studentApplications = useMemo(() => {
    return applications.filter((app) => {
      if (!app || !app.id) return false;
      if (app.id === 'app_01' || app.id === 'app_cand_01' || app.id.includes('mock')) {
        return isDemoStudent;
      }
      if (app.candidateId && app.candidateId === studentUser.id) return true;
      if (app.candidateEmail && studentUser.email && app.candidateEmail.toLowerCase() === studentUser.email.toLowerCase()) return true;
      return false;
    });
  }, [applications, studentUser.id, studentUser.email, isDemoStudent]);

  const isStudentIncoming = (n: NotificationMessage) => {
    if (n.recipientRole && n.recipientRole !== 'student') return false;
    if (isDemoStudent) {
      return (
        n.recipientEmail === 'alex.morgan@email.com' ||
        n.candidateId === 'usr_student_01' ||
        n.recipientId === 'usr_student_01' ||
        !n.recipientEmail
      );
    }
    const sEmail = (studentUser.email || '').toLowerCase();
    return Boolean(
      (n.recipientEmail && sEmail && n.recipientEmail.toLowerCase() === sEmail) ||
        n.candidateId === studentUser.id ||
        n.recipientId === studentUser.id
    );
  };

  const isStudentSent = (n: NotificationMessage) => {
    if (n.senderRole !== 'student') return false;
    if (isDemoStudent) {
      return (
        n.senderEmail === 'alex.morgan@email.com' ||
        n.senderId === 'usr_student_01' ||
        n.senderId === studentUser.id
      );
    }
    const sEmail = (studentUser.email || '').toLowerCase();
    return Boolean(
      (n.senderEmail && sEmail && n.senderEmail.toLowerCase() === sEmail) ||
        (n.senderId && n.senderId === studentUser.id)
    );
  };

  const studentNotifications = useMemo(() => {
    return notifications.filter((n) => isStudentIncoming(n) || isStudentSent(n));
  }, [notifications, studentUser.email, studentUser.id, isDemoStudent]);

  const activeUserUnreadCount = useMemo(() => {
    if (currentRole === 'student') {
      return studentNotifications.filter((n) => !n.read && isStudentIncoming(n)).length;
    }
    if (currentRole === 'recruiter') {
      return recruiterNotifications.filter((n) => !n.read && isRecruiterIncoming(n)).length;
    }
    return 0;
  }, [currentRole, studentNotifications, recruiterNotifications]);

  const handleMarkNotificationAsRead = (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
    fetch(`/api/notifications/${id}/read`, { method: 'PATCH' }).catch(() => {});
  };

  const handleSendReply = (notificationId: string, replyMessage: string) => {
    const targetNotif = notifications.find((n) => n.id === notificationId);
    if (!targetNotif) return;

    const senderRole: UserRole = currentRole === 'recruiter' ? 'recruiter' : 'student';
    const senderName = senderRole === 'student' ? studentUser.name : recruiterUser.name;
    const senderEmail = senderRole === 'student' ? studentUser.email : recruiterUser.email;
    const senderId = senderRole === 'student' ? studentUser.id : recruiterUser.id;
    const senderAvatar = senderRole === 'student' ? studentUser.avatar : recruiterUser.avatar;

    const newReply = {
      id: 'reply_' + Date.now(),
      senderRole,
      senderName,
      senderEmail,
      senderId,
      senderAvatar,
      message: replyMessage,
      timestamp: new Date().toISOString(),
    };

    // Update existing thread & mark as read
    setNotifications((prev) =>
      prev.map((n) =>
        n.id === notificationId
          ? { ...n, read: true, replies: [...(n.replies || []), newReply] }
          : n
      )
    );
    fetch(`/api/notifications/${notificationId}/reply`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reply: newReply }),
    }).catch(() => {});

    // Determine reciprocal recipient (avoid replying to oneself when commenting on a Sent message)
    const isReplyingToOwnSentMsg = targetNotif.senderRole === senderRole;
    const reciprocalRecipientRole: UserRole = senderRole === 'student' ? 'recruiter' : 'student';
    const matchedJob = jobs.find((j) => j.id === targetNotif.jobId);
    const matchedCand = candidates.find(
      (c) =>
        c.id === targetNotif.candidateId ||
        (targetNotif.senderEmail && c.email?.toLowerCase() === targetNotif.senderEmail.toLowerCase())
    );

    const reciprocalEmail = isReplyingToOwnSentMsg
      ? targetNotif.recipientEmail
      : (targetNotif.senderEmail ||
        (reciprocalRecipientRole === 'recruiter'
          ? (matchedJob?.recruiterEmail || 'sarah.j@techforge.io')
          : (targetNotif.recipientEmail || matchedCand?.email)));

    const reciprocalId = isReplyingToOwnSentMsg
      ? targetNotif.recipientId
      : (targetNotif.senderId ||
        (reciprocalRecipientRole === 'recruiter'
          ? (matchedJob?.recruiterId || 'usr_recruiter_01')
          : (targetNotif.candidateId || matchedCand?.id)));

    const cleanSubject = targetNotif.subject.startsWith('Re: ')
      ? targetNotif.subject
      : `Re: ${targetNotif.subject}`;

    const newNotif: NotificationMessage = {
      id: 'notif_' + Date.now(),
      recipientRole: reciprocalRecipientRole,
      recipientEmail: reciprocalEmail,
      recipientId: reciprocalId,
      senderRole,
      senderName,
      senderEmail,
      senderId,
      senderAvatar,
      subject: cleanSubject,
      content: replyMessage,
      type: 'INQUIRY',
      jobId: targetNotif.jobId,
      jobTitle: targetNotif.jobTitle || matchedJob?.title,
      candidateId: senderRole === 'student' ? studentUser.id : (targetNotif.candidateId || reciprocalId),
      candidateName: senderRole === 'student' ? studentUser.name : (targetNotif.candidateName || matchedCand?.name),
      threadId: targetNotif.threadId || targetNotif.id,
      timestamp: new Date().toISOString(),
      read: false,
    };

    setNotifications((prev) => [newNotif, ...prev]);
    fetch('/api/notifications', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newNotif),
    }).catch(() => {});
    showToast('Reply delivered and saved to MongoDB Atlas!');
  };

  const handleSendNewMessage = (msg: Partial<NotificationMessage>) => {
    const senderRole: UserRole = msg.senderRole || (currentRole === 'recruiter' ? 'recruiter' : 'student');
    const senderName = msg.senderName || (senderRole === 'student' ? studentUser.name : recruiterUser.name);
    const senderEmail = msg.senderEmail || (senderRole === 'student' ? studentUser.email : recruiterUser.email);
    const senderId = msg.senderId || (senderRole === 'student' ? studentUser.id : recruiterUser.id);
    const senderAvatar = msg.senderAvatar || (senderRole === 'student' ? studentUser.avatar : recruiterUser.avatar);

    const recipientRole: UserRole = msg.recipientRole || (senderRole === 'student' ? 'recruiter' : 'student');
    const matchedJob = msg.jobId ? jobs.find((j) => j.id === msg.jobId) : undefined;
    if (senderRole === 'student' && matchedJob) {
      const analysis = studentUser.studentProfile
        ? calculateInstantSkillGap(studentUser.studentProfile?.resume || null, matchedJob, studentUser.studentProfile)
        : null;
      const computedScore = analysis ? analysis.overallMatchScore : 0;
      if (computedScore < 90) {
        showToast(`Direct recruiter inquiry is locked below 90% match (your match: ${computedScore}%).`);
        return;
      }
    }
    const recipientEmail =
      msg.recipientEmail ||
      (recipientRole === 'recruiter'
        ? (matchedJob?.recruiterEmail || 'sarah.j@techforge.io')
        : undefined);
    const recipientId =
      msg.recipientId ||
      (recipientRole === 'recruiter'
        ? (matchedJob?.recruiterId || 'usr_recruiter_01')
        : msg.candidateId);

    const newId = 'notif_' + Date.now();
    const newNotif: NotificationMessage = {
      id: newId,
      recipientRole,
      recipientEmail,
      recipientId,
      senderRole,
      senderName,
      senderEmail,
      senderId,
      senderAvatar,
      subject: msg.subject || 'Direct Inquiry',
      content: msg.content || '',
      type: msg.type || 'INQUIRY',
      jobId: msg.jobId,
      jobTitle: msg.jobTitle || matchedJob?.title,
      candidateId: msg.candidateId || (senderRole === 'student' ? studentUser.id : undefined),
      candidateName: msg.candidateName || (senderRole === 'student' ? studentUser.name : undefined),
      threadId: newId,
      timestamp: new Date().toISOString(),
      read: false,
    };

    setNotifications((prev) => [newNotif, ...prev]);
    fetch('/api/notifications', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newNotif),
    }).catch(() => {});
    showToast('Direct message delivered and saved to MongoDB Atlas!');
  };

  const [developerProfile, setDeveloperProfile] = useState<DeveloperProfile>(() => {
    const saved = localStorage.getItem('auraats_developer_profile');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed && JSON.stringify(parsed).includes('Gemini')) {
          return DEFAULT_DEVELOPER_PROFILE;
        }
        return parsed;
      } catch (e) {
        // ignore
      }
    }
    return DEFAULT_DEVELOPER_PROFILE;
  });

  const [isPostJobModalOpen, setIsPostJobModalOpen] = useState(false);
  const [selectedCandidateForModal, setSelectedCandidateForModal] = useState<any | null>(null);
  const [candidateDetailInitialTab, setCandidateDetailInitialTab] = useState<'parsed' | 'audit' | 'pdf_viewer' | 'interview' | 'action'>('parsed');
  const [isSwitchingPortal, setIsSwitchingPortal] = useState(false);
  const [isAdminLoginModalOpen, setIsAdminLoginModalOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalRole, setAuthModalRole] = useState<UserRole>('student');
  const [authModalTab, setAuthModalTab] = useState<'signin' | 'signup'>('signin');

  const [hasApiKey, setHasApiKey] = useState(false);
  const [isParsing, setIsParsing] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Fetch developer profile from server if available
  useEffect(() => {
    fetch('/api/admin/developer-profile')
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.profile) {
          setDeveloperProfile(data.profile);
          localStorage.setItem('auraats_developer_profile', JSON.stringify(data.profile));
        }
      })
      .catch((err) => console.log('Using local developer profile state', err));
  }, []);

  const handleUpdateDeveloperProfile = (updated: DeveloperProfile) => {
    setDeveloperProfile(updated);
    localStorage.setItem('auraats_developer_profile', JSON.stringify(updated));
    fetch('/api/admin/developer-profile', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ profile: updated }),
    }).catch((err) => console.error('Failed to save profile to server', err));
  };

  // Check Backend Health and Gemini Key presence
  useEffect(() => {
    fetch('/api/health')
      .then((res) => res.json())
      .then((data) => {
        if (data.hasGeminiKey) {
          setHasApiKey(true);
        }
      })
      .catch(() => setHasApiKey(false));
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Auth Actions
  const handleLogin = (user: User, role: UserRole) => {
    if (role === 'student') {
      setStudentUser(user);
    } else if (role === 'recruiter') {
      setRecruiterUser(user);
    } else if (role === 'institution') {
      setInstitutionUser(user);
    } else {
      setAdminUser(user);
    }
    setCurrentRole(role);
    setIsAuthenticated(true);
    setIsViewingLanding(false);
    setIsAuthModalOpen(false);
    setIsSwitchingPortal(false);
    setIsPostJobModalOpen(false);
    setSelectedCandidateForModal(null);
    const portalLabel =
      role === 'student'
        ? 'Student'
        : role === 'recruiter'
        ? 'Recruiter'
        : role === 'institution'
        ? 'Institution'
        : 'Admin';
    showToast(`Signed in successfully to ${portalLabel} Portal!`);
  };

  const handleSignOut = () => {
    setIsAuthenticated(false);
    setIsViewingLanding(true);
    setIsSwitchingPortal(false);
    setIsPostJobModalOpen(false);
    setSelectedCandidateForModal(null);
    localStorage.removeItem('auraats_is_authenticated');
    localStorage.removeItem('auraats_student_user');
    localStorage.removeItem('auraats_recruiter_user');
    localStorage.removeItem('auraats_institution_user');
    showToast('Signed out successfully. Session closed.');
  };

  // Student Actions
  const handleApplyJob = (jobId: string, coverNote: string) => {
    const job = jobs.find((j) => j.id === jobId);
    if (!job) return;

    const existing = applications.find((a) => a.jobId === jobId && a.candidateId === studentUser.id);
    if (existing) {
      showToast('You have already applied to this job posting!');
      return;
    }

    const liveAnalysis = studentUser.studentProfile
      ? calculateInstantSkillGap(studentUser.studentProfile?.resume || null, job, studentUser.studentProfile)
      : null;
    const computedScore = liveAnalysis ? liveAnalysis.overallMatchScore : 0;
    if (computedScore < 80) {
      showToast(`Application locked: ${computedScore}% match is below the 80% minimum threshold.`);
      return;
    }

    const newApp: JobApplication = {
      id: 'app_' + Date.now(),
      jobId,
      candidateId: studentUser.id,
      candidateEmail: studentUser.email,
      jobTitle: job.title,
      companyName: job.companyName,
      appliedAt: new Date().toISOString(),
      matchScoreAtApplication: computedScore,
      status: 'Applied',
      coverNote,
    };

    setApplications([newApp, ...applications]);

    // Also add to candidate pool for recruiter view
    const newCandEntry = {
      id: studentUser.id,
      name: studentUser.name,
      email: studentUser.email,
      headline: studentUser.studentProfile?.headline || 'Software Candidate',
      avatar: studentUser.avatar,
      resume: studentUser.studentProfile?.resume,
      appliedJobId: jobId,
      matchScore: computedScore,
      status: 'Applied' as const,
      workStatus: studentUser.studentProfile?.workStatus || 'open_to_work',
      currentCompany: studentUser.studentProfile?.currentCompany || '',
      appliedAt: new Date().toISOString(),
      coverNote,
    };

    setCandidates([newCandEntry, ...candidates]);
    showToast(`Successfully submitted application for ${job.title}!`);

    // Notify the specific recruiter who posted this job
    if (job.recruiterId || job.recruiterEmail) {
      const recruiterNotif: NotificationMessage = {
        id: 'notif_' + Date.now(),
        recipientRole: 'recruiter',
        recipientEmail: job.recruiterEmail || (job.recruiterId === 'usr_recruiter_01' ? 'sarah.j@techforge.io' : undefined),
        recipientId: job.recruiterId,
        senderRole: 'student',
        senderName: studentUser.name,
        senderEmail: studentUser.email,
        senderId: studentUser.id,
        subject: `New Application Received: ${studentUser.name} applied for ${job.title}`,
        content: coverNote || `${studentUser.name} has submitted their resume and profile for ${job.title}. ATS Match Score: ${computedScore}%.`,
        type: 'INQUIRY',
        jobId,
        jobTitle: job.title,
        candidateId: studentUser.id,
        candidateName: studentUser.name,
        timestamp: new Date().toISOString(),
        read: false,
      };
      setNotifications((prev) => [recruiterNotif, ...prev]);
      fetch('/api/notifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(recruiterNotif),
      }).catch(() => {});
    }

    // Sync to MongoDB Atlas backend
    fetch('/api/applications', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newApp),
    }).catch((err) => console.warn('Application sync to DB note:', err));

    fetch('/api/candidates', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newCandEntry),
    }).catch((err) => console.warn('Candidate sync to DB note:', err));
  };

  const handleWithdrawApplication = (appId: string) => {
    setApplications((prev) => prev.filter((a) => a.id !== appId));
    showToast('Application withdrawn successfully.');
    fetch(`/api/applications/${appId}`, { method: 'DELETE' }).catch(() => {});
  };

  const handleUpdateResume = (parsedResume: ParsedResume) => {
    const updatedSkills = Array.from(new Set([
      ...(parsedResume.extractedSkills?.technical || []),
      ...(studentUser.studentProfile?.skills || [])
    ]));

    const baseProf = studentUser.studentProfile || {
      headline: '',
      phone: '',
      location: '',
      bio: '',
      experienceYears: 0,
      desiredRole: '',
      desiredMinSalary: 0,
      workStatus: 'open_to_work',
      currentCompany: '',
      skills: [],
      education: [],
      workHistory: [],
    };

    const updatedProfile = {
      ...baseProf,
      headline: baseProf.headline || 'Software Engineering Candidate',
      phone: baseProf.phone || '',
      location: baseProf.location || '',
      bio: baseProf.bio || '',
      experienceYears: baseProf.experienceYears || 0,
      desiredRole: baseProf.desiredRole || 'Software Engineer',
      education: baseProf.education || [],
      workHistory: baseProf.workHistory || [],
      resume: parsedResume,
      skills: updatedSkills,
    };

    const updatedStudent: User = {
      ...studentUser,
      studentProfile: updatedProfile,
    };

    setStudentUser(updatedStudent);
    localStorage.setItem('auraats_student_user', JSON.stringify(updatedStudent));

    // Sync to candidates state in real time with recalculated match scores
    setCandidates((prev) =>
      prev.map((c) => {
        const isMatch =
          c.id === studentUser.id ||
          c.id === 'usr_cand_01' ||
          c.id === 'c1' ||
          c.email?.toLowerCase() === studentUser.email?.toLowerCase();

        if (isMatch) {
          const appliedJob = jobs.find((j) => j.id === c.appliedJobId);
          let dynamicMatchScore = c.matchScore;
          if (appliedJob) {
            const freshAnalysis = calculateInstantSkillGap(parsedResume, appliedJob, updatedProfile);
            dynamicMatchScore = freshAnalysis.overallMatchScore;
          }

          return {
            ...c,
            resume: parsedResume,
            parsedResume,
            skills: updatedSkills,
            matchScore: dynamicMatchScore,
            studentProfile: updatedProfile,
          };
        }
        return c;
      })
    );

    // Sync with MongoDB Atlas backend
    fetch('/api/auth/update-profile', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId: studentUser.id,
        email: studentUser.email,
        name: studentUser.name,
        avatar: studentUser.avatar,
        studentProfile: updatedProfile,
      }),
    }).catch(() => {});

    showToast(`Resume "${parsedResume.fileName}" parsed & ATS score updated (${parsedResume.atsHealthScore}%)`);
  };

  const handleUpdateStudentProfile = (updatedProfile: any) => {
    let finalStudentUser: User | null = null;
    setStudentUser((prevUser) => {
      const baseProfile = prevUser.studentProfile || {
        headline: '',
        phone: '',
        location: '',
        bio: '',
        experienceYears: 0,
        desiredRole: '',
        desiredMinSalary: 0,
        workStatus: 'open_to_work',
        currentCompany: '',
        privacyMode: 'public',
        emailAlerts: true,
        savedJobIds: [],
        portfolioUrl: '',
        githubUrl: '',
        linkedinUrl: '',
        skills: [],
        education: [],
        workHistory: [],
        projects: [],
        certifications: [],
        resume: null,
      };

      // Cleanly separate top-level user fields from studentProfile
      const { name, avatar, ...restProfile } = updatedProfile;

      const newStudentUser: User = {
        ...prevUser,
        name: name !== undefined ? name : prevUser.name,
        avatar: avatar !== undefined ? avatar : prevUser.avatar,
        studentProfile: {
          ...baseProfile,
          ...restProfile,
        },
      };

      finalStudentUser = newStudentUser;
      localStorage.setItem('auraats_student_user', JSON.stringify(newStudentUser));
      return newStudentUser;
    });

    // Sync to candidates state in real time for recruiter talent pool & recalculate match scores against applied job
    setCandidates((prev) =>
      prev.map((c) => {
        const isMatch =
          c.id === studentUser.id ||
          c.id === 'usr_cand_01' ||
          c.id === 'c1' ||
          c.email?.toLowerCase() === studentUser.email?.toLowerCase() ||
          c.name?.toLowerCase() === studentUser.name?.toLowerCase();

        if (isMatch) {
          const updatedStudentProfile = {
            ...(studentUser.studentProfile || {}),
            ...updatedProfile,
          };

          // Find candidate's applied job to dynamically recalculate calibrated ATS match score
          const appliedJob = jobs.find((j) => j.id === c.appliedJobId);
          let dynamicMatchScore = c.matchScore;
          if (appliedJob) {
            const freshAnalysis = calculateInstantSkillGap(
              updatedStudentProfile.resume || null,
              appliedJob,
              updatedStudentProfile
            );
            dynamicMatchScore = freshAnalysis.overallMatchScore;
          }

          return {
            ...c,
            name: updatedProfile.name || c.name,
            fullName: updatedProfile.name || c.fullName || c.name,
            avatar: updatedProfile.avatar || c.avatar,
            avatarUrl: updatedProfile.avatar || c.avatarUrl || c.avatar,
            workStatus: updatedProfile.workStatus || c.workStatus || 'open_to_work',
            currentCompany: updatedProfile.currentCompany ?? c.currentCompany ?? '',
            headline: updatedProfile.headline || c.headline,
            studentProfile: updatedStudentProfile,
            skills: updatedStudentProfile.skills || c.skills || [],
            experienceYears: Number(updatedStudentProfile.experienceYears ?? c.experienceYears ?? 0),
            matchScore: dynamicMatchScore,
          };
        }
        return c;
      })
    );

    const previousStatus = studentUser.studentProfile?.workStatus || 'open_to_work';
    if (updatedProfile.workStatus && updatedProfile.workStatus !== previousStatus) {
      if (updatedProfile.workStatus === 'already_working') {
        showToast(
          `Status updated: Already Working${updatedProfile.currentCompany ? ` at ${updatedProfile.currentCompany}` : ''}. Recruiter sourcing paused.`
        );
      } else {
        showToast('Status updated: Open to Work! You are now actively indexed in recruiter candidate pools.');
      }
    } else {
      showToast('Candidate settings and credentials saved successfully!');
    }
  };

  const handleWithdrawAllApplications = () => {
    const userAppIds = new Set(
      applications
        .filter((a) => a.candidateId === studentUser.id || (studentUser.email && a.candidateEmail?.toLowerCase() === studentUser.email.toLowerCase()))
        .map((a) => a.id)
    );
    setApplications((prev) => prev.filter((a) => !userAppIds.has(a.id)));
    userAppIds.forEach((id) => {
      fetch(`/api/applications/${id}`, { method: 'DELETE' }).catch(() => {});
    });
    showToast('All your applications have been withdrawn.');
  };

  const handleCandidateApplicationResponse = (
    appId: string,
    candidateResponseStatus: 'Accepted' | 'Declined' | 'Reschedule Requested' | 'Pending',
    note?: string,
    notifId?: string
  ) => {
    const app = appId ? applications.find((a) => a.id === appId) : undefined;
    const sourceNotif = notifId ? notifications.find((n) => n.id === notifId) : undefined;
    const resolvedJobId = app?.jobId || sourceNotif?.jobId;
    const resolvedCandId = app?.candidateId || sourceNotif?.candidateId || studentUser.id;
    const job = jobs.find((j) => j.id === resolvedJobId);

    if (appId && app) {
      setApplications((prev) =>
        prev.map((item) =>
          item.id === appId
            ? {
                ...item,
                candidateResponseStatus,
                candidateResponseNote: note || item.candidateResponseNote,
              }
            : item
        )
      );
      fetch(`/api/applications/${appId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          candidateResponseStatus,
          candidateResponseNote: note || app.candidateResponseNote,
        }),
      }).catch(() => {});
    }

    setCandidates((prev) =>
      prev.map((c) => {
        const matchesCand =
          (resolvedCandId && c.id === resolvedCandId) ||
          (studentUser.email && c.email?.toLowerCase() === studentUser.email.toLowerCase());
        const matchesJob = !resolvedJobId || c.appliedJobId === resolvedJobId;
        if (matchesCand && matchesJob) {
          const updatedCand = {
            ...c,
            candidateResponseStatus,
            candidateResponseNote: note || c.candidateResponseNote,
          };
          fetch('/api/candidates', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(updatedCand),
          }).catch(() => {});
          return updatedCand;
        }
        return c;
      })
    );

    if (notifId) {
      setNotifications((prev) =>
        prev.map((n) =>
          n.id === notifId
            ? {
                ...n,
                read: true,
                candidateResponseStatus,
                candidateResponseNote: note || n.candidateResponseNote,
              }
            : n
        )
      );
      fetch(`/api/notifications/${notifId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          read: true,
          candidateResponseStatus,
          candidateResponseNote: note || sourceNotif?.candidateResponseNote,
        }),
      }).catch(() => {});
    }

    // Trigger notification to Recruiter
    const autoNotif: NotificationMessage = {
      id: 'notif_' + Date.now(),
      recipientRole: 'recruiter',
      recipientEmail:
        sourceNotif?.senderEmail ||
        job?.recruiterEmail ||
        (job?.recruiterId === 'usr_recruiter_01' ? 'sarah.j@techforge.io' : 'sarah.j@techforge.io'),
      recipientId: sourceNotif?.senderId || job?.recruiterId || 'usr_recruiter_01',
      senderRole: 'student',
      senderName: studentUser.name,
      senderEmail: studentUser.email,
      senderId: studentUser.id,
      senderAvatar: studentUser.avatar,
      subject: `Candidate Interview Response: ${candidateResponseStatus} (${job?.title || sourceNotif?.jobTitle || 'Job Position'})`,
      content: `Candidate ${studentUser.name} has responded "${candidateResponseStatus}" regarding the interview for ${job?.title || sourceNotif?.jobTitle || 'the position'}.${
        note ? ` Note from candidate: "${note}"` : ''
      }`,
      type: 'INQUIRY',
      jobId: resolvedJobId,
      jobTitle: job?.title || sourceNotif?.jobTitle,
      candidateId: resolvedCandId,
      candidateName: studentUser.name,
      timestamp: new Date().toISOString(),
      read: false,
    };

    setNotifications((prev) => [autoNotif, ...prev]);
    fetch('/api/notifications', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(autoNotif),
    }).catch(() => {});
    showToast(`Interview response sent: "${candidateResponseStatus}"`);
  };

  // Recruiter Actions
  const handleUpdateCandidateStatus = (
    candidateId: string,
    jobId: string,
    newStatus: ApplicationStatus,
    feedback?: string,
    interviewDate?: string,
    interviewNote?: string,
    meetingLink?: string
  ) => {
    const job = jobs.find((j) => j.id === jobId);
    const cand =
      candidates.find((c) => c.id === candidateId && (!jobId || c.appliedJobId === jobId)) ||
      candidates.find((c) => c.id === candidateId || c.resume?.id === candidateId);
    const isInterview = newStatus === 'Interview Scheduled';

    setCandidates((prev) =>
      prev.map((c) =>
        (c.id === candidateId || (cand?.email && c.email?.toLowerCase() === cand.email.toLowerCase())) &&
        (!jobId || !c.appliedJobId || c.appliedJobId === jobId)
          ? {
              ...c,
              status: newStatus,
              coverNote: feedback || c.coverNote,
              recruiterFeedback: feedback || c.recruiterFeedback,
              interviewDate: interviewDate || c.interviewDate,
              interviewNote: interviewNote || c.interviewNote,
              meetingLink: meetingLink || c.meetingLink,
            }
          : c
      )
    );

    const matchingApp = applications.find(
      (a) =>
        (a.candidateId === candidateId ||
          (cand?.email && a.candidateEmail?.toLowerCase() === cand.email.toLowerCase())) &&
        (!jobId || a.jobId === jobId)
    );

    if (matchingApp) {
      setApplications((prev) =>
        prev.map((a) =>
          a.id === matchingApp.id
            ? {
                ...a,
                status: newStatus,
                recruiterFeedback: feedback || a.recruiterFeedback,
                interviewDate: interviewDate || a.interviewDate,
                interviewNote: interviewNote || a.interviewNote,
                meetingLink: meetingLink || a.meetingLink,
              }
            : a
        )
      );

      fetch(`/api/applications/${matchingApp.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: newStatus,
          recruiterFeedback: feedback || matchingApp.recruiterFeedback,
          interviewDate: interviewDate || matchingApp.interviewDate,
          interviewNote: interviewNote || matchingApp.interviewNote,
          meetingLink: meetingLink || matchingApp.meetingLink,
        }),
      }).catch(() => {});
    } else if ((isInterview || newStatus === 'Shortlisted' || newStatus === 'Offered') && cand) {
      // Create an application record in MongoDB so candidate-pool shortlists & interview invitations appear on student's dashboard
      const newTrackedApp: JobApplication = {
        id: 'app_' + Date.now(),
        jobId: jobId || cand.appliedJobId || jobs[0]?.id || 'general',
        candidateId,
        candidateEmail: cand.email,
        jobTitle: job?.title || 'Engineering Position',
        companyName: job?.companyName || recruiterUser.recruiterProfile?.companyName || recruiterUser.name,
        appliedAt: cand.appliedAt || new Date().toISOString(),
        matchScoreAtApplication: cand.matchScore || 90,
        status: newStatus,
        recruiterFeedback: feedback,
        interviewDate,
        interviewNote,
        meetingLink,
      };
      setApplications((prev) => [newTrackedApp, ...prev]);
      fetch('/api/applications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newTrackedApp),
      }).catch(() => {});
    }

    // Trigger notification to Candidate
    const autoNotif: NotificationMessage = {
      id: 'notif_' + Date.now(),
      recipientRole: 'student',
      recipientEmail: cand?.email,
      recipientId: candidateId,
      candidateId,
      candidateName: cand?.name || cand?.fullName || cand?.resume?.fullName,
      senderRole: 'recruiter',
      senderName: `${recruiterUser.name} (${job?.companyName || recruiterUser.recruiterProfile?.companyName || 'Recruiter Team'})`,
      senderEmail: recruiterUser.email,
      senderId: recruiterUser.id,
      senderAvatar: recruiterUser.avatar,
      subject: isInterview
        ? `🎉 Interview Invitation: ${job?.title || 'Job Position'}`
        : `Application Status Update: ${newStatus} for ${job?.title || 'Job Position'}`,
      content: isInterview
        ? interviewNote || `You have been invited for an interview for ${job?.title || 'this role'}!`
        : feedback || `Your application status for ${job?.title || 'this role'} has been updated to "${newStatus}".`,
      type: isInterview ? 'INVITATION' : 'STATUS_UPDATE',
      jobId,
      jobTitle: job?.title,
      interviewDate,
      meetingLink,
      timestamp: new Date().toISOString(),
      read: false,
    };

    setNotifications((prev) => [autoNotif, ...prev]);
    fetch('/api/notifications', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(autoNotif),
    }).catch(() => {});
    showToast(`Candidate status updated to "${newStatus}" & notification sent!`);

    if (cand && !cand.isTalentPoolMatch) {
      fetch('/api/candidates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...cand,
          status: newStatus,
          coverNote: feedback || cand.coverNote,
          recruiterFeedback: feedback || cand.recruiterFeedback,
          interviewDate: interviewDate || cand.interviewDate,
          interviewNote: interviewNote || cand.interviewNote,
          meetingLink: meetingLink || cand.meetingLink,
        }),
      }).catch(() => {});
    }
  };

  const [editingJobForModal, setEditingJobForModal] = useState<Job | null>(null);

  const handleJobCreated = (newJob: Job) => {
    setJobs([newJob, ...jobs]);
    showToast(`New job posting created: ${newJob.title}`);
    fetch('/api/jobs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newJob),
    }).catch((err) => console.warn('Job creation sync note:', err));
  };

  const handleJobUpdated = (updatedJob: Job) => {
    // RBAC check: only allowed if user is admin or owns the job
    if (currentRole === 'recruiter') {
      const existing = jobs.find((j) => j.id === updatedJob.id);
      if (existing && existing.recruiterId !== recruiterUser.id && !isDemoRecruiter) {
        showToast('Access Denied: You can only edit jobs posted by your organization.');
        return;
      }
    }
    setJobs((prev) => prev.map((j) => (j.id === updatedJob.id ? updatedJob : j)));
    showToast(`Job posting "${updatedJob.title}" updated successfully!`);
    fetch(`/api/jobs/${updatedJob.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updatedJob),
    }).catch((err) => console.warn('Job update sync note:', err));
  };

  const handleDeleteJob = (jobId: string) => {
    // RBAC check: only allowed if user is admin or owns the job
    if (currentRole === 'recruiter') {
      const existing = jobs.find((j) => j.id === jobId);
      if (existing && existing.recruiterId !== recruiterUser.id && !isDemoRecruiter) {
        showToast('Access Denied: You can only delete jobs posted by your organization.');
        return;
      }
    }
    setJobs((prev) => prev.filter((j) => j.id !== jobId));
    showToast('Job posting deleted successfully.');
    fetch(`/api/jobs/${jobId}`, {
      method: 'DELETE',
    }).catch((err) => console.warn('Job delete sync note:', err));
  };

  const handleQuickReset = () => {
    setJobs(INITIAL_JOBS);
    setCandidates(INITIAL_CANDIDATE_POOL);
    setApplications(INITIAL_APPLICATIONS);
    setStudentUser(MOCK_STUDENT_USER);
    setRecruiterUser(MOCK_RECRUITER_USER);
    setInstitutionUser(MOCK_INSTITUTION_USER);
    showToast('Demo state reset to clean initial defaults.');
  };

  const handleAdminLoginSuccess = (user: User) => {
    setAdminUser(user);
    setCurrentRole('admin');
    setIsAuthenticated(true);
    setIsViewingLanding(false);
    setIsAdminLoginModalOpen(false);
    showToast('Authenticated successfully as SaaS Systems Admin!');
  };

  const handleUpdateAvatar = (newAvatarUrl: string) => {
    if (currentRole === 'student') {
      const updated = { ...studentUser, avatar: newAvatarUrl };
      setStudentUser(updated);
      fetch('/api/auth/update-profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: studentUser.id, email: studentUser.email, name: studentUser.name, avatar: newAvatarUrl }),
      }).catch(() => {});
    } else if (currentRole === 'recruiter') {
      const updated = { ...recruiterUser, avatar: newAvatarUrl };
      setRecruiterUser(updated);
      fetch('/api/auth/update-profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: recruiterUser.id, email: recruiterUser.email, name: recruiterUser.name, avatar: newAvatarUrl }),
      }).catch(() => {});
    } else if (currentRole === 'institution') {
      const updated = { ...institutionUser, avatar: newAvatarUrl };
      setInstitutionUser(updated);
      fetch('/api/auth/update-profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: institutionUser.id, email: institutionUser.email, name: institutionUser.name, avatar: newAvatarUrl }),
      }).catch(() => {});
    } else {
      const updated = { ...adminUser, avatar: newAvatarUrl };
      setAdminUser(updated);
    }
    showToast('Profile picture updated & synced to database!');
  };

  const activeUser =
    currentRole === 'student'
      ? studentUser
      : currentRole === 'recruiter'
      ? recruiterUser
      : currentRole === 'institution'
      ? institutionUser
      : adminUser;

  if (isViewingPythonLab) {
    if (currentRole !== 'admin') {
      setIsViewingPythonLab(false);
      showToast('Restricted: Python AI Lab is exclusively available to SaaS Administrators.');
      return null;
    }
    return (
      <PythonPipelineLab
        onBackToDashboard={() => setIsViewingPythonLab(false)}
      />
    );
  }

  if (isAdminLoginModalOpen) {
    return (
      <AdminLoginModal
        onClose={() => setIsAdminLoginModalOpen(false)}
        onAdminLoginSuccess={handleAdminLoginSuccess}
      />
    );
  }

  if (!isAuthenticated || isViewingLanding) {
    if (isAuthModalOpen) {
      return (
        <AuthPortal
          initialRole={authModalRole}
          initialTab={authModalTab}
          onLogin={handleLogin}
          onOpenAdminLogin={() => {
            setIsAuthModalOpen(false);
            setIsAdminLoginModalOpen(true);
          }}
          onClose={() => setIsAuthModalOpen(false)}
        />
      );
    }

    return (
      <LandingPage
        onLogin={handleLogin}
        onOpenAdminLogin={() => setIsAdminLoginModalOpen(true)}
        onOpenAuthModal={(role = 'student', tab = 'signin') => {
          setAuthModalRole(role);
          setAuthModalTab(tab);
          setIsAuthModalOpen(true);
        }}
        developerProfile={developerProfile}
        isAuthenticated={isAuthenticated}
        currentUser={activeUser}
        currentRole={currentRole}
        onGoToDashboard={() => setIsViewingLanding(false)}
        onSignOut={handleSignOut}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans selection:bg-indigo-500 selection:text-white flex flex-col justify-between">
      
      <div>
        {/* Top Header */}
        <Navbar
          currentRole={currentRole}
          onRoleChange={(role) => {
            setCurrentRole(role);
            setIsSwitchingPortal(false);
            setIsPostJobModalOpen(false);
            setSelectedCandidateForModal(null);
            showToast(`RBAC Context Switched to ${role === 'student' ? 'Candidate' : role === 'recruiter' ? 'Recruiter' : role === 'institution' ? 'Institutional EdTech' : 'SaaS Admin'} Portal`);
          }}
          currentUser={activeUser}
          hasApi={hasApiKey}
          onQuickReset={handleQuickReset}
          onSignOut={handleSignOut}
          onGoToHome={() => {
            setIsSwitchingPortal(false);
            setIsPostJobModalOpen(false);
            setSelectedCandidateForModal(null);
            setIsViewingLanding(true);
            showToast('Returned to Homepage (Session remains active)');
          }}
          onOpenAdminLogin={() => setIsAdminLoginModalOpen(true)}
          onOpenPortalSwitch={() => {
            setIsPostJobModalOpen(false);
            setSelectedCandidateForModal(null);
            setIsSwitchingPortal(true);
          }}
          onUploadAvatar={handleUpdateAvatar}
          unreadCount={activeUserUnreadCount}
          onOpenNotifications={
            currentRole === 'student' || currentRole === 'recruiter'
              ? () => {
                  setIsSwitchingPortal(false);
                  setIsPostJobModalOpen(false);
                  setSelectedCandidateForModal(null);
                  if (currentRole === 'student') {
                    setStudentTab('notifications');
                  } else if (currentRole === 'recruiter') {
                    setRecruiterTab('notifications');
                  }
                  syncMessagesAndAppsFromDB();
                  showToast('Opening Inquiries & Notifications Hub');
                }
              : undefined
          }
        />

        {/* Toast Notification Alert */}
        {toastMessage && (
          <div className="fixed bottom-5 right-5 z-50 bg-slate-900 border border-indigo-500/80 text-white px-4 py-3 rounded-2xl shadow-2xl flex items-center space-x-3 animate-fade-in">
            <Sparkles className="w-5 h-5 text-indigo-400" />
            <span className="text-xs font-semibold">{toastMessage}</span>
          </div>
        )}

        {/* Main View Area */}
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <ErrorBoundary fallbackTitle="Dashboard View Recovery">
            {isSwitchingPortal ? (
              <div className="space-y-6 max-w-3xl mx-auto pb-8 text-slate-800">
                {/* Full-Page Top Navigation Bar */}
                <div className="bg-white rounded-2xl px-4 sm:px-6 py-3.5 border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setIsSwitchingPortal(false)}
                    className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold flex items-center gap-2 transition whitespace-nowrap shrink-0"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Back to Workspace</span>
                  </button>

                  <div className="text-xs text-slate-500 font-medium flex items-center gap-2">
                    <span>Security &amp; Access</span>
                    <span className="text-slate-300">/</span>
                    <span className="font-semibold text-slate-900">Switch RBAC Portal</span>
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-xs space-y-6">
                  <div className="flex items-start gap-4 border-b border-slate-100 pb-5">
                    <div className="p-3 bg-slate-100 rounded-2xl shrink-0">
                      <Lock className="w-6 h-6 text-slate-700" />
                    </div>
                    <div>
                      <h1 className="text-xl font-bold text-slate-900 font-sans">Switch RBAC Portal</h1>
                      <p className="text-xs sm:text-sm text-slate-500 mt-1">
                        Enterprise Role-Based Access Isolation across Student, Recruiter, and Institutional Workspaces.
                      </p>
                    </div>
                  </div>

                  <div className="text-xs text-amber-900 bg-amber-50 border border-amber-200 p-4 rounded-2xl space-y-1">
                    <span className="font-bold block">Strict RBAC Privilege Isolation:</span>
                    <p>
                      {activeUser.role === 'student'
                        ? 'Student accounts cannot access recruiter hiring tools without signing into a verified Recruiter account.'
                        : 'Recruiter accounts cannot enroll as a candidate without signing into a Student candidate account.'}
                    </p>
                  </div>

                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl text-xs space-y-1">
                    <div className="font-bold text-slate-900">Current Active Workspace:</div>
                    <div className="text-slate-600 font-medium">
                      {currentRole === 'student'
                        ? 'Student Candidate Portal'
                        : currentRole === 'recruiter'
                        ? 'Recruiter & ATS Hiring Workspace'
                        : currentRole === 'institution'
                        ? 'B2B Institutional EdTech Hub'
                        : 'SaaS Systems Administrator'}
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    <div className="text-xs font-bold text-slate-700">Select Target Workspace:</div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          setCurrentRole('student');
                          setIsSwitchingPortal(false);
                          showToast('RBAC Context Switched to Candidate Portal');
                        }}
                        className={`p-4 rounded-2xl text-xs font-bold border transition flex items-center gap-3 ${
                          currentRole === 'student'
                            ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                            : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                        }`}
                      >
                        <GraduationCap className="w-5 h-5 shrink-0" />
                        <div className="text-left">
                          <div>Candidate</div>
                          <div className={`text-[10px] font-normal ${currentRole === 'student' ? 'text-slate-300' : 'text-slate-500'}`}>
                            Jobs, Resume &amp; Gap Report
                          </div>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setCurrentRole('recruiter');
                          setIsSwitchingPortal(false);
                          showToast('RBAC Context Switched to Recruiter Portal');
                        }}
                        className={`p-4 rounded-2xl text-xs font-bold border transition flex items-center gap-3 ${
                          currentRole === 'recruiter'
                            ? 'bg-blue-700 text-white border-blue-700 shadow-xs'
                            : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                        }`}
                      >
                        <Briefcase className="w-5 h-5 shrink-0" />
                        <div className="text-left">
                          <div>Recruiter</div>
                          <div className={`text-[10px] font-normal ${currentRole === 'recruiter' ? 'text-blue-100' : 'text-slate-500'}`}>
                            Candidate Pipeline &amp; JDs
                          </div>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setCurrentRole('institution');
                          setIsSwitchingPortal(false);
                          showToast('RBAC Context Switched to Institutional EdTech Hub');
                        }}
                        className={`p-4 rounded-2xl text-xs font-bold border transition flex items-center gap-3 ${
                          currentRole === 'institution'
                            ? 'bg-emerald-800 text-white border-emerald-800 shadow-xs'
                            : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                        }`}
                      >
                        <Building2 className="w-5 h-5 shrink-0" />
                        <div className="text-left">
                          <div>Institution</div>
                          <div className={`text-[10px] font-normal ${currentRole === 'institution' ? 'text-emerald-100' : 'text-slate-500'}`}>
                            University Talent Book
                          </div>
                        </div>
                      </button>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => setIsSwitchingPortal(false)}
                      className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition"
                    >
                      Cancel &amp; Stay Here
                    </button>

                    <button
                      id="signout-and-switch-role-btn"
                      type="button"
                      onClick={handleSignOut}
                      className="px-5 py-2.5 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold rounded-xl text-xs flex items-center gap-2 border border-rose-200 transition"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Sign Out Current Session</span>
                    </button>
                  </div>
                </div>
              </div>
            ) : isPostJobModalOpen ? (
              <PostJobModal
                recruiterId={recruiterUser.id}
                recruiterEmail={recruiterUser.email}
                companyName={recruiterUser.recruiterProfile?.companyName || recruiterUser.name || 'Company'}
                companyLogo={
                  recruiterUser.recruiterProfile?.companyLogo ||
                  recruiterUser.avatar ||
                  `https://ui-avatars.com/api/?name=${encodeURIComponent(recruiterUser.recruiterProfile?.companyName || recruiterUser.name || 'Company')}&background=0ea5e9&color=ffffff&bold=true`
                }
                jobToEdit={editingJobForModal}
                onJobUpdated={handleJobUpdated}
                onClose={() => {
                  setIsPostJobModalOpen(false);
                  setEditingJobForModal(null);
                }}
                onJobCreated={handleJobCreated}
              />
            ) : selectedCandidateForModal ? (
              <CandidateDetailModal
                candidate={selectedCandidateForModal}
                jobs={jobs}
                initialTab={candidateDetailInitialTab}
                onClose={() => setSelectedCandidateForModal(null)}
                onUpdateStatus={handleUpdateCandidateStatus}
              />
            ) : currentRole === 'student' ? (
              <StudentDashboard
                user={studentUser}
                jobs={jobs}
                applications={studentApplications}
                onApplyJob={handleApplyJob}
                onUpdateResume={handleUpdateResume}
                onUpdateProfile={handleUpdateStudentProfile}
                onCandidateApplicationResponse={handleCandidateApplicationResponse}
                isParsing={isParsing}
                setIsParsing={setIsParsing}
                notifications={studentNotifications}
                onMarkAsRead={handleMarkNotificationAsRead}
                onSendReply={handleSendReply}
                onSendNewMessage={handleSendNewMessage}
                onRefreshNotifications={syncMessagesAndAppsFromDB}
                onWithdrawApplication={handleWithdrawApplication}
                onWithdrawAllApplications={handleWithdrawAllApplications}
                activeTab={studentTab}
                onTabChange={setStudentTab}
              />
            ) : currentRole === 'recruiter' ? (
              <RecruiterDashboard
                user={recruiterUser}
                jobs={recruiterJobs}
                candidates={recruiterCandidates}
                onSelectCandidate={(cand, initialTab) => {
                  setCandidateDetailInitialTab(initialTab || 'parsed');
                  setSelectedCandidateForModal(cand);
                }}
                onUpdateCandidateStatus={handleUpdateCandidateStatus}
                onOpenPostJobModal={() => {
                  setEditingJobForModal(null);
                  setIsPostJobModalOpen(true);
                }}
                onUpdateRecruiterProfile={(profile) =>
                  setRecruiterUser({ ...recruiterUser, recruiterProfile: profile })
                }
                onEditJob={(job) => {
                  setEditingJobForModal(job);
                  setIsPostJobModalOpen(true);
                }}
                onDeleteJob={handleDeleteJob}
                notifications={recruiterNotifications}
                onMarkAsRead={handleMarkNotificationAsRead}
                onSendReply={handleSendReply}
                onSendNewMessage={handleSendNewMessage}
                onRefreshNotifications={syncMessagesAndAppsFromDB}
                onRefreshCandidates={syncMessagesAndAppsFromDB}
                activeTab={recruiterTab}
                onTabChange={setRecruiterTab}
              />
            ) : currentRole === 'institution' ? (
              <InstitutionalDashboard
                user={institutionUser}
                jobs={jobs}
                candidates={candidates}
                onShowToast={showToast}
              />
            ) : (
              <AdminDashboard
                adminUser={adminUser}
                jobs={jobs}
                candidates={candidates}
                applications={applications}
                developerProfile={developerProfile}
                onUpdateDeveloperProfile={handleUpdateDeveloperProfile}
                onShowToast={showToast}
                onOpenPythonLab={() => setIsViewingPythonLab(true)}
                onRefreshPlatformData={syncMessagesAndAppsFromDB}
              />
            )}
          </ErrorBoundary>
        </main>
      </div>

      {/* Clean Global Footer */}
      <Footer />

    </div>
  );
}
