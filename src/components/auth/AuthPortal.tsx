import React, { useState, useEffect } from 'react';
import { UserRole, User } from '../../types';
import {
  Sparkles,
  ShieldCheck,
  GraduationCap,
  Briefcase,
  Lock,
  Mail,
  User as UserIcon,
  Building,
  Building2,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  Eye,
  EyeOff,
  Star,
  KeyRound
} from 'lucide-react';
import { MOCK_STUDENT_USER, MOCK_RECRUITER_USER, MOCK_INSTITUTION_USER } from '../../data/mockData';

interface AuthPortalProps {
  onLogin: (user: User, role: UserRole) => void;
  initialRole?: UserRole;
  initialTab?: 'signin' | 'signup';
  onOpenAdminLogin?: () => void;
  onClose?: () => void;
}

export const AuthPortal: React.FC<AuthPortalProps> = ({
  onLogin,
  initialRole = 'student',
  initialTab = 'signin',
  onOpenAdminLogin,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'signin' | 'signup'>(initialTab);
  const [selectedRole, setSelectedRole] = useState<UserRole>(initialRole);

  // Form Fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [name, setName] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);

  // Student specific sign up fields
  const [headline, setHeadline] = useState('');
  const [skillsInput, setSkillsInput] = useState('');

  // Recruiter specific sign up fields
  const [companyName, setCompanyName] = useState('');
  const [industry, setIndustry] = useState('');

  // Institution specific sign up fields
  const [organizationName, setOrganizationName] = useState('');
  const [organizationType, setOrganizationType] = useState<'University' | 'Bootcamp' | 'Training Academy' | 'Vocational Institute'>('University');
  const [institutionRegion, setInstitutionRegion] = useState('Islamabad');

  // Error message state
  const [error, setError] = useState<string | null>(null);

  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (!onClose) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [onClose]);

  // Handle Quick Demo Login
  const handleDemoLogin = async (role: UserRole) => {
    const demoUser = role === 'student' ? MOCK_STUDENT_USER : role === 'recruiter' ? MOCK_RECRUITER_USER : MOCK_INSTITUTION_USER;
    try {
      setIsLoading(true);
      // 1. Try signing in first to fetch latest persisted profile from MongoDB Atlas
      const loginRes = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: demoUser.email,
          password: 'demo_password_123',
          role,
        }),
      });
      if (loginRes.ok) {
        const loginData = await loginRes.json();
        if (loginData.success && loginData.user) {
          onLogin(loginData.user, role);
          return;
        }
      }

      // 2. If not registered yet in Atlas, register demo account with deterministic id
      const regRes = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: demoUser.id,
          name: demoUser.name,
          email: demoUser.email,
          password: 'demo_password_123',
          role: role,
          avatar: demoUser.avatar,
          studentProfile: demoUser.studentProfile,
          recruiterProfile: demoUser.recruiterProfile,
          institutionProfile: demoUser.institutionProfile,
        }),
      });
      if (regRes.ok) {
        const regData = await regRes.json();
        if (regData.success && regData.user) {
          onLogin(regData.user, role);
          return;
        }
      }
      onLogin(demoUser, role);
    } catch (e) {
      onLogin(demoUser, role);
    } finally {
      setIsLoading(false);
    }
  };

  // Handle Form Submit
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (activeTab === 'signin') {
      if (!email || !password) {
        setError('Please provide both email address and password.');
        return;
      }

      setIsLoading(true);
      try {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email,
            password,
            role: selectedRole,
          }),
        });

        const data = await res.json();
        if (!res.ok || !data.success) {
          // Only fallback if user is using the explicit demo email accounts
          if (email.toLowerCase() === 'alex.morgan@email.com') {
            onLogin(MOCK_STUDENT_USER, 'student');
            return;
          }
          if (email.toLowerCase() === 'sarah.j@techforge.io') {
            onLogin(MOCK_RECRUITER_USER, 'recruiter');
            return;
          }
          if (email.toLowerCase() === 'admission@abasynisb.edu.pk') {
            onLogin(MOCK_INSTITUTION_USER, 'institution');
            return;
          }
          setError(data.error || 'Authentication failed. Check your credentials or click Sign Up to register a new account.');
          return;
        }

        onLogin(data.user, data.user.role || selectedRole);
      } catch (err: any) {
        setError('Network error connecting to MongoDB Atlas server.');
      } finally {
        setIsLoading(false);
      }
    } else {
      // Sign Up Flow
      if (!name || !email || !password) {
        setError('Please fill in all required registration fields.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match. Please re-enter passwords.');
        return;
      }

      setIsLoading(true);
      try {
        let payload: any = {
          name,
          email,
          password,
          role: selectedRole,
        };

        const initialsAvatar = `https://ui-avatars.com/api/?name=${encodeURIComponent(name.trim())}&background=4f46e5&color=ffffff&bold=true`;

        if (selectedRole === 'student') {
          payload.avatar = initialsAvatar;
          payload.studentProfile = {
            headline: headline.trim(),
            phone: '',
            location: '',
            bio: '',
            experienceYears: 0,
            desiredRole: headline.trim(),
            desiredMinSalary: 0,
            workStatus: 'open_to_work',
            currentCompany: '',
            privacyMode: 'public',
            emailAlerts: true,
            savedJobIds: [],
            portfolioUrl: '',
            githubUrl: '',
            linkedinUrl: '',
            skills: skillsInput ? skillsInput.split(',').map((s) => s.trim()).filter(Boolean) : [],
            education: [],
            workHistory: [],
            projects: [],
            certifications: [],
            resume: null,
          };
        } else if (selectedRole === 'institution') {
          payload.avatar = `https://ui-avatars.com/api/?name=${encodeURIComponent(organizationName.trim() || name.trim())}&background=059669&color=ffffff&bold=true`;
          payload.institutionProfile = {
            organizationName: organizationName.trim() || name.trim(),
            organizationType,
            region: institutionRegion.trim() || 'Islamabad',
            accreditation: 'Accredited Higher Education & Vocational Technology Center',
            contactEmail: email.trim().toLowerCase(),
            targetFocusAreas: ['Full-Stack Cloud Engineering', 'Applied Machine Learning', 'Cybersecurity Systems'],
          };
        } else {
          payload.avatar = `https://ui-avatars.com/api/?name=${encodeURIComponent(companyName.trim() || name.trim())}&background=0ea5e9&color=ffffff&bold=true`;
          payload.recruiterProfile = {
            companyName: companyName.trim(),
            companyLogo: '',
            industry: industry.trim(),
            companySize: '1-10 employees',
            location: '',
            website: '',
            description: '',
            atsMinMatchThreshold: 80,
            autoResponseTemplates: {
              interview: 'Congratulations! Based on your qualifications, we would like to schedule an interview with you.',
              rejection: 'Thank you for your interest and application. We have decided to pursue candidates with closer skill alignment for this role.',
              shortlist: 'Your profile has been shortlisted for team review.',
            },
          };
        }

        const res = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });

        const data = await res.json();
        if (!res.ok || !data.success) {
          setError(data.error || 'Registration failed.');
          return;
        }

        onLogin(data.user, selectedRole);
      } catch (err: any) {
        setError('Network error saving account to MongoDB Atlas.');
      } finally {
        setIsLoading(false);
      }
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col text-slate-800">
      {/* Full-Page Top Navigation Bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200 px-4 sm:px-6 lg:px-8 py-3.5">
        <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-3">
          {onClose ? (
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold flex items-center gap-2 transition whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Homepage</span>
            </button>
          ) : (
            <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
              <Sparkles className="w-4 h-4 text-indigo-600" />
              <span>AuraATS Enterprise</span>
            </div>
          )}

          <div className="text-xs text-slate-500 font-medium flex items-center gap-2">
            <span>AuraATS Enterprise</span>
            <span className="text-slate-300">/</span>
            <span className="font-semibold text-slate-900">
              {activeTab === 'signin' ? 'Portal Sign In' : 'Create Portal Account'}
            </span>
          </div>
        </div>
      </header>

      <div className="flex-1 flex flex-col justify-center py-8 px-4 sm:px-6 lg:px-8">
        {/* Brand Header */}
        <div className="sm:mx-auto sm:w-full sm:max-w-md text-center space-y-2.5">
          <div className="inline-flex items-center justify-center w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-gradient-to-tr from-indigo-600 to-blue-600 p-1 shadow-lg shadow-indigo-500/20">
            <div className="w-full h-full bg-white rounded-xl flex items-center justify-center">
              <Sparkles className="w-6 h-6 sm:w-7 sm:h-7 text-indigo-600" />
            </div>
          </div>

          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight font-sans">
              Aura<span className="text-indigo-600">ATS</span> Enterprise
            </h1>
            <p className="text-xs text-slate-500 mt-0.5 font-medium">
              Role-Based Portal Access Control System
            </p>
          </div>

        <div className="flex flex-col items-center gap-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-indigo-50 border border-indigo-200 rounded-full text-indigo-700 text-xs font-bold">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Strict RBAC Security Enforced</span>
          </div>
        </div>
      </div>

      {/* Main Auth Card Container */}
      <div className="mt-6 sm:mx-auto sm:w-full sm:max-w-xl">
        <div className="bg-white py-6 px-4 sm:py-8 sm:px-10 shadow-xl border border-slate-200 rounded-3xl space-y-5">
          
          {/* Step 1: Select Role Portal */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2 text-center">
              1. Choose Portal Access Role
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <button
                type="button"
                id="auth-role-student-btn"
                onClick={() => {
                  setSelectedRole('student');
                  setError(null);
                }}
                className={`p-3 rounded-2xl border text-left transition-all flex items-center space-x-2.5 ${
                  selectedRole === 'student'
                    ? 'bg-indigo-50 border-indigo-600 ring-2 ring-indigo-500/20 text-indigo-950 font-bold shadow-sm'
                    : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100 font-medium'
                }`}
              >
                <div
                  className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                    selectedRole === 'student' ? 'bg-indigo-600 text-white' : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  <GraduationCap className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-bold">Candidate</div>
                  <div className="text-[10px] text-slate-500 font-normal">Student / Seeker</div>
                </div>
              </button>

              <button
                type="button"
                id="auth-role-recruiter-btn"
                onClick={() => {
                  setSelectedRole('recruiter');
                  setError(null);
                }}
                className={`p-3 rounded-2xl border text-left transition-all flex items-center space-x-2.5 ${
                  selectedRole === 'recruiter'
                    ? 'bg-blue-50 border-blue-600 ring-2 ring-blue-500/20 text-blue-950 font-bold shadow-sm'
                    : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100 font-medium'
                }`}
              >
                <div
                  className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                    selectedRole === 'recruiter' ? 'bg-blue-600 text-white' : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  <Briefcase className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-bold">Recruiter</div>
                  <div className="text-[10px] text-slate-500 font-normal">HR / Talent Acq</div>
                </div>
              </button>

              <button
                type="button"
                id="auth-role-institution-btn"
                onClick={() => {
                  setSelectedRole('institution');
                  setError(null);
                }}
                className={`p-3 rounded-2xl border text-left transition-all flex items-center space-x-2.5 ${
                  selectedRole === 'institution'
                    ? 'bg-emerald-50 border-emerald-600 ring-2 ring-emerald-500/20 text-emerald-950 font-bold shadow-sm'
                    : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100 font-medium'
                }`}
              >
                <div
                  className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                    selectedRole === 'institution' ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  <Building2 className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-bold">Institution</div>
                  <div className="text-[10px] text-slate-500 font-normal">Dean / EdTech</div>
                </div>
              </button>
            </div>
          </div>

          {/* Step 2: Sign In vs Sign Up Tabs */}
          <div className="border-b border-slate-200 pb-1 flex justify-center space-x-6">
            <button
              type="button"
              id="auth-tab-signin"
              onClick={() => {
                setActiveTab('signin');
                setError(null);
              }}
              className={`pb-2 text-xs font-bold border-b-2 transition ${
                activeTab === 'signin'
                  ? 'border-indigo-600 text-indigo-600'
                  : 'border-transparent text-slate-400 hover:text-slate-700'
              }`}
            >
              Sign In (Existing User)
            </button>
            <button
              type="button"
              id="auth-tab-signup"
              onClick={() => {
                setActiveTab('signup');
                setError(null);
              }}
              className={`pb-2 text-xs font-bold border-b-2 transition ${
                activeTab === 'signup'
                  ? 'border-indigo-600 text-indigo-600'
                  : 'border-transparent text-slate-400 hover:text-slate-700'
              }`}
            >
              Sign Up (Register New Account)
            </button>
          </div>

          {/* Error Banner */}
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-xl flex items-center gap-2 font-medium">
              <Lock className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Authentication Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            
            {/* If Sign Up: Full Name */}
            {activeTab === 'signup' && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {selectedRole === 'institution' ? 'Institution / Campus Name *' : 'Full Name *'}
                </label>
                <div className="relative">
                  <UserIcon className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="text"
                    required
                    placeholder={
                      selectedRole === 'student'
                        ? 'Alex Rivera'
                        : selectedRole === 'institution'
                        ? 'Abasyn University Islamabad Campus'
                        : 'Sarah Jenkins'
                    }
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2.5 text-xs text-slate-800 font-medium focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>
            )}

            {/* Email Address */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Email Address *
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="email"
                  required
                  placeholder={
                    selectedRole === 'student'
                      ? 'alex.rivera@university.edu'
                      : selectedRole === 'institution'
                      ? 'admission@abasynisb.edu.pk'
                      : 'sarah.jenkins@techcorp.com'
                  }
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2.5 text-xs text-slate-800 font-medium focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Password *
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  placeholder="••••••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-10 py-2.5 text-xs text-slate-800 font-medium focus:outline-none focus:border-indigo-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-3 text-slate-400 hover:text-slate-600"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Additional Sign Up Fields */}
            {activeTab === 'signup' && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Confirm Password *
                  </label>
                  <input
                    type="password"
                    required
                    placeholder="••••••••••••"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs text-slate-800 font-medium focus:outline-none focus:border-indigo-500"
                  />
                </div>

                {selectedRole === 'student' ? (
                  <div className="space-y-3 pt-2 border-t border-slate-100">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Headline / Desired Role
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Senior Full Stack Engineer"
                        value={headline}
                        onChange={(e) => setHeadline(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs text-slate-800 font-medium focus:outline-none focus:border-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Key Skills (Comma-Separated)
                      </label>
                      <input
                        type="text"
                        placeholder="React, TypeScript, Python, Node.js"
                        value={skillsInput}
                        onChange={(e) => setSkillsInput(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs text-slate-800 font-medium focus:outline-none focus:border-indigo-500"
                      />
                    </div>
                  </div>
                ) : selectedRole === 'institution' ? (
                  <div className="space-y-3 pt-2 border-t border-slate-100">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        University / Organization Name
                      </label>
                      <div className="relative">
                        <Building2 className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                        <input
                          type="text"
                          placeholder="Abasyn University Islamabad Campus"
                          value={organizationName}
                          onChange={(e) => setOrganizationName(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2.5 text-xs text-slate-800 font-medium focus:outline-none focus:border-emerald-500"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Institution Type
                        </label>
                        <select
                          value={organizationType}
                          onChange={(e) => setOrganizationType(e.target.value as any)}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs text-slate-800 font-medium focus:outline-none focus:border-emerald-500"
                        >
                          <option value="University">University</option>
                          <option value="Bootcamp">Bootcamp</option>
                          <option value="Training Academy">Training Academy</option>
                          <option value="Vocational Institute">Vocational Institute</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Campus / Region
                        </label>
                        <input
                          type="text"
                          placeholder="Islamabad"
                          value={institutionRegion}
                          onChange={(e) => setInstitutionRegion(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs text-slate-800 font-medium focus:outline-none focus:border-emerald-500"
                        />
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3 pt-2 border-t border-slate-100">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Company Name
                      </label>
                      <div className="relative">
                        <Building className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                        <input
                          type="text"
                          placeholder="Acme Corporation"
                          value={companyName}
                          onChange={(e) => setCompanyName(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2.5 text-xs text-slate-800 font-medium focus:outline-none focus:border-indigo-500"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Industry
                      </label>
                      <input
                        type="text"
                        placeholder="Software & Cloud Services"
                        value={industry}
                        onChange={(e) => setIndustry(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs text-slate-800 font-medium focus:outline-none focus:border-indigo-500"
                      />
                    </div>
                  </div>
                )}
              </>
            )}

            {/* Sign In Options */}
            {activeTab === 'signin' && (
              <div className="flex items-center justify-between text-xs pt-1">
                <label className="flex items-center text-slate-600 font-medium">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="rounded text-indigo-600 focus:ring-indigo-500 mr-2"
                  />
                  Remember me
                </label>
                <a href="#forgot" onClick={(e) => e.preventDefault()} className="text-indigo-600 font-semibold hover:underline">
                  Forgot password?
                </a>
              </div>
            )}

            {/* Submit Button */}
            <button
              id="auth-submit-btn"
              type="submit"
              className={`w-full py-3 px-4 rounded-xl text-xs font-bold text-white shadow-md transition flex items-center justify-center gap-2 ${
                selectedRole === 'student'
                  ? 'bg-indigo-600 hover:bg-indigo-700'
                  : selectedRole === 'institution'
                  ? 'bg-emerald-600 hover:bg-emerald-700'
                  : 'bg-blue-600 hover:bg-blue-700'
              }`}
            >
              <span>
                {activeTab === 'signin'
                  ? `Sign In to ${selectedRole === 'student' ? 'Candidate' : selectedRole === 'institution' ? 'Institution' : 'Recruiter'} Portal`
                  : `Create ${selectedRole === 'student' ? 'Candidate' : selectedRole === 'institution' ? 'Institution' : 'Recruiter'} Account`}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* Quick Demo Instant Access Section */}
          <div className="border-t border-slate-100 pt-5 space-y-3">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 text-center flex items-center justify-center gap-1.5">
              <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
              <span>Or One-Click Demo Portal Launch</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <button
                type="button"
                id="demo-student-login-btn"
                onClick={() => handleDemoLogin('student')}
                className="p-3 bg-slate-50 hover:bg-indigo-50/70 border border-slate-200 hover:border-indigo-300 rounded-xl text-left transition space-y-1"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-900 flex items-center gap-1">
                    <GraduationCap className="w-3.5 h-3.5 text-indigo-600" />
                    Candidate
                  </span>
                  <span className="text-[9px] px-1.5 py-0.5 bg-indigo-100 text-indigo-800 font-bold rounded-full">
                    Demo
                  </span>
                </div>
                <p className="text-[10px] text-slate-500 truncate">Alex Morgan</p>
              </button>

              <button
                type="button"
                id="demo-recruiter-login-btn"
                onClick={() => handleDemoLogin('recruiter')}
                className="p-3 bg-slate-50 hover:bg-blue-50/70 border border-slate-200 hover:border-blue-300 rounded-xl text-left transition space-y-1"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-900 flex items-center gap-1">
                    <Briefcase className="w-3.5 h-3.5 text-blue-600" />
                    Recruiter
                  </span>
                  <span className="text-[9px] px-1.5 py-0.5 bg-blue-100 text-blue-800 font-bold rounded-full">
                    Demo
                  </span>
                </div>
                <p className="text-[10px] text-slate-500 truncate">Sarah Jenkins</p>
              </button>

              <button
                type="button"
                id="demo-institution-login-btn"
                onClick={() => handleDemoLogin('institution')}
                title="Abasyn University Islamabad Campus"
                className="p-3 bg-slate-50 hover:bg-emerald-50/70 border border-slate-200 hover:border-emerald-300 rounded-xl text-left transition space-y-1"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-900 flex items-center gap-1">
                    <Building2 className="w-3.5 h-3.5 text-emerald-600" />
                    Institution
                  </span>
                  <span className="text-[9px] px-1.5 py-0.5 bg-emerald-100 text-emerald-800 font-bold rounded-full">
                    Demo
                  </span>
                </div>
                <p className="text-[10px] text-slate-500 truncate">Abasyn University</p>
              </button>

              <button
                type="button"
                id="demo-admin-login-btn"
                onClick={onOpenAdminLogin}
                className="p-3 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-xl text-left transition space-y-1 text-white"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-emerald-400 flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                    SaaS Admin
                  </span>
                  <span className="text-[9px] px-1.5 py-0.5 bg-emerald-500/20 text-emerald-300 font-bold rounded-full border border-emerald-500/30">
                    Control
                  </span>
                </div>
                <p className="text-[10px] text-slate-400 truncate">Sanaullah</p>
              </button>
            </div>
          </div>

          {/* Security & Feature Bullet Notes */}
          <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80 text-[11px] text-slate-600 space-y-1.5">
            <div className="font-bold text-slate-800 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>Strict Role-Based Access Isolation:</span>
            </div>
            <ul className="list-disc list-inside space-y-0.5 pl-1 text-slate-500">
              <li>Candidates access My Resume, ATS keyword scoring, & 80% Skill Gap Analyzer.</li>
              <li>Recruiters manage Text JDs, review 90%+ Candidate Shortlists, & candidate status.</li>
              <li>Institutions monitor curriculum skill demand, curate Talent Books, & track campus readiness.</li>
            </ul>
          </div>

        </div>
      </div>
      </div>
    </div>
  );
};
