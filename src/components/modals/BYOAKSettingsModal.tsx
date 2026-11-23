import React, { useState, useEffect } from 'react';
import { BYOAKConfig, LLMProviderId } from '../../types';
import { getBYOAKConfig, saveBYOAKConfig, clearBYOAKConfig, testBYOAKConnection } from '../../utils/byoakClient';
import {
  Key,
  ShieldCheck,
  Check,
  ExternalLink,
  Lock,
  ArrowLeft,
  Eye,
  EyeOff,
  Trash2,
  RefreshCw,
  AlertCircle
} from 'lucide-react';

interface BYOAKSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaved?: () => void;
}

export const BYOAKSettingsModal: React.FC<BYOAKSettingsModalProps> = ({
  isOpen,
  onClose,
  onSaved,
}) => {
  const [config, setConfig] = useState<BYOAKConfig>({
    activeProvider: 'gemini',
    geminiApiKey: '',
    groqApiKey: '',
    grokApiKey: '',
    claudeApiKey: '',
    openaiApiKey: '',
    openRouterApiKey: '',
  });
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [showKey, setShowKey] = useState(false);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [testingKey, setTestingKey] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null);

  useEffect(() => {
    if (isOpen) {
      const current = getBYOAKConfig();
      setConfig(current);
      setSavedSuccess(false);
      setConfirmClearOpen(false);
      setTestResult(null);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSave = () => {
    saveBYOAKConfig(config);
    setSavedSuccess(true);
    if (onSaved) onSaved();
    setTimeout(() => {
      setSavedSuccess(false);
      onClose();
    }, 800);
  };

  const handleConfirmClear = () => {
    clearBYOAKConfig();
    setConfig({
      activeProvider: 'gemini',
      geminiApiKey: '',
      groqApiKey: '',
      grokApiKey: '',
      claudeApiKey: '',
      openaiApiKey: '',
      openRouterApiKey: '',
    });
    setConfirmClearOpen(false);
    if (onSaved) onSaved();
  };

  const providers: { id: LLMProviderId; name: string; model: string; keyUrl: string; placeholder: string; label: string }[] = [
    {
      id: 'gemini',
      name: 'Google Gemini',
      model: 'gemini-4-hydrogen / 3.1-flash-lite',
      keyUrl: 'https://aistudio.google.com/app/apikey',
      placeholder: 'AIzaSy...',
      label: 'Google Gemini API Key',
    },
    {
      id: 'grok',
      name: 'xAI Grok',
      model: 'Grok API',
      keyUrl: 'https://console.x.ai/',
      placeholder: 'xai-...',
      label: 'xAI Grok API Key',
    },
    {
      id: 'claude',
      name: 'Anthropic Claude',
      model: 'Claude API',
      keyUrl: 'https://console.anthropic.com/settings/keys',
      placeholder: 'sk-ant-...',
      label: 'Anthropic Claude API Key',
    },
    {
      id: 'openai',
      name: 'OpenAI',
      model: 'GPT / OpenAI API',
      keyUrl: 'https://platform.openai.com/api-keys',
      placeholder: 'sk-proj-...',
      label: 'OpenAI API Key',
    },
    {
      id: 'groq',
      name: 'Groq',
      model: 'Groq Cloud API',
      keyUrl: 'https://console.groq.com/keys',
      placeholder: 'gsk_...',
      label: 'Groq API Key',
    },
    {
      id: 'openrouter',
      name: 'OpenRouter',
      model: 'OpenRouter Gateway',
      keyUrl: 'https://openrouter.ai/keys',
      placeholder: 'sk-or-...',
      label: 'OpenRouter API Key',
    },
  ];

  const activeProviderMeta = providers.find((p) => p.id === config.activeProvider) || providers[0];

  const getActiveKeyValue = () => {
    switch (config.activeProvider) {
      case 'gemini': return config.geminiApiKey || '';
      case 'grok': return config.grokApiKey || '';
      case 'claude': return config.claudeApiKey || '';
      case 'openai': return config.openaiApiKey || '';
      case 'groq': return config.groqApiKey || '';
      case 'openrouter': return config.openRouterApiKey || '';
      default: return '';
    }
  };

  const setActiveKeyValue = (val: string) => {
    setTestResult(null);
    switch (config.activeProvider) {
      case 'gemini': setConfig({ ...config, geminiApiKey: val }); break;
      case 'grok': setConfig({ ...config, grokApiKey: val }); break;
      case 'claude': setConfig({ ...config, claudeApiKey: val }); break;
      case 'openai': setConfig({ ...config, openaiApiKey: val }); break;
      case 'groq': setConfig({ ...config, groqApiKey: val }); break;
      case 'openrouter': setConfig({ ...config, openRouterApiKey: val }); break;
    }
  };

  const handleTestKey = async () => {
    setTestingKey(true);
    setTestResult(null);
    const res = await testBYOAKConnection(config.activeProvider, getActiveKeyValue());
    setTestResult({ ok: res.ok, message: res.message });
    setTestingKey(false);
  };

  const currentKeySet = Boolean(getActiveKeyValue().trim());

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-8 text-slate-800">
      {/* Full-Page Top Navigation Bar */}
      <div className="bg-white rounded-2xl px-4 sm:px-6 py-3.5 border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onClose}
          className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold flex items-center gap-2 transition whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </button>

        <div className="text-xs text-slate-500 font-medium flex items-center gap-2">
          <span>Student Portal</span>
          <span className="text-slate-300">/</span>
          <span className="font-semibold text-slate-900">BYOAK Personal API Key Vault</span>
        </div>
      </div>

      {/* Main Content Card */}
      <div className="bg-white rounded-2xl p-6 sm:p-8 shadow-xs border border-slate-200 space-y-6">
        <div className="flex items-start gap-3.5 border-b border-slate-100 pb-5">
          <div className="w-11 h-11 rounded-2xl bg-indigo-50 border border-indigo-200 flex items-center justify-center text-indigo-600 shrink-0">
            <Key className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">
              Bring-Your-Own-API-Key (BYOAK) Configuration
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Stored strictly in your browser&apos;s <code className="font-mono text-indigo-600">LocalStorage</code> for client-side career roadmap generation.
            </p>
          </div>
        </div>

        {/* Security Banner */}
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-start gap-3 text-xs text-emerald-950">
          <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <div className="font-bold flex flex-wrap items-center gap-2">
              <span>Zero-Server Leakage Guarantee</span>
              <span className="text-[11px] font-mono text-emerald-800">· $0 Platform Fee</span>
            </div>
            <p className="text-emerald-800 leading-relaxed">
              Your API keys are <strong>never sent to platform backend servers or written to MongoDB</strong>. All AI career roadmap and mindmap calls execute directly from your browser.
            </p>
          </div>
        </div>

        {/* Provider Selection */}
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs font-bold text-slate-700">
            <span>Select AI Provider</span>
            <span className="text-slate-500 font-normal">Gemini, Grok, Claude, OpenAI, Groq, OpenRouter</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {providers.map((prov) => {
              const isSelected = config.activeProvider === prov.id;
              let hasKey = false;
              if (prov.id === 'gemini') hasKey = Boolean(config.geminiApiKey?.trim());
              else if (prov.id === 'grok') hasKey = Boolean(config.grokApiKey?.trim());
              else if (prov.id === 'claude') hasKey = Boolean(config.claudeApiKey?.trim());
              else if (prov.id === 'openai') hasKey = Boolean(config.openaiApiKey?.trim());
              else if (prov.id === 'groq') hasKey = Boolean(config.groqApiKey?.trim());
              else if (prov.id === 'openrouter') hasKey = Boolean(config.openRouterApiKey?.trim());

              return (
                <button
                  key={prov.id}
                  type="button"
                  onClick={() => {
                    setTestResult(null);
                    setConfig({ ...config, activeProvider: prov.id });
                  }}
                  className={`p-3.5 rounded-xl border text-left transition ${
                    isSelected
                      ? 'border-indigo-600 bg-indigo-50/60 text-indigo-950 ring-2 ring-indigo-500/20'
                      : 'border-slate-200 hover:border-slate-300 text-slate-700 bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="font-bold text-xs truncate">{prov.name}</div>
                    {hasKey && (
                      <span className="text-[10px] font-mono font-bold text-emerald-700">Set</span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-500 truncate mt-0.5">{prov.model}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Active Provider Input */}
        <div className="space-y-3 bg-slate-50 p-4 sm:p-5 rounded-2xl border border-slate-200">
          <div className="flex items-center justify-between text-xs">
            <label className="font-bold text-slate-800 flex items-center gap-2">
              <span>{activeProviderMeta.label}</span>
              {currentKeySet && (
                <span className="text-[11px] font-bold text-emerald-700 font-mono">Active</span>
              )}
            </label>
            <a
              href={activeProviderMeta.keyUrl}
              target="_blank"
              rel="noreferrer"
              className="text-indigo-600 hover:underline flex items-center gap-1 text-xs font-semibold"
            >
              <span>Get {activeProviderMeta.name} Key</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <input
                type={showKey ? 'text' : 'password'}
                value={getActiveKeyValue()}
                onChange={(e) => setActiveKeyValue(e.target.value)}
                placeholder={activeProviderMeta.placeholder}
                className="w-full bg-white border border-slate-300 rounded-xl pl-3.5 pr-10 py-2.5 text-xs sm:text-sm text-slate-900 font-mono focus:outline-none focus:border-indigo-500"
              />
              <button
                type="button"
                onClick={() => setShowKey(!showKey)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
                title={showKey ? 'Hide key' : 'Show key'}
              >
                {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <button
              type="button"
              onClick={handleTestKey}
              disabled={!currentKeySet || testingKey}
              className="px-4 py-2.5 bg-white hover:bg-indigo-50 disabled:opacity-50 border border-slate-300 text-indigo-700 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition shrink-0"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${testingKey ? 'animate-spin' : ''}`} />
              <span>{testingKey ? 'Testing...' : 'Test Key'}</span>
            </button>
          </div>

          {testResult && (
            <div
              className={`p-3 rounded-xl border text-xs flex items-start gap-2 ${
                testResult.ok
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-rose-50 border-rose-200 text-rose-900'
              }`}
            >
              {testResult.ok ? (
                <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              )}
              <span className="font-medium break-all">{testResult.message}</span>
            </div>
          )}

          <div className="text-xs text-slate-500 flex items-start gap-2 leading-relaxed">
            <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
            <span>
              When saved, Career Roadmaps send your full Student Profile and 5-area Skill Gap Analysis directly to your chosen provider. Without a key, a profile-aware local synthesizer is used.
            </span>
          </div>
        </div>

        {/* Action Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-100">
          {confirmClearOpen ? (
            <div className="flex items-center gap-2 bg-rose-50 border border-rose-200 px-3 py-1.5 rounded-xl text-xs">
              <span className="font-bold text-rose-800">Clear all saved keys?</span>
              <button
                type="button"
                onClick={handleConfirmClear}
                className="px-2.5 py-1 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-lg transition"
              >
                Confirm Clear
              </button>
              <button
                type="button"
                onClick={() => setConfirmClearOpen(false)}
                className="px-2.5 py-1 bg-white text-slate-700 border border-slate-200 font-bold rounded-lg transition"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmClearOpen(true)}
              className="px-3.5 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 rounded-xl transition flex items-center gap-1.5"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear Local Keys</span>
            </button>
          )}

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 rounded-xl transition"
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={handleSave}
              className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl flex items-center gap-2 shadow-xs transition"
            >
              {savedSuccess ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>Saved to LocalStorage</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4" />
                  <span>Save Keys Locally</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
