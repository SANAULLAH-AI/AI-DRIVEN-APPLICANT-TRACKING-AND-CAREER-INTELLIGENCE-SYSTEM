import React, { useState, useEffect } from 'react';
import { User, StudentProfile, Education, WorkExperience, Project, Certification, WorkStatus } from '../../types';
import { generateClientEmbedding, generateDeterministic384Vector } from '../../utils/clientEmbedding';
import {
  Settings,
  User as UserIcon,
  Mail,
  Phone,
  MapPin,
  Briefcase,
  DollarSign,
  Globe,
  Camera,
  Upload,
  Plus,
  Trash2,
  Edit3,
  Check,
  Save,
  GraduationCap,
  Sparkles,
  Calendar,
  AlertCircle,
  ExternalLink,
  Award,
  FolderGit2,
  Eye,
  EyeOff,
  Bell,
  X,
  CheckCircle2,
  Building2,
  ShieldCheck,
  Tag,
  ArrowRight
} from 'lucide-react';

interface StudentAccountSettingsProps {
  user: User;
  onUpdateProfile: (updatedProfile: any) => void;
  onSaveSuccess?: () => void;
}

const POPULAR_SKILLS = [
  'Python', 'React', 'TypeScript', 'JavaScript', 'Node.js', 'Express',
  'PyTorch', 'TensorFlow', 'MongoDB', 'PostgreSQL', 'Docker', 'Kubernetes',
  'AWS', 'Git', 'Next.js', 'Tailwind CSS', 'FastAPI', 'Machine Learning',
  'SQL', 'REST APIs', 'GraphQL', 'Data Structures', 'Algorithms'
];

