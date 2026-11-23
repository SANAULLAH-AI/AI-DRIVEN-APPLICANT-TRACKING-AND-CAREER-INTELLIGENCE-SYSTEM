import React, { useState, useRef } from 'react';
import { UserRole, User } from '../types';
import {
  Layers,
  UserCheck,
  Briefcase,
  GraduationCap,
  RefreshCw,
  ShieldCheck,
  LogOut,
  Lock,
  Camera,
  Upload,
  Bell,
  Mail,
  Home,
  Building2,
  Menu,
  X,
  ChevronRight,
  Sparkles
} from 'lucide-react';

interface NavbarProps {
  currentRole: UserRole;
  onRoleChange: (role: UserRole) => void;
  currentUser: User;
  hasApi: boolean;
  onQuickReset?: () => void;
  onSignOut: () => void;
  onGoToHome?: () => void;
  onOpenAdminLogin?: () => void;
  onUploadAvatar?: (url: string) => void;
  unreadCount?: number;
  onOpenNotifications?: () => void;
  onOpenPortalSwitch?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentRole,
  onRoleChange,
  currentUser,
  hasApi,
  onQuickReset,
  onSignOut,
  onGoToHome,
  onOpenAdminLogin,
  onUploadAvatar,
  unreadCount = 0,
  onOpenNotifications,
  onOpenPortalSwitch,
}) => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const mobileFileInputRef = useRef<HTMLInputElement>(null);

  const handleRoleSwitch = (newRole: UserRole) => {
    onRoleChange(newRole);
    setIsMobileMenuOpen(false);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && onUploadAvatar) {
      if (!file.type.startsWith('image/')) {
        return;
      }
      const reader = new FileReader();
      reader.onload = (event) => {
        const result = event.target?.result as string;
        if (result) {
          onUploadAvatar(result);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const roleLabelMap: Record<UserRole, { title: string; portalName: string; color: string; icon: any }> = {
    student: {
      title: 'Candidate',
      portalName: 'Candidate Portal',
      color: 'bg-slate-900 text-white',
      icon: GraduationCap,
    },
    recruiter: {
      title: 'Recruiter',
      portalName: 'Recruiter Workspace',
      color: 'bg-blue-700 text-white',
      icon: Briefcase,
    },
    institution: {
      title: 'Institution',
      portalName: 'Institutional EdTech Hub',
      color: 'bg-emerald-800 text-white',
      icon: Building2,
    },
    admin: {
      title: 'SaaS Admin',
      portalName: 'SaaS Admin Center',
      color: 'bg-slate-950 text-emerald-400 border border-emerald-500/30',
      icon: ShieldCheck,
    },
  };

  const currentRoleConfig = roleLabelMap[currentRole] || roleLabelMap.student;
  const RoleIcon = currentRoleConfig.icon;

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200 text-slate-800 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          
          {/* Brand & Badge */}
          <div
            onClick={() => {
              if (onGoToHome) onGoToHome();
              setIsMobileMenuOpen(false);
            }}
            className="flex items-center space-x-2.5 cursor-pointer group shrink-0"
            title="Return to AuraATS Homepage"
          >
            <div className="w-9 h-9 rounded-xl bg-slate-900 text-white flex items-center justify-center shadow-xs group-hover:bg-blue-700 transition">
              <Layers className="w-4 h-4 text-blue-400" />
            </div>
            <div>
              <div className="flex items-center space-x-1.5">
                <span className="font-bold text-base sm:text-lg tracking-tight text-slate-900 font-sans group-hover:text-blue-700 transition">
                  Aura<span className="text-blue-600">ATS</span>
                </span>
                <span className="hidden sm:inline-flex px-2 py-0.5 text-[10px] font-semibold bg-slate-100 text-slate-700 border border-slate-200 rounded-full items-center gap-1">
                  <ShieldCheck className="w-3 h-3 text-slate-500" />
                  Enterprise SaaS
                </span>
              </div>
              <p className="text-[11px] text-slate-500 hidden md:block">
                Precision ATS Resume Parsing & Skill Alignment
              </p>
            </div>
          </div>

          {/* Desktop Navigation & Actions */}
          <div className="hidden md:flex items-center space-x-3">
            {/* SaaS Admin Quick Access Button */}
            {onOpenAdminLogin && currentRole === 'admin' && (
              <button
                id="homepage-admin-access-btn"
                type="button"
                onClick={onOpenAdminLogin}
                className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-emerald-400 border border-slate-700 rounded-xl font-bold text-xs flex items-center gap-1.5 shadow-xs transition"
                title="Access SaaS Systems Admin Portal"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span>Admin Console</span>
              </button>
            )}

            {/* Strict RBAC Active Workspace Pill with Switcher */}
            <div className="flex items-center space-x-2 bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs font-semibold">
              <div className={`flex items-center space-x-1.5 px-3 py-1 rounded-lg ${currentRoleConfig.color}`}>
                <RoleIcon className="w-3.5 h-3.5" />
                <span>{currentRoleConfig.portalName}</span>
              </div>

              <button
                id="switch-rbac-role-btn"
                onClick={() => (onOpenPortalSwitch ? onOpenPortalSwitch() : setIsMobileMenuOpen(true))}
                className="px-2.5 py-1 text-slate-600 hover:text-slate-900 hover:bg-slate-200/70 rounded-lg text-xs font-medium flex items-center gap-1 transition"
                title="Switch Role-Based Access Control Session"
              >
                <Lock className="w-3 h-3 text-slate-500" />
                <span>Switch Portal</span>
              </button>
            </div>

            {/* Notification Center Icon (Student & Recruiter portals only) */}
            {onOpenNotifications && (currentRole === 'student' || currentRole === 'recruiter') && (
              <button
                type="button"
                onClick={onOpenNotifications}
                className="relative p-2 text-slate-600 hover:text-blue-600 hover:bg-slate-100 rounded-xl transition"
                title="View Inbox & Inquiries"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 px-1.5 py-0.2 bg-rose-600 text-white font-extrabold text-[9px] rounded-full">
                    {unreadCount}
                  </span>
                )}
              </button>
            )}

            {/* Active User Avatar & Info */}
            <div className="flex items-center space-x-2 pl-2 border-l border-slate-200">
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                accept="image/*"
                className="hidden"
              />
              <div
                onClick={() => fileInputRef.current?.click()}
                className="relative cursor-pointer group shrink-0"
                title="Click to upload profile photo from device"
              >
                <img
                  src={currentUser.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(currentUser.name || 'User')}&background=4f46e5&color=ffffff&bold=true`}
                  alt={currentUser.name}
                  className="w-9 h-9 rounded-full ring-2 ring-slate-200 object-cover transition group-hover:opacity-80"
                />
                <div className="absolute inset-0 bg-slate-900/50 rounded-full opacity-0 group-hover:opacity-100 flex items-center justify-center transition">
                  <Camera className="w-3.5 h-3.5 text-white" />
                </div>
              </div>

              <div className="text-left text-xs">
                <div className="font-bold text-slate-900 flex items-center space-x-1">
                  <span className="max-w-[130px] truncate">{currentUser.name}</span>
                  <UserCheck className="w-3 h-3 text-blue-600 inline shrink-0" />
                </div>
                <div className="text-[10px] text-slate-500 font-medium">
                  {currentRoleConfig.title}
                </div>
              </div>

              {/* Home & Sign Out Buttons */}
              {onGoToHome && (
                <button
                  id="navbar-home-btn"
                  onClick={onGoToHome}
                  className="px-2.5 py-1.5 bg-slate-100 hover:bg-blue-50 hover:text-blue-700 text-slate-700 border border-slate-200 rounded-xl text-xs font-semibold flex items-center gap-1 transition"
                  title="Return to AuraATS Homepage"
                >
                  <Home className="w-3.5 h-3.5" />
                  <span>Home</span>
                </button>
              )}

              {onQuickReset && (
                <button
                  id="navbar-reset-btn"
                  onClick={onQuickReset}
                  title="Reset Demo Data"
                  className="p-2 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition border border-slate-200"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                </button>
              )}

              <button
                id="navbar-signout-btn"
                onClick={onSignOut}
                className="px-2.5 py-1.5 bg-slate-100 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 text-slate-700 border border-slate-200 rounded-xl text-xs font-semibold flex items-center gap-1 transition"
                title="Sign Out of Portal"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>

          {/* Mobile Right Controls: Notification Icon + Compact Badge + Hamburger Toggle */}
          <div className="flex md:hidden items-center space-x-2">
            {/* Quick Portal Switch Button for Mobile */}
            <button
              onClick={() => (onOpenPortalSwitch ? onOpenPortalSwitch() : setIsMobileMenuOpen(true))}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1 shadow-xs ${currentRoleConfig.color}`}
              title="Switch Workspace"
            >
              <RoleIcon className="w-3.5 h-3.5" />
              <span className="max-w-[85px] truncate">{currentRoleConfig.title}</span>
            </button>

            {/* Mobile Notification Bell (Student & Recruiter portals only) */}
            {onOpenNotifications && (currentRole === 'student' || currentRole === 'recruiter') && (
              <button
                type="button"
                onClick={onOpenNotifications}
                className="relative p-2 text-slate-700 hover:bg-slate-100 rounded-xl transition"
                title="Notifications"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 px-1.5 py-0.2 bg-rose-600 text-white font-extrabold text-[9px] rounded-full">
                    {unreadCount}
                  </span>
                )}
              </button>
            )}

            {/* Mobile Menu Hamburger Toggle */}
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="p-2 text-slate-700 hover:text-slate-900 hover:bg-slate-100 rounded-xl border border-slate-200 transition"
              aria-label={isMobileMenuOpen ? 'Close Menu' : 'Open Navigation Menu'}
            >
              {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>

        </div>
      </div>

      {/* MOBILE RESPONSIVE NAVIGATION DRAWER */}
      {isMobileMenuOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white shadow-lg animate-fade-in">
          <div className="px-4 py-4 space-y-4">
            
            {/* User Profile Card on Mobile */}
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <input
                  type="file"
                  ref={mobileFileInputRef}
                  onChange={handleFileChange}
                  accept="image/*"
                  className="hidden"
                />
                <div
                  onClick={() => mobileFileInputRef.current?.click()}
                  className="relative cursor-pointer shrink-0"
                  title="Upload profile photo"
                >
                  <img
                    src={currentUser.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(currentUser.name || 'User')}&background=4f46e5&color=ffffff&bold=true`}
                    alt={currentUser.name}
                    className="w-11 h-11 rounded-full ring-2 ring-slate-200 object-cover"
                  />
                  <div className="absolute bottom-0 right-0 p-0.5 bg-slate-900 text-white rounded-full">
                    <Camera className="w-2.5 h-2.5" />
                  </div>
                </div>
                <div>
                  <div className="font-bold text-slate-900 text-sm flex items-center gap-1">
                    <span>{currentUser.name}</span>
                    <UserCheck className="w-3.5 h-3.5 text-blue-600" />
                  </div>
                  <div className="text-xs text-slate-500 font-medium">
                    {currentUser.email || 'Active User Session'}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => mobileFileInputRef.current?.click()}
                className="px-2.5 py-1 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg border border-blue-200"
              >
                Change Photo
              </button>
            </div>

            {/* Quick Workspace Switcher for Mobile */}
            <div className="space-y-2">
              <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider px-1">
                Select Active Workspace
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleRoleSwitch('student')}
                  className={`p-3 rounded-xl text-xs font-bold border transition flex items-center gap-2.5 ${
                    currentRole === 'student'
                      ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                      : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200'
                  }`}
                >
                  <GraduationCap className="w-4 h-4 text-blue-400" />
                  <div className="text-left">
                    <div>Candidate</div>
                    <div className="text-[10px] font-normal opacity-80">Jobs & Resume Audit</div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => handleRoleSwitch('recruiter')}
                  className={`p-3 rounded-xl text-xs font-bold border transition flex items-center gap-2.5 ${
                    currentRole === 'recruiter'
                      ? 'bg-blue-700 text-white border-blue-700 shadow-xs'
                      : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200'
                  }`}
                >
                  <Briefcase className="w-4 h-4 text-blue-300" />
                  <div className="text-left">
                    <div>Recruiter</div>
                    <div className="text-[10px] font-normal opacity-80">ATS Candidate Pool</div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => handleRoleSwitch('institution')}
                  className={`p-3 rounded-xl text-xs font-bold border transition flex items-center gap-2.5 ${
                    currentRole === 'institution'
                      ? 'bg-emerald-800 text-white border-emerald-800 shadow-xs'
                      : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200'
                  }`}
                >
                  <Building2 className="w-4 h-4 text-emerald-300" />
                  <div className="text-left">
                    <div>Institution</div>
                    <div className="text-[10px] font-normal opacity-80">University EdTech Hub</div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setIsMobileMenuOpen(false);
                    if (onOpenAdminLogin) onOpenAdminLogin();
                    else handleRoleSwitch('admin');
                  }}
                  className={`p-3 rounded-xl text-xs font-bold border transition flex items-center gap-2.5 ${
                    currentRole === 'admin'
                      ? 'bg-slate-950 text-emerald-400 border-slate-950 shadow-xs'
                      : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200'
                  }`}
                >
                  <ShieldCheck className="w-4 h-4 text-emerald-500" />
                  <div className="text-left">
                    <div>SaaS Admin</div>
                    <div className="text-[10px] font-normal opacity-80">Control & ML Lab</div>
                  </div>
                </button>
              </div>
            </div>

            {/* Quick Actions List on Mobile */}
            <div className="pt-2 border-t border-slate-200 space-y-1.5">
              {onGoToHome && (
                <button
                  type="button"
                  onClick={() => {
                    onGoToHome();
                    setIsMobileMenuOpen(false);
                  }}
                  className="w-full py-2.5 px-3 bg-white hover:bg-slate-100 text-slate-700 font-semibold rounded-xl text-xs flex items-center justify-between border border-slate-200 transition"
                >
                  <div className="flex items-center gap-2">
                    <Home className="w-4 h-4 text-slate-500" />
                    <span>Public Homepage & Showcase</span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400" />
                </button>
              )}

              {onOpenNotifications && (currentRole === 'student' || currentRole === 'recruiter') && (
                <button
                  type="button"
                  onClick={() => {
                    onOpenNotifications();
                    setIsMobileMenuOpen(false);
                  }}
                  className="w-full py-2.5 px-3 bg-white hover:bg-slate-100 text-slate-700 font-semibold rounded-xl text-xs flex items-center justify-between border border-slate-200 transition"
                >
                  <div className="flex items-center gap-2">
                    <Bell className="w-4 h-4 text-slate-500" />
                    <span>Inbox & Invitations</span>
                  </div>
                  {unreadCount > 0 && (
                    <span className="px-2 py-0.5 bg-rose-600 text-white font-bold text-[10px] rounded-full">
                      {unreadCount} new
                    </span>
                  )}
                </button>
              )}

              {onQuickReset && (
                <button
                  type="button"
                  onClick={() => {
                    onQuickReset();
                    setIsMobileMenuOpen(false);
                  }}
                  className="w-full py-2.5 px-3 bg-white hover:bg-slate-100 text-slate-700 font-semibold rounded-xl text-xs flex items-center justify-between border border-slate-200 transition"
                >
                  <div className="flex items-center gap-2">
                    <RefreshCw className="w-4 h-4 text-slate-500" />
                    <span>Reset Demo Dataset</span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400" />
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  onSignOut();
                }}
                className="w-full py-2.5 px-3 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold rounded-xl text-xs flex items-center justify-center gap-2 border border-rose-200 transition mt-2"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out Account</span>
              </button>
            </div>

          </div>
        </div>
      )}

    </header>
  );
};
