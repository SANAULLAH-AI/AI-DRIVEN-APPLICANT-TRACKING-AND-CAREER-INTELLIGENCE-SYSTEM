import React, { useState, useEffect } from 'react';
import { ShieldCheck, Lock, UserCheck, Key, AlertCircle, ArrowRight, ArrowLeft } from 'lucide-react';
import { User } from '../../types';

interface AdminLoginModalProps {
  onClose: () => void;
  onAdminLoginSuccess: (adminUser: User) => void;
}

export const AdminLoginModal: React.FC<AdminLoginModalProps> = ({
  onClose,
  onAdminLoginSuccess,
}) => {
  const [username, setUsername] = useState('sanaullah786shah92');
  const [password, setPassword] = useState('sanaullah7964');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [onClose]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (username.trim() === 'sanaullah786shah92' && password.trim() === 'sanaullah7964') {
      const adminUser: User = {
        id: 'usr_admin_01',
        name: 'Sanaullah',
        email: 'sanaullah786shah92@gmail.com',
        role: 'admin',
        avatar: 'https://ui-avatars.com/api/?name=Sanaullah+Admin&background=0f172a&color=34d399&bold=true',
      };
      onAdminLoginSuccess(adminUser);
    } else {
      setErrorMessage('Invalid SaaS Admin credentials. Please check username & password.');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between text-slate-800">
      {/* Top Full-Page Header Bar */}
      <header className="bg-white border-b border-slate-200 px-4 sm:px-8 py-4">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold flex items-center gap-2 transition whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Portal</span>
          </button>

          <div className="text-xs text-slate-500 font-medium">
            AuraATS Enterprise <span className="mx-1.5 text-slate-300">/</span>
            <span className="font-semibold text-slate-900">SaaS Administrator Sign In</span>
          </div>
        </div>
      </header>

      {/* Main Centered Full-Page Sign-In Workspace */}
      <main className="flex-1 flex items-center justify-center px-4 py-10">
        <div className="bg-white border border-slate-200 rounded-2xl max-w-lg w-full p-6 sm:p-10 shadow-xs space-y-6">
          <div className="text-center space-y-2.5">
            <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center mx-auto">
              <ShieldCheck className="w-7 h-7" />
            </div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">SaaS Admin Portal Sign In</h1>
            <p className="text-xs sm:text-sm text-slate-500 max-w-sm mx-auto">
              Access global multi-engine resume parser controls, ATS thresholds, and system benchmarking.
            </p>
          </div>

          {errorMessage && (
            <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl flex items-center space-x-2 text-rose-800 text-xs font-semibold">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 block">SaaS Admin Username / Email</label>
              <div className="relative">
                <UserCheck className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="sanaullah786shah92"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-3.5 py-2.5 text-xs sm:text-sm text-slate-900 font-medium focus:outline-none focus:border-indigo-600"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 block">Admin Access Password</label>
              <div className="relative">
                <Key className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-3.5 py-2.5 text-xs sm:text-sm text-slate-900 font-medium focus:outline-none focus:border-indigo-600"
                />
              </div>
            </div>

            <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 space-y-1">
              <div className="font-bold flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-amber-700" />
                <span>SaaS Credentials Reference</span>
              </div>
              <div>
                Username: <strong className="font-mono">sanaullah786shah92</strong> · Password: <strong className="font-mono">sanaullah7964</strong>
              </div>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-2 transition"
              >
                <span>Authenticate &amp; Launch SaaS Admin Panel</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
};