export const StudentAccountSettings: React.FC<StudentAccountSettingsProps> = ({
  user,
  onUpdateProfile,
  onSaveSuccess,
}) => {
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

  // Active Sub-Tab (defaults to 'basic' for profile info)
  const [subTab, setSubTab] = useState<'basic' | 'education' | 'experience' | 'projects' | 'certifications' | 'skills' | 'status'>('basic');

  // Form States - initialized from user props
  const [fullName, setFullName] = useState<string>(user.name || '');
  const [avatarUrl, setAvatarUrl] = useState<string>(user.avatar || '');
  const [headline, setHeadline] = useState<string>(studentProfile.headline || '');
  const [bio, setBio] = useState<string>(studentProfile.bio || '');
  const [desiredRole, setDesiredRole] = useState<string>(studentProfile.desiredRole || '');
  const [location, setLocation] = useState<string>(studentProfile.location || '');
  const [phone, setPhone] = useState<string>(studentProfile.phone || '');
  const [expYears, setExpYears] = useState<number>(studentProfile.experienceYears ?? 0);
  const [desiredMinSalary, setDesiredMinSalary] = useState<number>(studentProfile.desiredMinSalary || 0);
  const [portfolioUrl, setPortfolioUrl] = useState<string>(studentProfile.portfolioUrl || '');
  const [githubUrl, setGithubUrl] = useState<string>(studentProfile.githubUrl || '');
  const [linkedinUrl, setLinkedinUrl] = useState<string>(studentProfile.linkedinUrl || '');

  // Lists
  const [eduHistory, setEduHistory] = useState<Education[]>(studentProfile.education || []);
  const [workHistory, setWorkHistory] = useState<WorkExperience[]>(studentProfile.workHistory || []);
  const [projectsList, setProjectsList] = useState<Project[]>(studentProfile.projects || []);
  const [certificationsList, setCertificationsList] = useState<Certification[]>(studentProfile.certifications || []);
  const [skillsList, setSkillsList] = useState<string[]>(studentProfile.skills || []);
  const [newSkillInput, setNewSkillInput] = useState<string>('');

  // Status & Privacy
  const [workStatus, setWorkStatus] = useState<WorkStatus>(studentProfile.workStatus || 'open_to_work');
  const [currentCompany, setCurrentCompany] = useState<string>(studentProfile.currentCompany || '');
  const [privacyMode, setPrivacyMode] = useState<'public' | 'private'>(studentProfile.privacyMode || 'public');
  const [emailAlerts, setEmailAlerts] = useState<boolean>(studentProfile.emailAlerts ?? true);

  // Notifications & Feedback
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const prevUserIdRef = React.useRef(user.id);

  // Sync state whenever user prop updates (e.g., initial load or account switch)
  useEffect(() => {
    const isNewUser = user.id !== prevUserIdRef.current;
    prevUserIdRef.current = user.id;

    const prof = user.studentProfile;
    if (user.name !== undefined && (isNewUser || !fullName)) setFullName(user.name);
    if (user.avatar !== undefined && (isNewUser || !avatarUrl)) setAvatarUrl(user.avatar);
    if (prof) {
      if (isNewUser) {
        setHeadline(prof.headline || '');
        setBio(prof.bio || '');
        setDesiredRole(prof.desiredRole || '');
        setLocation(prof.location || '');
        setPhone(prof.phone || '');
        setExpYears(prof.experienceYears ?? 0);
        setDesiredMinSalary(prof.desiredMinSalary || 0);
        setPortfolioUrl(prof.portfolioUrl || '');
        setGithubUrl(prof.githubUrl || '');
        setLinkedinUrl(prof.linkedinUrl || '');
        setWorkStatus(prof.workStatus || 'open_to_work');
        setCurrentCompany(prof.currentCompany || '');
        setPrivacyMode(prof.privacyMode || 'public');
        setEmailAlerts(prof.emailAlerts ?? true);
      }
      if (prof.education) setEduHistory(prof.education);
      if (prof.workHistory) setWorkHistory(prof.workHistory);
      if (prof.projects) setProjectsList(prof.projects);
      if (prof.certifications) setCertificationsList(prof.certifications);
      if (prof.skills) setSkillsList(prof.skills);
    }
  }, [user.id, user.name, user.avatar, user.studentProfile]);

  const showNotification = (msg: string) => {
    setStatusMessage(msg);
    setErrorMessage(null);
    setTimeout(() => setStatusMessage(null), 3500);
  };

  const showError = (err: string) => {
    setErrorMessage(err);
    setTimeout(() => setErrorMessage(null), 4000);
  };

  // Helper to commit changes to parent and MongoDB Atlas
  const commitChanges = async (
    overrides?: Partial<StudentProfile & { name?: string; avatar?: string }>,
    customSuccessMsg?: string
  ) => {
    const finalName = overrides?.name !== undefined ? overrides.name : fullName.trim() || user.name;
    const finalAvatar = overrides?.avatar !== undefined ? overrides.avatar : avatarUrl || user.avatar;

    const currentEdu = overrides?.education !== undefined ? overrides.education : eduHistory;
    const currentWork = overrides?.workHistory !== undefined ? overrides.workHistory : workHistory;
    const currentProj = overrides?.projects !== undefined ? overrides.projects : projectsList;
    const currentCert = overrides?.certifications !== undefined ? overrides.certifications : certificationsList;
    const currentSkills = overrides?.skills !== undefined ? overrides.skills : skillsList;
    const currentStatus = overrides?.workStatus !== undefined ? overrides.workStatus : workStatus;
    const currentComp = overrides?.currentCompany !== undefined ? overrides.currentCompany : currentCompany;

    const profileSemanticText = [
      finalName || '',
      headline || '',
      desiredRole || '',
      location || '',
      bio || '',
      currentSkills.join(' '),
      currentWork.map((w) => `${w.role} ${w.company} ${w.description || ''} ${(w.highlights || []).join(' ')}`).join(' '),
      currentProj.map((p) => `${p.title} ${p.description} ${(p.technologies || []).join(' ')}`).join(' '),
      currentEdu.map((e) => `${e.degree} ${e.fieldOfStudy} ${e.institution}`).join(' '),
      currentCert.map((c) => `${c.name} ${c.issuer}`).join(' '),
      user.studentProfile?.resume?.summary || '',
    ]
      .filter(Boolean)
      .join(' ');

    let profileVector: number[] = [];
    let profileVectorModel = 'deterministic-harmonic-hash-384';

    try {
      const embPromise = generateClientEmbedding(profileSemanticText);
      const timeoutPromise = new Promise<null>((resolve) => setTimeout(() => resolve(null), 3500));
      const embRes = await Promise.race([embPromise, timeoutPromise]);
      if (embRes && Array.isArray(embRes.vector) && embRes.vector.length === 384) {
        profileVector = embRes.vector;
        profileVectorModel = embRes.model;
      } else {
        profileVector = generateDeterministic384Vector(profileSemanticText);
      }
    } catch {
      profileVector = generateDeterministic384Vector(profileSemanticText);
    }

    const payloadProfile: StudentProfile = {
      ...(user.studentProfile || {}),
      resume: user.studentProfile?.resume ?? null,
      headline,
      bio,
      desiredRole,
      location,
      phone,
      portfolioUrl,
      githubUrl,
      linkedinUrl,
      experienceYears: Number(expYears) || 0,
      desiredMinSalary: Number(desiredMinSalary) || 0,
      privacyMode,
      emailAlerts,
      skills: currentSkills,
      workHistory: currentWork,
      education: currentEdu,
      projects: currentProj,
      certifications: currentCert,
      workStatus: currentStatus,
      currentCompany: currentComp,
      vectorEmbedding: profileVector,
      vectorModel: profileVectorModel,
      ...overrides,
    };

    // Update frontend state immediately
    onUpdateProfile({
      ...payloadProfile,
      name: finalName,
      avatar: finalAvatar,
    });

    // Also persist directly into localStorage to guarantee persistence across reloads
    try {
      const stored = localStorage.getItem('auraats_student_user');
      const baseObj = stored ? JSON.parse(stored) : user;
      const updatedUser = {
        ...baseObj,
        name: finalName,
        avatar: finalAvatar,
        studentProfile: payloadProfile,
      };
      localStorage.setItem('auraats_student_user', JSON.stringify(updatedUser));
    } catch (e) {}

    // Sync to MongoDB Atlas backend
    try {
      await fetch('/api/auth/update-profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user.id,
          email: user.email,
          name: finalName,
          avatar: finalAvatar,
          studentProfile: payloadProfile,
        }),
      });
    } catch (e) {
      console.warn('Profile synced to active session cache.');
    }

    if (customSuccessMsg) {
      showNotification(customSuccessMsg);
    }
  };

  // ==========================================
  // 1. INLINE EDUCATION CRUD STATE & ACTIONS
  // ==========================================
  const [isAddingEdu, setIsAddingEdu] = useState(false);
  const [editingEduIndex, setEditingEduIndex] = useState<number | null>(null);
  const [eduDeleteConfirmIndex, setEduDeleteConfirmIndex] = useState<number | null>(null);

  // Education form inputs
  const [eduDegree, setEduDegree] = useState('');
  const [eduInstitution, setEduInstitution] = useState('');
  const [eduFieldOfStudy, setEduFieldOfStudy] = useState('');
  const [eduStartYear, setEduStartYear] = useState('');
  const [eduEndYear, setEduEndYear] = useState('');
  const [eduIsCurrent, setEduIsCurrent] = useState(false);
  const [eduGrade, setEduGrade] = useState('');
  const [eduActivities, setEduActivities] = useState('');

  const handleOpenAddEdu = () => {
    setEditingEduIndex(null);
    setEduDegree('');
    setEduInstitution('');
    setEduFieldOfStudy('');
    setEduStartYear('2021');
    setEduEndYear('2025');
    setEduIsCurrent(false);
    setEduGrade('');
    setEduActivities('');
    setIsAddingEdu(true);
  };

  const handleOpenEditEdu = (index: number) => {
    const item = eduHistory[index];
    if (!item) return;
    setEditingEduIndex(index);
    setIsAddingEdu(false);
    setEduDegree(item.degree || '');
    setEduInstitution(item.institution || '');
    setEduFieldOfStudy(item.fieldOfStudy || '');
    setEduStartYear(item.startYear || '');
    setEduEndYear(item.endYear || '');
    setEduIsCurrent(item.endYear?.toLowerCase().includes('present') || item.endYear?.toLowerCase().includes('progress') || false);
    setEduGrade(item.grade || '');
    setEduActivities(item.activities || '');
  };

  const handleSaveEdu = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!eduDegree.trim()) {
      showError('Please enter your Degree or Qualification (e.g. Bachelor of Science).');
      return;
    }
    if (!eduInstitution.trim()) {
      showError('Please enter the University, College, or School name.');
      return;
    }

    const finalEnd = eduIsCurrent ? 'Present (In Progress)' : eduEndYear.trim() || 'Present';
    const newRecord: Education = {
      id: editingEduIndex !== null && eduHistory[editingEduIndex]?.id ? eduHistory[editingEduIndex].id : 'edu_' + Date.now(),
      degree: eduDegree.trim(),
      institution: eduInstitution.trim(),
      fieldOfStudy: eduFieldOfStudy.trim() || 'Computer Science / Engineering',
      startYear: eduStartYear.trim() || '2021',
      endYear: finalEnd,
      grade: eduGrade.trim() || undefined,
      activities: eduActivities.trim() || undefined,
    };

    let updated: Education[];
    if (editingEduIndex !== null) {
      updated = [...eduHistory];
      updated[editingEduIndex] = newRecord;
    } else {
      updated = [newRecord, ...eduHistory];
    }

    setEduHistory(updated);
    setIsAddingEdu(false);
    setEditingEduIndex(null);
    commitChanges({ education: updated });
    showNotification(editingEduIndex !== null ? 'Degree record updated successfully!' : 'New academic degree added!');
  };

  const handleDeleteEdu = (index: number) => {
    const updated = eduHistory.filter((_, i) => i !== index);
    setEduHistory(updated);
    setEduDeleteConfirmIndex(null);
    if (editingEduIndex === index) setEditingEduIndex(null);
    commitChanges({ education: updated });
    showNotification('Education record deleted.');
  };

  // ==========================================
  // 2. INLINE WORK EXPERIENCE CRUD
  // ==========================================
  const [isAddingWork, setIsAddingWork] = useState(false);
  const [editingWorkIndex, setEditingWorkIndex] = useState<number | null>(null);
  const [workDeleteConfirmIndex, setWorkDeleteConfirmIndex] = useState<number | null>(null);

  const [workRole, setWorkRole] = useState('');
  const [workCompany, setWorkCompany] = useState('');
  const [workLocation, setWorkLocation] = useState('');
  const [workStartDate, setWorkStartDate] = useState('');
  const [workEndDate, setWorkEndDate] = useState('');
  const [workIsCurrent, setWorkIsCurrent] = useState(false);
  const [workDesc, setWorkDesc] = useState('');

  const handleOpenAddWork = () => {
    setEditingWorkIndex(null);
    setWorkRole('');
    setWorkCompany('');
    setWorkLocation('');
    setWorkStartDate('2023');
    setWorkEndDate('Present');
    setWorkIsCurrent(true);
    setWorkDesc('');
    setIsAddingWork(true);
  };

  const handleOpenEditWork = (index: number) => {
    const item = workHistory[index];
    if (!item) return;
    setEditingWorkIndex(index);
    setIsAddingWork(false);
    setWorkRole(item.role || '');
    setWorkCompany(item.company || '');
    setWorkLocation(item.location || '');
    setWorkStartDate(item.duration?.split('-')[0]?.trim() || '2023');
    setWorkEndDate(item.duration?.split('-')[1]?.trim() || 'Present');
    setWorkIsCurrent(item.duration?.toLowerCase().includes('present') || false);
    setWorkDesc(item.description || '');
  };

  const handleSaveWork = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!workRole.trim()) {
      showError('Please enter the Role / Job Title.');
      return;
    }
    if (!workCompany.trim()) {
      showError('Please enter the Company name.');
      return;
    }

    const durationStr = `${workStartDate.trim() || '2023'} – ${workIsCurrent ? 'Present' : workEndDate.trim() || 'Present'}`;
    const newRecord: WorkExperience = {
      id: editingWorkIndex !== null && workHistory[editingWorkIndex]?.id ? workHistory[editingWorkIndex].id : 'work_' + Date.now(),
      role: workRole.trim(),
      company: workCompany.trim(),
      location: workLocation.trim() || undefined,
      duration: durationStr,
      description: workDesc.trim(),
      startDate: workStartDate.trim() || '2023',
      endDate: workIsCurrent ? 'Present' : workEndDate.trim() || 'Present',
      current: workIsCurrent,
      highlights: workDesc.trim() ? [workDesc.trim()] : [],
    };

    let updated: WorkExperience[];
    if (editingWorkIndex !== null) {
      updated = [...workHistory];
      updated[editingWorkIndex] = newRecord;
    } else {
      updated = [newRecord, ...workHistory];
    }

    setWorkHistory(updated);
    setIsAddingWork(false);
    setEditingWorkIndex(null);
    commitChanges({ workHistory: updated });
    showNotification(editingWorkIndex !== null ? 'Work experience updated!' : 'New work experience added!');
  };

  const handleDeleteWork = (index: number) => {
    const updated = workHistory.filter((_, i) => i !== index);
    setWorkHistory(updated);
    setWorkDeleteConfirmIndex(null);
    if (editingWorkIndex === index) setEditingWorkIndex(null);
    commitChanges({ workHistory: updated });
    showNotification('Work experience removed.');
  };

  // ==========================================
  // 3. INLINE PROJECTS CRUD
  // ==========================================
  const [isAddingProject, setIsAddingProject] = useState(false);
  const [editingProjectIndex, setEditingProjectIndex] = useState<number | null>(null);
  const [projDeleteConfirmIndex, setProjDeleteConfirmIndex] = useState<number | null>(null);

  const [projTitle, setProjTitle] = useState('');
  const [projDesc, setProjDesc] = useState('');
  const [projTech, setProjTech] = useState('');
  const [projLink, setProjLink] = useState('');
  const [projGithub, setProjGithub] = useState('');

  const handleOpenAddProject = () => {
    setEditingProjectIndex(null);
    setProjTitle('');
    setProjDesc('');
    setProjTech('');
    setProjLink('');
    setProjGithub('');
    setIsAddingProject(true);
  };

  const handleOpenEditProject = (index: number) => {
    const item = projectsList[index];
    if (!item) return;
    setEditingProjectIndex(index);
    setIsAddingProject(false);
    setProjTitle(item.title || '');
    setProjDesc(item.description || '');
    setProjTech(Array.isArray(item.technologies) ? item.technologies.join(', ') : '');
    setProjLink(item.link || '');
    setProjGithub(item.githubUrl || '');
  };

  const handleSaveProject = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!projTitle.trim()) {
      showError('Please enter a Project Title.');
      return;
    }

    const techArray = projTech
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    const newRecord: Project = {
      id: editingProjectIndex !== null && projectsList[editingProjectIndex]?.id ? projectsList[editingProjectIndex].id : 'proj_' + Date.now(),
      title: projTitle.trim(),
      description: projDesc.trim(),
      technologies: techArray,
      link: projLink.trim() || undefined,
      githubUrl: projGithub.trim() || undefined,
    };

    let updated: Project[];
    if (editingProjectIndex !== null) {
      updated = [...projectsList];
      updated[editingProjectIndex] = newRecord;
    } else {
      updated = [newRecord, ...projectsList];
    }

    setProjectsList(updated);
    setIsAddingProject(false);
    setEditingProjectIndex(null);
    commitChanges({ projects: updated });
    showNotification(editingProjectIndex !== null ? 'Project updated!' : 'New project added!');
  };

  const handleDeleteProject = (index: number) => {
    const updated = projectsList.filter((_, i) => i !== index);
    setProjectsList(updated);
    setProjDeleteConfirmIndex(null);
    if (editingProjectIndex === index) setEditingProjectIndex(null);
    commitChanges({ projects: updated });
    showNotification('Project removed.');
  };

  // ==========================================
  // 4. INLINE CERTIFICATIONS CRUD
  // ==========================================
  const [isAddingCert, setIsAddingCert] = useState(false);
  const [editingCertIndex, setEditingCertIndex] = useState<number | null>(null);
  const [certDeleteConfirmIndex, setCertDeleteConfirmIndex] = useState<number | null>(null);

  const [certName, setCertName] = useState('');
  const [certIssuer, setCertIssuer] = useState('');
  const [certIssueDate, setCertIssueDate] = useState('');
  const [certUrl, setCertUrl] = useState('');
  const [certId, setCertId] = useState('');

  const handleOpenAddCert = () => {
    setEditingCertIndex(null);
    setCertName('');
    setCertIssuer('');
    setCertIssueDate(new Date().getFullYear() + '');
    setCertUrl('');
    setCertId('');
    setIsAddingCert(true);
  };

  const handleOpenEditCert = (index: number) => {
    const item = certificationsList[index];
    if (!item) return;
    setEditingCertIndex(index);
    setIsAddingCert(false);
    setCertName(item.name || '');
    setCertIssuer(item.issuer || '');
    setCertIssueDate(item.issueDate || '');
    setCertUrl(item.credentialUrl || '');
    setCertId(item.credentialId || '');
  };

  const handleSaveCert = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!certName.trim()) {
      showError('Please enter the Certification Name.');
      return;
    }
    if (!certIssuer.trim()) {
      showError('Please enter the Issuing Organization (e.g. AWS, Google, Coursera).');
      return;
    }

    const newRecord: Certification = {
      id: editingCertIndex !== null && certificationsList[editingCertIndex]?.id ? certificationsList[editingCertIndex].id : 'cert_' + Date.now(),
      name: certName.trim(),
      issuer: certIssuer.trim(),
      issueDate: certIssueDate.trim() || undefined,
      credentialUrl: certUrl.trim() || undefined,
      credentialId: certId.trim() || undefined,
    };

    let updated: Certification[];
    if (editingCertIndex !== null) {
      updated = [...certificationsList];
      updated[editingCertIndex] = newRecord;
    } else {
      updated = [newRecord, ...certificationsList];
    }

    setCertificationsList(updated);
    setIsAddingCert(false);
    setEditingCertIndex(null);
    commitChanges({ certifications: updated });
    showNotification(editingCertIndex !== null ? 'Certification updated!' : 'New certification added!');
  };

  const handleDeleteCert = (index: number) => {
    const updated = certificationsList.filter((_, i) => i !== index);
    setCertificationsList(updated);
    setCertDeleteConfirmIndex(null);
    if (editingCertIndex === index) setEditingCertIndex(null);
    commitChanges({ certifications: updated });
    showNotification('Certification removed.');
  };

  // ==========================================
  // 5. SKILLS CRUD
  // ==========================================
  const handleAddSkill = (skillText?: string) => {
    const text = (skillText || newSkillInput).trim();
    if (!text) return;
    if (skillsList.some((s) => s.toLowerCase() === text.toLowerCase())) {
      showError(`Skill "${text}" is already in your skills list.`);
      return;
    }
    const updated = [...skillsList, text];
    setSkillsList(updated);
    setNewSkillInput('');
    commitChanges({ skills: updated });
    showNotification(`Skill added: ${text}`);
  };

  const handleRemoveSkill = (skillToRemove: string) => {
    const updated = skillsList.filter((s) => s !== skillToRemove);
    setSkillsList(updated);
    commitChanges({ skills: updated });
    showNotification(`Removed skill: ${skillToRemove}`);
  };

  // ==========================================
  // 6. MASTER SAVE ALL BUTTON
  // ==========================================
  const handleSaveAll = async () => {
    setIsSaving(true);
    setStatusMessage(null);
    setErrorMessage(null);

    const finalName = fullName.trim() || user.name;
    const finalAvatar = avatarUrl || user.avatar;

    const payloadProfile: StudentProfile = {
      ...studentProfile,
      resume: studentProfile.resume ?? user.studentProfile?.resume ?? null,
      headline,
      bio,
      desiredRole,
      location,
      phone,
      portfolioUrl,
      githubUrl,
      linkedinUrl,
      experienceYears: Number(expYears) || 0,
      desiredMinSalary: Number(desiredMinSalary) || 0,
      privacyMode,
      emailAlerts,
      skills: skillsList,
      workHistory,
      education: eduHistory,
      projects: projectsList,
      certifications: certificationsList,
      workStatus,
      currentCompany,
    };

    onUpdateProfile({
      ...payloadProfile,
      name: finalName,
      avatar: finalAvatar,
    });

    try {
      const stored = localStorage.getItem('auraats_student_user');
      const baseObj = stored ? JSON.parse(stored) : user;
      const updatedUser = {
        ...baseObj,
        name: finalName,
        avatar: finalAvatar,
        studentProfile: payloadProfile,
      };
      localStorage.setItem('auraats_student_user', JSON.stringify(updatedUser));
    } catch (e) {}

    try {
      const res = await fetch('/api/auth/update-profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user.id,
          email: user.email,
          name: finalName,
          avatar: finalAvatar,
          studentProfile: payloadProfile,
        }),
      });
      const data = await res.json();
      if (data.success) {
        showNotification('All account settings & profile data synchronized with MongoDB Atlas!');
        if (onSaveSuccess) onSaveSuccess();
      } else {
        showNotification('Settings saved to active session cache.');
      }
    } catch (e) {
      showNotification('Settings saved to active session cache.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden text-slate-800">
      
      {/* Top Header */}
      <div className="p-4 sm:p-6 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-slate-50 via-white to-indigo-50/20">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-indigo-600 text-white shadow-xs shrink-0">
            <Settings className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900 font-sans">
              Student Account Settings &amp; Full Profile Editor
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Manage your academic credentials, work experience, projects, certifications, and skills.
            </p>
          </div>
        </div>

        {/* Global Save Button & Notifications */}
        <div className="flex items-center gap-2.5 flex-wrap">
          {statusMessage && (
            <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-200 flex items-center gap-1.5 animate-fade-in shadow-xs">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>{statusMessage}</span>
            </span>
          )}

          {errorMessage && (
            <span className="text-xs font-bold text-rose-700 bg-rose-50 px-3 py-1.5 rounded-xl border border-rose-200 flex items-center gap-1.5 animate-fade-in shadow-xs">
              <AlertCircle className="w-4 h-4 text-rose-600" />
              <span>{errorMessage}</span>
            </span>
          )}

          <button
            type="button"
            id="save-all-settings-btn"
            onClick={handleSaveAll}
            disabled={isSaving}
            className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-xs transition"
          >
            {isSaving ? (
              <>
                <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>Saving to Atlas...</span>
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                <span>Save All Changes</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Sub-Tabs Navigation */}
      <div className="px-4 sm:px-6 border-b border-slate-200 bg-slate-50/70 overflow-x-auto scrollbar-none">
        <div className="flex items-center space-x-1 py-2.5 min-w-max">
          <button
            type="button"
            id="subtab-basic-btn"
            onClick={() => setSubTab('basic')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition ${
              subTab === 'basic' ? 'bg-white text-indigo-700 shadow-xs border border-indigo-200' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <UserIcon className="w-4 h-4 text-blue-600" />
            <span>Basic Info &amp; Avatar</span>
          </button>

          <button
            type="button"
            id="subtab-education-btn"
            onClick={() => setSubTab('education')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition ${
              subTab === 'education' ? 'bg-white text-indigo-700 shadow-xs border border-indigo-200' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <GraduationCap className="w-4 h-4 text-indigo-600" />
            <span>Education</span>
            <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${subTab === 'education' ? 'bg-indigo-100 text-indigo-800' : 'bg-slate-200 text-slate-700'}`}>
              {eduHistory.length}
            </span>
          </button>

          <button
            type="button"
            id="subtab-experience-btn"
            onClick={() => setSubTab('experience')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition ${
              subTab === 'experience' ? 'bg-white text-indigo-700 shadow-xs border border-indigo-200' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Briefcase className="w-4 h-4 text-amber-600" />
            <span>Work Experience</span>
            <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${subTab === 'experience' ? 'bg-indigo-100 text-indigo-800' : 'bg-slate-200 text-slate-700'}`}>
              {workHistory.length}
            </span>
          </button>

          <button
            type="button"
            id="subtab-projects-btn"
            onClick={() => setSubTab('projects')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition ${
              subTab === 'projects' ? 'bg-white text-indigo-700 shadow-xs border border-indigo-200' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <FolderGit2 className="w-4 h-4 text-emerald-600" />
            <span>Projects</span>
            <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${subTab === 'projects' ? 'bg-indigo-100 text-indigo-800' : 'bg-slate-200 text-slate-700'}`}>
              {projectsList.length}
            </span>
          </button>

          <button
            type="button"
            id="subtab-certifications-btn"
            onClick={() => setSubTab('certifications')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition ${
              subTab === 'certifications' ? 'bg-white text-indigo-700 shadow-xs border border-indigo-200' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Award className="w-4 h-4 text-purple-600" />
            <span>Certifications</span>
            <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${subTab === 'certifications' ? 'bg-indigo-100 text-indigo-800' : 'bg-slate-200 text-slate-700'}`}>
              {certificationsList.length}
            </span>
          </button>

          <button
            type="button"
            id="subtab-skills-btn"
            onClick={() => setSubTab('skills')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition ${
              subTab === 'skills' ? 'bg-white text-indigo-700 shadow-xs border border-indigo-200' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Tag className="w-4 h-4 text-teal-600" />
            <span>Skills</span>
            <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${subTab === 'skills' ? 'bg-indigo-100 text-indigo-800' : 'bg-slate-200 text-slate-700'}`}>
              {skillsList.length}
            </span>
          </button>

          <button
            type="button"
            id="subtab-status-btn"
            onClick={() => setSubTab('status')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition ${
              subTab === 'status' ? 'bg-white text-indigo-700 shadow-xs border border-indigo-200' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ShieldCheck className="w-4 h-4 text-blue-700" />
            <span>Job Status &amp; Privacy</span>
            <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${workStatus === 'open_to_work' ? 'bg-emerald-100 text-emerald-800' : 'bg-blue-100 text-blue-800'}`}>
              {workStatus === 'open_to_work' ? 'Open' : 'Employed'}
            </span>
          </button>
        </div>
      </div>

      {/* Main Tab Panels */}
      <div className="p-4 sm:p-6 space-y-6">

        {/* Dynamic In-Tab Status Banner */}
        {statusMessage && (
          <div className="p-3.5 bg-emerald-50 border-2 border-emerald-300 text-emerald-900 text-xs font-bold rounded-2xl flex items-center justify-between gap-3 animate-fade-in shadow-xs">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{statusMessage}</span>
            </div>
            <span className="text-[10px] text-emerald-700 font-mono uppercase bg-emerald-100/80 px-2 py-0.5 rounded-md">Live Saved</span>
          </div>
        )}

        {errorMessage && (
          <div className="p-3.5 bg-rose-50 border-2 border-rose-300 text-rose-900 text-xs font-bold rounded-2xl flex items-center gap-2 animate-fade-in shadow-xs">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB: EDUCATION (FULL INLINE CRUD, ZERO POPUP GLITCHES)    */}
        {/* ========================================================= */}
        {subTab === 'education' && (
          <div className="space-y-5 animate-fade-in">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-indigo-50/60 p-4 rounded-xl border border-indigo-100">
              <div>
                <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                  <GraduationCap className="w-5 h-5 text-indigo-600" />
                  <span>Academic Education &amp; Credentials ({eduHistory.length})</span>
                </h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  Manage your university degrees, colleges, majors, CGPA/grades, and graduation dates.
                </p>
              </div>

              {!isAddingEdu && editingEduIndex === null && (
                <button
                  type="button"
                  id="add-new-education-btn"
                  onClick={handleOpenAddEdu}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-xs transition shrink-0"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Degree Record</span>
                </button>
              )}
            </div>

            {/* INLINE FORM: ADD OR EDIT EDUCATION */}
            {(isAddingEdu || editingEduIndex !== null) && (
              <div className="p-5 bg-indigo-50/40 border-2 border-indigo-200 rounded-2xl shadow-xs space-y-4">
                <div className="flex items-center justify-between border-b border-indigo-100 pb-2.5">
                  <h4 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                    <GraduationCap className="w-4 h-4 text-indigo-600" />
                    <span>{editingEduIndex !== null ? 'Edit Academic Degree' : 'Add New Academic Degree'}</span>
                  </h4>
                  <button
                    type="button"
                    onClick={() => {
                      setIsAddingEdu(false);
                      setEditingEduIndex(null);
                    }}
                    className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <form onSubmit={handleSaveEdu} className="space-y-4 text-xs">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Degree / Qualification Name <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={eduDegree}
                        onChange={(e) => setEduDegree(e.target.value)}
                        placeholder="e.g. Bachelor of Science (B.S.), Master of Science, High School Diploma"
                        className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2.5 font-medium text-slate-800 focus:outline-none focus:border-indigo-500"
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        School / College / University Name <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={eduInstitution}
                        onChange={(e) => setEduInstitution(e.target.value)}
                        placeholder="e.g. University of California, Berkeley or NUST Islamabad"
                        className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2.5 font-medium text-slate-800 focus:outline-none focus:border-indigo-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Major / Field of Study
                      </label>
                      <input
                        type="text"
                        value={eduFieldOfStudy}
                        onChange={(e) => setEduFieldOfStudy(e.target.value)}
                        placeholder="e.g. Computer Science, AI, Software Engineering"
                        className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2.5 font-medium text-slate-800 focus:outline-none focus:border-indigo-500"
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Start Year
                      </label>
                      <input
                        type="text"
                        value={eduStartYear}
                        onChange={(e) => setEduStartYear(e.target.value)}
                        placeholder="e.g. 2021"
                        className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2.5 font-medium text-slate-800 focus:outline-none focus:border-indigo-500"
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        End / Graduation Year
                      </label>
                      <input
                        type="text"
                        disabled={eduIsCurrent}
                        value={eduIsCurrent ? 'Present (In Progress)' : eduEndYear}
                        onChange={(e) => setEduEndYear(e.target.value)}
                        placeholder="e.g. 2025"
                        className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2.5 font-medium text-slate-800 focus:outline-none focus:border-indigo-500 disabled:opacity-60 disabled:bg-slate-100"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
                    <div>
                      <label className="flex items-center text-xs font-semibold text-slate-700 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={eduIsCurrent}
                          onChange={(e) => setEduIsCurrent(e.target.checked)}
                          className="rounded text-indigo-600 focus:ring-0 mr-2 w-4 h-4"
                        />
                        <span>Currently enrolled / Degree in progress</span>
                      </label>
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Grade / CGPA / Percentage (Optional)
                      </label>
                      <input
                        type="text"
                        value={eduGrade}
                        onChange={(e) => setEduGrade(e.target.value)}
                        placeholder="e.g. 3.85 / 4.00 GPA, 85%, or First Class Honours"
                        className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2.5 font-medium text-slate-800 focus:outline-none focus:border-indigo-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Honors, Activities, Relevant Coursework &amp; Thesis (Optional)
                    </label>
                    <textarea
                      rows={2}
                      value={eduActivities}
                      onChange={(e) => setEduActivities(e.target.value)}
                      placeholder="e.g. Dean's Honor Roll, Algorithms & Data Structures, Distributed Computing..."
                      className="w-full bg-white border border-slate-300 rounded-xl p-3 font-medium text-slate-800 focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-indigo-100">
                    <button
                      type="button"
                      onClick={() => {
                        setIsAddingEdu(false);
                        setEditingEduIndex(null);
                      }}
                      className="px-4 py-2 border border-slate-300 hover:bg-slate-100 rounded-xl text-slate-700 font-bold transition"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      id="save-education-record-btn"
                      className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold shadow-xs transition flex items-center gap-1.5"
                    >
                      <Check className="w-4 h-4" />
                      <span>{editingEduIndex !== null ? 'Update Degree Record' : 'Save Degree Record'}</span>
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* LIST OF SAVED DEGREES */}
            {eduHistory.length === 0 && !isAddingEdu ? (
              <div className="p-8 text-center bg-slate-50 border border-dashed border-slate-300 rounded-2xl space-y-3">
                <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center mx-auto shadow-xs text-slate-400">
                  <GraduationCap className="w-6 h-6 text-indigo-500" />
                </div>
                <div className="space-y-1">
                  <h4 className="text-sm font-bold text-slate-800">No Education Records Yet</h4>
                  <p className="text-xs text-slate-500 max-w-md mx-auto">
                    Adding your academic degrees boosts your ATS credibility and unlocks recruiter eligibility filters requiring verified education credentials.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleOpenAddEdu}
                  className="px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 shadow-xs transition hover:bg-indigo-700"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Your First Degree</span>
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {eduHistory.map((item, idx) => (
                  <div
                    key={item.id || idx}
                    className="p-4 bg-white border border-slate-200 rounded-2xl flex flex-col sm:flex-row sm:items-start justify-between gap-4 transition hover:border-indigo-300 hover:shadow-xs"
                  >
                    <div className="space-y-1.5 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-sm text-slate-900">
                          {item.degree}
                        </span>
                        {item.fieldOfStudy && (
                          <span className="text-xs text-indigo-700 font-semibold bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-100">
                            in {item.fieldOfStudy}
                          </span>
                        )}
                        {item.grade && (
                          <span className="text-[11px] font-mono font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                            {item.grade}
                          </span>
                        )}
                      </div>

                      <div className="text-xs text-slate-700 font-medium flex items-center gap-1.5">
                        <Building2 className="w-3.5 h-3.5 text-slate-400" />
                        <span>{item.institution}</span>
                      </div>

                      <div className="text-[11px] text-slate-500 flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        <span>{item.startYear} – {item.endYear}</span>
                      </div>

                      {item.activities && (
                        <p className="text-xs text-slate-600 pt-1 italic border-t border-slate-100 mt-2">
                          <strong>Honors &amp; Activities:</strong> {item.activities}
                        </p>
                      )}
                    </div>

                    {/* Actions: Edit & Inline Confirm Delete */}
                    <div className="flex items-center gap-1.5 self-end sm:self-start shrink-0">
                      {eduDeleteConfirmIndex === idx ? (
                        <div className="flex items-center gap-1 bg-rose-50 border border-rose-200 p-1.5 rounded-xl">
                          <span className="text-[11px] text-rose-700 font-bold px-1">Delete?</span>
                          <button
                            type="button"
                            onClick={() => handleDeleteEdu(idx)}
                            className="px-2 py-1 bg-rose-600 text-white rounded-lg text-xs font-bold hover:bg-rose-700"
                          >
                            Yes
                          </button>
                          <button
                            type="button"
                            onClick={() => setEduDeleteConfirmIndex(null)}
                            className="px-2 py-1 bg-white text-slate-700 border border-slate-200 rounded-lg text-xs font-bold hover:bg-slate-50"
                          >
                            No
                          </button>
                        </div>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => handleOpenEditEdu(idx)}
                            className="p-2 text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition"
                            title="Edit Degree Record"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEduDeleteConfirmIndex(idx)}
                            className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                            title="Delete Degree Record"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB: BASIC INFO & AVATAR                                  */}
        {/* ========================================================= */}
        {subTab === 'basic' && (
          <div className="space-y-6 animate-fade-in">
            {/* Avatar section */}
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-4">
              <div className="flex flex-col sm:flex-row items-start sm:items-center space-y-3 sm:space-y-0 sm:space-x-4">
                <div className="relative group shrink-0">
                  <img
                    src={avatarUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(fullName || user.name || 'Candidate')}&background=4f46e5&color=fff&bold=true`}
                    alt="Candidate Profile Thumbnail"
                    className="w-16 h-16 rounded-full object-cover border-2 border-indigo-300 shadow-xs"
                  />
                  <label className="absolute inset-0 bg-slate-900/40 rounded-full opacity-0 group-hover:opacity-100 flex items-center justify-center cursor-pointer transition">
                    <Camera className="w-5 h-5 text-white" />
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          const reader = new FileReader();
                          reader.onload = (ev) => {
                            if (ev.target?.result) {
                              setAvatarUrl(ev.target.result as string);
                              commitChanges({ avatar: ev.target.result as string });
                              showNotification('Profile avatar updated!');
                            }
                          };
                          reader.readAsDataURL(file);
                        }
                      }}
                    />
                  </label>
                </div>
                <div className="flex-1 space-y-1">
                  <h4 className="font-bold text-slate-800 text-xs">Profile Photo / Avatar</h4>
                  <p className="text-[11px] text-slate-500">
                    Upload a high-resolution photo or provide an external image URL below.
                  </p>
                  <input
                    type="text"
                    value={avatarUrl}
                    onChange={(e) => setAvatarUrl(e.target.value)}
                    placeholder="https://... or upload photo above"
                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-700 font-mono"
                  />
                </div>
              </div>
            </div>

            {/* Profile Inputs */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Full Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 font-medium text-slate-800 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Email Address
                </label>
                <div className="relative">
                  <input
                    type="email"
                    disabled
                    value={user.email}
                    className="w-full bg-slate-100 border border-slate-200 rounded-xl px-3 py-2.5 font-medium text-slate-500 cursor-not-allowed"
                  />
                  <span className="absolute right-3 top-2.5 px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">
                    Verified
                  </span>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Professional Headline
                </label>
                <input
                  type="text"
                  value={headline}
                  onChange={(e) => setHeadline(e.target.value)}
                  placeholder="e.g. Full Stack Developer | AI Systems Enthusiast"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 font-medium text-slate-800 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Target Desired Role
                </label>
                <input
                  type="text"
                  value={desiredRole}
                  onChange={(e) => setDesiredRole(e.target.value)}
                  placeholder="e.g. Junior Frontend Developer or Lead Architect"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 font-medium text-slate-800 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Location / City, Country
                </label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g. San Francisco, CA or Remote"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 font-medium text-slate-800 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Contact Phone Number
                </label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="e.g. +1 (555) 019-2831"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 font-medium text-slate-800 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Total Years of Experience
                </label>
                <input
                  type="number"
                  min={0}
                  max={45}
                  value={expYears}
                  onChange={(e) => setExpYears(Number(e.target.value))}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 font-medium text-slate-800 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Desired Base Salary ($/yr)
                </label>
                <input
                  type="number"
                  step={5000}
                  value={desiredMinSalary}
                  onChange={(e) => setDesiredMinSalary(Number(e.target.value))}
                  placeholder="e.g. 85000"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 font-medium text-slate-800 focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            {/* Bio */}
            <div>
              <label className="block font-bold text-slate-700 mb-1 text-xs">
                Professional Bio &amp; Executive Summary
              </label>
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Highlight your background, core strengths, and what you bring to engineering teams..."
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-800 focus:outline-none focus:border-indigo-500"
              />
            </div>

            {/* Online Profiles */}
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3 text-xs">
              <div className="font-bold text-slate-800 flex items-center gap-1.5">
                <Globe className="w-4 h-4 text-indigo-600" />
                <span>Web Links &amp; Portfolios</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Portfolio Website</label>
                  <input
                    type="url"
                    value={portfolioUrl}
                    onChange={(e) => setPortfolioUrl(e.target.value)}
                    placeholder="https://myportfolio.dev"
                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">GitHub Profile</label>
                  <input
                    type="url"
                    value={githubUrl}
                    onChange={(e) => setGithubUrl(e.target.value)}
                    placeholder="https://github.com/username"
                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">LinkedIn Profile</label>
                  <input
                    type="url"
                    value={linkedinUrl}
                    onChange={(e) => setLinkedinUrl(e.target.value)}
                    placeholder="https://linkedin.com/in/username"
                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={handleSaveAll}
                className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-xs transition"
              >
                <Save className="w-4 h-4" />
                <span>Save Basic Profile Changes</span>
              </button>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB: WORK EXPERIENCE (FULL INLINE CRUD)                    */}
        {/* ========================================================= */}
        {subTab === 'experience' && (
          <div className="space-y-5 animate-fade-in">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-amber-50/60 p-4 rounded-xl border border-amber-200">
              <div>
                <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                  <Briefcase className="w-5 h-5 text-amber-600" />
                  <span>Work Experience &amp; Professional Career ({workHistory.length})</span>
                </h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  Add past jobs, internships, freelance positions, and key technical contributions.
                </p>
              </div>

              {!isAddingWork && editingWorkIndex === null && (
                <button
                  type="button"
                  id="add-new-work-btn"
                  onClick={handleOpenAddWork}
                  className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-xs transition shrink-0"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Experience</span>
                </button>
              )}
            </div>

            {/* INLINE FORM: ADD OR EDIT WORK */}
            {(isAddingWork || editingWorkIndex !== null) && (
              <div className="p-5 bg-amber-50/40 border-2 border-amber-200 rounded-2xl shadow-xs space-y-4">
                <div className="flex items-center justify-between border-b border-amber-100 pb-2.5">
                  <h4 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                    <Briefcase className="w-4 h-4 text-amber-600" />
                    <span>{editingWorkIndex !== null ? 'Edit Work Experience' : 'Add Work Experience'}</span>
                  </h4>
                  <button
                    type="button"
                    onClick={() => {
                      setIsAddingWork(false);
                      setEditingWorkIndex(null);
                    }}
                    className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <form onSubmit={handleSaveWork} className="space-y-4 text-xs">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Role / Job Title <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={workRole}
                        onChange={(e) => setWorkRole(e.target.value)}
                        placeholder="e.g. Software Engineer, Frontend Intern"
                        className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2.5 font-medium text-slate-800 focus:outline-none focus:border-indigo-500"
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Company / Organization <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={workCompany}
                        onChange={(e) => setWorkCompany(e.target.value)}
                        placeholder="e.g. Google, TechCorp Inc., Freelance"
                        className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2.5 font-medium text-slate-800 focus:outline-none focus:border-indigo-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Location</label>
                      <input
                        type="text"
                        value={workLocation}
                        onChange={(e) => setWorkLocation(e.target.value)}
                        placeholder="e.g. New York, NY / Remote"
                        className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2.5 font-medium text-slate-800 focus:outline-none focus:border-indigo-500"
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Start Date / Year</label>
                      <input
                        type="text"
                        value={workStartDate}
                        onChange={(e) => setWorkStartDate(e.target.value)}
                        placeholder="e.g. Jan 2023"
                        className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2.5 font-medium text-slate-800 focus:outline-none focus:border-indigo-500"
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">End Date / Year</label>
                      <input
                        type="text"
                        disabled={workIsCurrent}
                        value={workIsCurrent ? 'Present' : workEndDate}
                        onChange={(e) => setWorkEndDate(e.target.value)}
                        placeholder="e.g. Dec 2024"
                        className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2.5 font-medium text-slate-800 focus:outline-none focus:border-indigo-500 disabled:opacity-60 disabled:bg-slate-100"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="flex items-center text-xs font-semibold text-slate-700 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={workIsCurrent}
                        onChange={(e) => setWorkIsCurrent(e.target.checked)}
                        className="rounded text-indigo-600 focus:ring-0 mr-2 w-4 h-4"
                      />
                      <span>I currently work in this role</span>
                    </label>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Key Responsibilities &amp; Technical Achievements
                    </label>
                    <textarea
                      rows={3}
                      value={workDesc}
                      onChange={(e) => setWorkDesc(e.target.value)}
                      placeholder="e.g. Built React web apps, reduced API response latency by 35% with Redis caching..."
                      className="w-full bg-white border border-slate-300 rounded-xl p-3 font-medium text-slate-800 focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-amber-100">
                    <button
                      type="button"
                      onClick={() => {
                        setIsAddingWork(false);
                        setEditingWorkIndex(null);
                      }}
                      className="px-4 py-2 border border-slate-300 hover:bg-slate-100 rounded-xl text-slate-700 font-bold transition"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl font-bold shadow-xs transition flex items-center gap-1.5"
                    >
                      <Check className="w-4 h-4" />
                      <span>{editingWorkIndex !== null ? 'Update Experience' : 'Save Experience'}</span>
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* LIST OF SAVED WORK EXPERIENCES */}
            {workHistory.length === 0 && !isAddingWork ? (
              <div className="p-8 text-center bg-slate-50 border border-dashed border-slate-300 rounded-2xl space-y-3">
                <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center mx-auto shadow-xs text-slate-400">
                  <Briefcase className="w-6 h-6 text-amber-500" />
                </div>
                <div className="space-y-1">
                  <h4 className="text-sm font-bold text-slate-800">No Work Experience Added Yet</h4>
                  <p className="text-xs text-slate-500 max-w-md mx-auto">
                    List past full-time, part-time, internship, or freelance experiences to show practical engineering capability.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleOpenAddWork}
                  className="px-4 py-2 bg-amber-600 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 shadow-xs transition hover:bg-amber-700"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Your First Role</span>
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {workHistory.map((item, idx) => (
                  <div
                    key={item.id || idx}
                    className="p-4 bg-white border border-slate-200 rounded-2xl flex flex-col sm:flex-row sm:items-start justify-between gap-4 transition hover:border-amber-300 hover:shadow-xs"
                  >
                    <div className="space-y-1.5 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-sm text-slate-900">{item.role}</span>
                        <span className="text-xs text-amber-800 font-semibold bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
                          {item.company}
                        </span>
                        {item.location && (
                          <span className="text-[11px] text-slate-500 flex items-center gap-1">
                            <MapPin className="w-3 h-3" />
                            {item.location}
                          </span>
                        )}
                      </div>

                      <div className="text-[11px] text-slate-500 flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        <span>{item.duration || `${item.startDate || ''} – ${item.endDate || 'Present'}`}</span>
                      </div>

                      {(item.description || (Array.isArray(item.highlights) && item.highlights.length > 0)) && (
                        <p className="text-xs text-slate-600 pt-1 leading-relaxed border-t border-slate-100 mt-2">
                          {item.description || (Array.isArray(item.highlights) ? item.highlights.join('. ') : '')}
                        </p>
                      )}
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-1.5 self-end sm:self-start shrink-0">
                      {workDeleteConfirmIndex === idx ? (
                        <div className="flex items-center gap-1 bg-rose-50 border border-rose-200 p-1.5 rounded-xl">
                          <span className="text-[11px] text-rose-700 font-bold px-1">Delete?</span>
                          <button
                            type="button"
                            onClick={() => handleDeleteWork(idx)}
                            className="px-2 py-1 bg-rose-600 text-white rounded-lg text-xs font-bold hover:bg-rose-700"
                          >
                            Yes
                          </button>
                          <button
                            type="button"
                            onClick={() => setWorkDeleteConfirmIndex(null)}
                            className="px-2 py-1 bg-white text-slate-700 border border-slate-200 rounded-lg text-xs font-bold hover:bg-slate-50"
                          >
                            No
                          </button>
                        </div>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => handleOpenEditWork(idx)}
                            className="p-2 text-slate-600 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition"
                            title="Edit Work Record"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setWorkDeleteConfirmIndex(idx)}
                            className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                            title="Delete Work Record"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB: PROJECTS (FULL INLINE CRUD)                          */}
        {/* ========================================================= */}
        {subTab === 'projects' && (
          <div className="space-y-5 animate-fade-in">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-emerald-50/60 p-4 rounded-xl border border-emerald-200">
              <div>
                <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                  <FolderGit2 className="w-5 h-5 text-emerald-600" />
                  <span>Technical &amp; Academic Projects ({projectsList.length})</span>
                </h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  Highlight web apps, AI tools, libraries, or open-source software you have created.
                </p>
              </div>

              {!isAddingProject && editingProjectIndex === null && (
                <button
                  type="button"
                  id="add-new-project-btn"
                  onClick={handleOpenAddProject}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-xs transition shrink-0"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Project</span>
                </button>
              )}
            </div>

            {/* INLINE FORM: ADD OR EDIT PROJECT */}
            {(isAddingProject || editingProjectIndex !== null) && (
              <div className="p-5 bg-emerald-50/40 border-2 border-emerald-200 rounded-2xl shadow-xs space-y-4">
                <div className="flex items-center justify-between border-b border-emerald-100 pb-2.5">
                  <h4 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                    <FolderGit2 className="w-4 h-4 text-emerald-600" />
                    <span>{editingProjectIndex !== null ? 'Edit Project' : 'Add Project'}</span>
                  </h4>
                  <button
                    type="button"
                    onClick={() => {
                      setIsAddingProject(false);
                      setEditingProjectIndex(null);
                    }}
                    className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <form onSubmit={handleSaveProject} className="space-y-4 text-xs">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Project Title <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={projTitle}
                      onChange={(e) => setProjTitle(e.target.value)}
                      placeholder="e.g. Distributed ATS Parser & Job Matcher"
                      className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2.5 font-medium text-slate-800 focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Technologies Used (comma separated)
                    </label>
                    <input
                      type="text"
                      value={projTech}
                      onChange={(e) => setProjTech(e.target.value)}
                      placeholder="e.g. React, TypeScript, Node.js, PyTorch, MongoDB"
                      className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2.5 font-medium text-slate-800 focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Live Demo Link (Optional)</label>
                      <input
                        type="url"
                        value={projLink}
                        onChange={(e) => setProjLink(e.target.value)}
                        placeholder="https://myproject.live"
                        className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 font-mono"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">GitHub Repo Link (Optional)</label>
                      <input
                        type="url"
                        value={projGithub}
                        onChange={(e) => setProjGithub(e.target.value)}
                        placeholder="https://github.com/user/project"
                        className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 font-mono"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Project Description &amp; Impact</label>
                    <textarea
                      rows={3}
                      value={projDesc}
                      onChange={(e) => setProjDesc(e.target.value)}
                      placeholder="Describe what the system does, architectural choices, and performance metrics..."
                      className="w-full bg-white border border-slate-300 rounded-xl p-3 font-medium text-slate-800 focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-emerald-100">
                    <button
                      type="button"
                      onClick={() => {
                        setIsAddingProject(false);
                        setEditingProjectIndex(null);
                      }}
                      className="px-4 py-2 border border-slate-300 hover:bg-slate-100 rounded-xl text-slate-700 font-bold transition"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold shadow-xs transition flex items-center gap-1.5"
                    >
                      <Check className="w-4 h-4" />
                      <span>{editingProjectIndex !== null ? 'Update Project' : 'Save Project'}</span>
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* LIST OF SAVED PROJECTS */}
            {projectsList.length === 0 && !isAddingProject ? (
              <div className="p-8 text-center bg-slate-50 border border-dashed border-slate-300 rounded-2xl space-y-3">
                <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center mx-auto shadow-xs text-slate-400">
                  <FolderGit2 className="w-6 h-6 text-emerald-500" />
                </div>
                <div className="space-y-1">
                  <h4 className="text-sm font-bold text-slate-800">No Projects Added Yet</h4>
                  <p className="text-xs text-slate-500 max-w-md mx-auto">
                    Showcase your software applications, machine learning experiments, or open-source repositories to recruiters.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleOpenAddProject}
                  className="px-4 py-2 bg-emerald-600 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 shadow-xs transition hover:bg-emerald-700"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Your First Project</span>
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {projectsList.map((item, idx) => (
                  <div
                    key={item.id || idx}
                    className="p-4 bg-white border border-slate-200 rounded-2xl flex flex-col sm:flex-row sm:items-start justify-between gap-4 transition hover:border-emerald-300 hover:shadow-xs"
                  >
                    <div className="space-y-2 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-sm text-slate-900">{item.title}</span>
                        {item.link && (
                          <a
                            href={item.link}
                            target="_blank"
                            rel="noreferrer"
                            className="text-xs text-emerald-700 hover:underline flex items-center gap-1 font-semibold"
                          >
                            <span>Live Demo</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                        {item.githubUrl && (
                          <a
                            href={item.githubUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="text-xs text-slate-700 hover:text-black flex items-center gap-1 font-semibold"
                          >
                            <span>GitHub</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>

                      {Array.isArray(item.technologies) && item.technologies.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {item.technologies.map((t, tidx) => (
                            <span
                              key={tidx}
                              className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200"
                            >
                              {t}
                            </span>
                          ))}
                        </div>
                      )}

                      {item.description && (
                        <p className="text-xs text-slate-600 pt-1 leading-relaxed border-t border-slate-100 mt-1">
                          {item.description}
                        </p>
                      )}
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-1.5 self-end sm:self-start shrink-0">
                      {projDeleteConfirmIndex === idx ? (
                        <div className="flex items-center gap-1 bg-rose-50 border border-rose-200 p-1.5 rounded-xl">
                          <span className="text-[11px] text-rose-700 font-bold px-1">Delete?</span>
                          <button
                            type="button"
                            onClick={() => handleDeleteProject(idx)}
                            className="px-2 py-1 bg-rose-600 text-white rounded-lg text-xs font-bold hover:bg-rose-700"
                          >
                            Yes
                          </button>
                          <button
                            type="button"
                            onClick={() => setProjDeleteConfirmIndex(null)}
                            className="px-2 py-1 bg-white text-slate-700 border border-slate-200 rounded-lg text-xs font-bold hover:bg-slate-50"
                          >
                            No
                          </button>
                        </div>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => handleOpenEditProject(idx)}
                            className="p-2 text-slate-600 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition"
                            title="Edit Project"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setProjDeleteConfirmIndex(idx)}
                            className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                            title="Delete Project"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB: CERTIFICATIONS (FULL INLINE CRUD)                    */}
        {/* ========================================================= */}
        {subTab === 'certifications' && (
          <div className="space-y-5 animate-fade-in">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-purple-50/60 p-4 rounded-xl border border-purple-200">
              <div>
                <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                  <Award className="w-5 h-5 text-purple-600" />
                  <span>Licenses &amp; Professional Certifications ({certificationsList.length})</span>
                </h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  Verified cloud certifications, AI accreditations, and technical certificates.
                </p>
              </div>

              {!isAddingCert && editingCertIndex === null && (
                <button
                  type="button"
                  id="add-new-cert-btn"
                  onClick={handleOpenAddCert}
                  className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-xs transition shrink-0"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Certification</span>
                </button>
              )}
            </div>

            {/* INLINE FORM: ADD OR EDIT CERT */}
            {(isAddingCert || editingCertIndex !== null) && (
              <div className="p-5 bg-purple-50/40 border-2 border-purple-200 rounded-2xl shadow-xs space-y-4">
                <div className="flex items-center justify-between border-b border-purple-100 pb-2.5">
                  <h4 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                    <Award className="w-4 h-4 text-purple-600" />
                    <span>{editingCertIndex !== null ? 'Edit Certification' : 'Add Certification'}</span>
                  </h4>
                  <button
                    type="button"
                    onClick={() => {
                      setIsAddingCert(false);
                      setEditingCertIndex(null);
                    }}
                    className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <form onSubmit={handleSaveCert} className="space-y-4 text-xs">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Certification Name <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={certName}
                        onChange={(e) => setCertName(e.target.value)}
                        placeholder="e.g. AWS Certified Solutions Architect, Google Professional ML Engineer"
                        className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2.5 font-medium text-slate-800 focus:outline-none focus:border-indigo-500"
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Issuing Organization <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={certIssuer}
                        onChange={(e) => setCertIssuer(e.target.value)}
                        placeholder="e.g. Amazon Web Services, Google Cloud, Meta, Coursera"
                        className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2.5 font-medium text-slate-800 focus:outline-none focus:border-indigo-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Issue Date</label>
                      <input
                        type="text"
                        value={certIssueDate}
                        onChange={(e) => setCertIssueDate(e.target.value)}
                        placeholder="e.g. 2024"
                        className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2.5 font-medium text-slate-800 focus:outline-none focus:border-indigo-500"
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Credential ID (Optional)</label>
                      <input
                        type="text"
                        value={certId}
                        onChange={(e) => setCertId(e.target.value)}
                        placeholder="e.g. AWS-123456"
                        className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2.5 font-medium text-slate-800 focus:outline-none focus:border-indigo-500"
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Verification URL (Optional)</label>
                      <input
                        type="url"
                        value={certUrl}
                        onChange={(e) => setCertUrl(e.target.value)}
                        placeholder="https://credly.com/..."
                        className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2.5 font-medium text-slate-800 focus:outline-none focus:border-indigo-500"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-purple-100">
                    <button
                      type="button"
                      onClick={() => {
                        setIsAddingCert(false);
                        setEditingCertIndex(null);
                      }}
                      className="px-4 py-2 border border-slate-300 hover:bg-slate-100 rounded-xl text-slate-700 font-bold transition"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl font-bold shadow-xs transition flex items-center gap-1.5"
                    >
                      <Check className="w-4 h-4" />
                      <span>{editingCertIndex !== null ? 'Update Certification' : 'Save Certification'}</span>
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* LIST OF SAVED CERTIFICATIONS */}
            {certificationsList.length === 0 && !isAddingCert ? (
              <div className="p-8 text-center bg-slate-50 border border-dashed border-slate-300 rounded-2xl space-y-3">
                <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center mx-auto shadow-xs text-slate-400">
                  <Award className="w-6 h-6 text-purple-500" />
                </div>
                <div className="space-y-1">
                  <h4 className="text-sm font-bold text-slate-800">No Certifications Added Yet</h4>
                  <p className="text-xs text-slate-500 max-w-md mx-auto">
                    Add certificates from AWS, Google Cloud, Microsoft, or specialized institutes to demonstrate verified industry competencies.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleOpenAddCert}
                  className="px-4 py-2 bg-purple-600 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 shadow-xs transition hover:bg-purple-700"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Your First Certification</span>
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {certificationsList.map((item, idx) => (
                  <div
                    key={item.id || idx}
                    className="p-4 bg-white border border-slate-200 rounded-2xl flex flex-col sm:flex-row sm:items-start justify-between gap-4 transition hover:border-purple-300 hover:shadow-xs"
                  >
                    <div className="space-y-1.5 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-sm text-slate-900">{item.name}</span>
                        <span className="text-xs text-purple-800 font-semibold bg-purple-50 px-2 py-0.5 rounded-md border border-purple-200">
                          {item.issuer}
                        </span>
                        {item.issueDate && (
                          <span className="text-[11px] text-slate-500">
                            Issued: {item.issueDate}
                          </span>
                        )}
                      </div>

                      {item.credentialId && (
                        <p className="text-[11px] font-mono text-slate-500">
                          ID: {item.credentialId}
                        </p>
                      )}

                      {item.credentialUrl && (
                        <a
                          href={item.credentialUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs text-indigo-600 hover:underline inline-flex items-center gap-1 font-semibold pt-1"
                        >
                          <span>Verify Credential</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-1.5 self-end sm:self-start shrink-0">
                      {certDeleteConfirmIndex === idx ? (
                        <div className="flex items-center gap-1 bg-rose-50 border border-rose-200 p-1.5 rounded-xl">
                          <span className="text-[11px] text-rose-700 font-bold px-1">Delete?</span>
                          <button
                            type="button"
                            onClick={() => handleDeleteCert(idx)}
                            className="px-2 py-1 bg-rose-600 text-white rounded-lg text-xs font-bold hover:bg-rose-700"
                          >
                            Yes
                          </button>
                          <button
                            type="button"
                            onClick={() => setCertDeleteConfirmIndex(null)}
                            className="px-2 py-1 bg-white text-slate-700 border border-slate-200 rounded-lg text-xs font-bold hover:bg-slate-50"
                          >
                            No
                          </button>
                        </div>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => handleOpenEditCert(idx)}
                            className="p-2 text-slate-600 hover:text-purple-600 hover:bg-purple-50 rounded-lg transition"
                            title="Edit Certification"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setCertDeleteConfirmIndex(idx)}
                            className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                            title="Delete Certification"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB: SKILLS (ADD, REMOVE, SUGGESTIONS)                     */}
        {/* ========================================================= */}
        {subTab === 'skills' && (
          <div className="space-y-6 animate-fade-in">
            <div className="p-4 bg-teal-50/50 border border-teal-200 rounded-xl space-y-3">
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <Tag className="w-4 h-4 text-teal-600" />
                <span>Technical &amp; Domain Skills ({skillsList.length})</span>
              </h3>
              <p className="text-xs text-slate-600">
                Type any skill name to add it, or click from the popular engineering skill tags below.
              </p>

              <div className="flex items-center gap-2 max-w-lg">
                <input
                  type="text"
                  value={newSkillInput}
                  onChange={(e) => setNewSkillInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddSkill();
                    }
                  }}
                  placeholder="e.g. Next.js, PyTorch, GraphQL..."
                  className="flex-1 bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:border-indigo-500"
                />
                <button
                  type="button"
                  id="add-custom-skill-btn"
                  onClick={() => handleAddSkill()}
                  className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold flex items-center gap-1 shadow-xs transition"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Skill</span>
                </button>
              </div>
            </div>

            {/* Popular Skill Badges */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-700">
                1-Click Quick Add Popular Skills:
              </label>
              <div className="flex flex-wrap gap-1.5">
                {POPULAR_SKILLS.map((sk) => {
                  const alreadyHas = skillsList.some((s) => s.toLowerCase() === sk.toLowerCase());
                  return (
                    <button
                      key={sk}
                      type="button"
                      disabled={alreadyHas}
                      onClick={() => handleAddSkill(sk)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1 transition ${
                        alreadyHas
                          ? 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed opacity-60'
                          : 'bg-white text-slate-700 border border-slate-300 hover:border-teal-500 hover:text-teal-700 shadow-2xs'
                      }`}
                    >
                      <Plus className="w-3 h-3" />
                      <span>{sk}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Active Skills List */}
            <div className="space-y-2 pt-2 border-t border-slate-200">
              <label className="block text-xs font-bold text-slate-800">
                Your Profile Skills ({skillsList.length}):
              </label>

              {skillsList.length === 0 ? (
                <div className="p-6 text-center bg-slate-50 border border-dashed border-slate-200 rounded-xl text-slate-500 text-xs">
                  No skills added yet. Add skills to increase your automatic job matching scores.
                </div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {skillsList.map((skill, sIdx) => (
                    <span
                      key={sIdx}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-900 text-xs font-bold shadow-2xs"
                    >
                      <span>{skill}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveSkill(skill)}
                        className="text-indigo-400 hover:text-rose-600 rounded-full p-0.5 transition"
                        title={`Remove ${skill}`}
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB: JOB SEARCH STATUS & PRIVACY                         */}
        {/* ========================================================= */}
        {subTab === 'status' && (
          <div className="space-y-6 animate-fade-in">
            <div className="p-5 bg-blue-50/50 border border-blue-200 rounded-2xl space-y-4">
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-blue-600" />
                <span>Job Search Status &amp; Talent Pool Visibility</span>
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div
                  onClick={() => {
                    setWorkStatus('open_to_work');
                    commitChanges({ workStatus: 'open_to_work' });
                    showNotification('Status updated: Open to Work!');
                  }}
                  className={`p-4 rounded-xl border-2 cursor-pointer transition ${
                    workStatus === 'open_to_work'
                      ? 'border-emerald-500 bg-emerald-50/50 text-slate-900'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm text-emerald-800">Open to Work (Actively Looking)</span>
                    {workStatus === 'open_to_work' && <CheckCircle2 className="w-5 h-5 text-emerald-600" />}
                  </div>
                  <p className="text-xs text-slate-600 mt-1">
                    Your profile is actively indexed in corporate recruiter candidate pools for direct interviews and headhunting.
                  </p>
                </div>

                <div
                  onClick={() => {
                    setWorkStatus('already_working');
                    commitChanges({ workStatus: 'already_working' });
                    showNotification('Status updated: Employed / Sourcing Paused.');
                  }}
                  className={`p-4 rounded-xl border-2 cursor-pointer transition ${
                    workStatus === 'already_working'
                      ? 'border-blue-500 bg-blue-50/50 text-slate-900'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm text-blue-800">Employed / Already Working</span>
                    {workStatus === 'already_working' && <CheckCircle2 className="w-5 h-5 text-blue-600" />}
                  </div>
                  <p className="text-xs text-slate-600 mt-1">
                    Pauses active recruiter headhunting while allowing you to bookmark jobs and analyze skill roadmaps.
                  </p>
                </div>
              </div>

              {workStatus === 'already_working' && (
                <div className="pt-2">
                  <label className="block font-bold text-slate-700 text-xs mb-1">
                    Current Employer / Company Name
                  </label>
                  <input
                    type="text"
                    value={currentCompany}
                    onChange={(e) => {
                      setCurrentCompany(e.target.value);
                      commitChanges({ currentCompany: e.target.value });
                    }}
                    placeholder="e.g. Google, Microsoft, CloudScale"
                    className="w-full sm:w-80 bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-medium text-slate-800"
                  />
                </div>
              )}
            </div>

            {/* Privacy & Alerts */}
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3 text-xs">
              <h4 className="font-bold text-slate-800">Notification &amp; Privacy Preferences</h4>
              
              <div className="space-y-2">
                <label className="flex items-center text-slate-700 font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={privacyMode === 'public'}
                    onChange={(e) => {
                      const mode = e.target.checked ? 'public' : 'private';
                      setPrivacyMode(mode);
                      commitChanges({ privacyMode: mode });
                    }}
                    className="rounded text-indigo-600 focus:ring-0 mr-2.5 w-4 h-4"
                  />
                  <span>Allow verified enterprise recruiters to view my public profile and contact details</span>
                </label>

                <label className="flex items-center text-slate-700 font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={emailAlerts}
                    onChange={(e) => {
                      setEmailAlerts(e.target.checked);
                      commitChanges({ emailAlerts: e.target.checked });
                    }}
                    className="rounded text-indigo-600 focus:ring-0 mr-2.5 w-4 h-4"
                  />
                  <span>Send notifications when new job postings match ≥80% with my verified skills</span>
                </label>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={handleSaveAll}
                className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-xs transition"
              >
                <Save className="w-4 h-4" />
                <span>Save Status &amp; Privacy Settings</span>
              </button>
            </div>
          </div>
        )}

      </div>

    </div>
  );
};
