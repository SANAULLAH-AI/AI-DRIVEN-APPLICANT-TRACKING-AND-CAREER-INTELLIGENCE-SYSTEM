import React, { useState } from 'react';
import { ParsedResume } from '../../types';
import {
  FileText,
  UploadCloud,
  CheckCircle2,
  Sparkles,
  Wand2,
  ShieldCheck,
  XCircle,
  Loader2,
  Eye,
} from 'lucide-react';
import { extractTextFromPdfClient } from '../../utils/clientPdfExtractor';
import { generateClientEmbedding } from '../../utils/clientEmbedding';
import { parseResumeClient } from '../../utils/clientParser';

interface ResumeUploaderProps {
  currentResume: ParsedResume | null;
  onResumeParsed: (parsed: ParsedResume) => void;
  isParsing: boolean;
  setIsParsing: (loading: boolean) => void;
  userId?: string;
  userEmail?: string;
  userName?: string;
}

const fileToBase64 = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const res = String(reader.result || '');
      const idx = res.indexOf(',');
      resolve(idx >= 0 ? res.slice(idx + 1) : res);
    };
    reader.onerror = () => reject(new Error('Failed to read PDF file.'));
    reader.readAsDataURL(file);
  });

export const ResumeUploader: React.FC<ResumeUploaderProps> = ({
  currentResume,
  onResumeParsed,
  isParsing,
  setIsParsing,
  userId,
  userEmail,
  userName,
}) => {
  const [activeTab, setActiveTab] = useState<'upload' | 'paste'>('upload');
  const [pastedText, setPastedText] = useState('');
  const [uploadedFileName, setUploadedFileName] = useState('My_Resume_2026.pdf');
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [parseStatus, setParseStatus] = useState<{
    fileName: string;
    skillCount: number;
    pageCount?: number;
    extractedText: string;
  } | null>(null);

  const syncParsedResume = async (parsed: ParsedResume, fileName: string, pageCount?: number) => {
    try {
      const embeddingResult = await generateClientEmbedding(parsed.rawText || parsed.summary || fileName);
      parsed.vectorEmbedding = embeddingResult.vector;
      parsed.vectorModel = embeddingResult.model;
    } catch {
      // Embedding is optional for display
    }

    onResumeParsed(parsed);
    const totalSkills =
      (parsed.extractedSkills?.technical?.length || 0) +
      (parsed.extractedSkills?.tools?.length || 0);
    setParseStatus({
      fileName,
      skillCount: totalSkills,
      pageCount,
      extractedText: parsed.rawText || '',
    });

    fetch('/api/candidates/sync-parsed', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        parsedResume: parsed,
        fileName,
        pageCount,
        userId,
        email: userEmail,
        userName,
      }),
    }).catch((err) => console.warn('Background sync note:', err));
  };

  const handleParseText = async (textToParse: string, fileName: string) => {
    if (!textToParse.trim()) return;
    setIsParsing(true);
    setUploadError(null);

    try {
      let parsed: ParsedResume | null = null;

      try {
        const response = await fetch('/api/parse-resume', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            rawText: textToParse,
            fileName,
            engine: 'auto',
          }),
        });
        const data = await response.json();
        if (response.ok && data.success && data.parsed) {
          parsed = data.parsed;
        } else if (!response.ok && data?.error) {
          throw new Error(data.error);
        }
      } catch (serverErr: any) {
        console.warn('Backend resume parse note:', serverErr?.message);
      }

      if (!parsed) {
        parsed = await parseResumeClient(textToParse, { fileName });
      }

      await syncParsedResume(parsed, fileName);
    } catch (err: any) {
      console.error('Parsing error:', err);
      setUploadError(err.message || 'Failed to parse resume text.');
    } finally {
      setIsParsing(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';

    if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
      setUploadError('Strict Policy: Please upload a valid .pdf resume document.');
      return;
    }

    setUploadedFileName(file.name);
    setIsParsing(true);
    setUploadError(null);

    try {
      let extractedText = '';
      let pageCount = 1;

      const pdfResult = await extractTextFromPdfClient(file);
      if (pdfResult.success && pdfResult.text && pdfResult.text.trim().length >= 30) {
        extractedText = pdfResult.text;
        pageCount = pdfResult.pageCount || 1;
      }

      let parsed: ParsedResume | null = null;

      if (extractedText) {
        const response = await fetch('/api/parse-resume', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            rawText: extractedText,
            fileName: file.name,
            engine: 'auto',
          }),
        });
        const data = await response.json();
        if (response.ok && data.success && data.parsed) {
          parsed = data.parsed;
        }
      } else {
        // Send base64 PDF directly to backend extractor + intelligent parser (handles compressed streams & scanned PDFs)
        const base64 = await fileToBase64(file);
        const response = await fetch('/api/parse-resume', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            fileBase64: base64,
            fileName: file.name,
            engine: 'auto',
          }),
        });
        const data = await response.json();
        if (!response.ok || !data.success || !data.parsed) {
          throw new Error(
            data?.error ||
              pdfResult.error ||
              'Unable to read text from this PDF. Please try another PDF or use Paste Plain Text.'
          );
        }
        parsed = data.parsed;
        pageCount = data.pageCount || 1;
        extractedText = parsed.rawText || '';
      }

      if (!parsed) {
        if (extractedText) {
          parsed = await parseResumeClient(extractedText, { fileName: file.name });
        } else {
          throw new Error('Could not extract readable text from this PDF.');
        }
      }

      await syncParsedResume(parsed, file.name, pageCount);
    } catch (err: any) {
      console.error('Resume PDF upload error:', err);
      setUploadError(err.message || 'Failed to extract and parse PDF resume.');
    } finally {
      setIsParsing(false);
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 shadow-sm space-y-5 text-slate-800">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-slate-900 flex items-center gap-2 font-sans">
            <FileText className="w-5 h-5 text-indigo-600 shrink-0" />
            <span>ATS Resume Parser &amp; Profile Extractor</span>
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Upload your PDF resume or paste plain text to analyze extracted skills, experience, and ATS formatting health.
          </p>
        </div>

        {currentResume && (
          <div className="flex items-center space-x-3 bg-slate-50 px-4 py-2 rounded-xl border border-slate-200 self-start sm:self-auto shrink-0">
            <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" />
            <div>
              <div className="text-xs text-slate-500 font-medium">ATS Health Score</div>
              <div className="text-lg font-bold text-emerald-600 font-mono">
                {currentResume.atsHealthScore} / 100
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Upload Error Banner */}
      {uploadError && (
        <div className="bg-rose-50 border border-rose-200 text-rose-800 px-4 py-3 rounded-xl text-xs flex items-center justify-between gap-2 animate-fade-in">
          <div className="flex items-center gap-2">
            <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{uploadError}</span>
          </div>
          <button
            type="button"
            onClick={() => setUploadError(null)}
            className="text-rose-700 hover:text-rose-900 font-bold"
          >
            ✕
          </button>
        </div>
      )}

      {/* Upload Modes Sub-tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
        <button
          id="tab-upload-btn"
          type="button"
          onClick={() => setActiveTab('upload')}
          className={`px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-2 transition ${
            activeTab === 'upload'
              ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <UploadCloud className="w-3.5 h-3.5" />
          Upload PDF Document
        </button>
        <button
          id="tab-paste-btn"
          type="button"
          onClick={() => setActiveTab('paste')}
          className={`px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-2 transition ${
            activeTab === 'paste'
              ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <Wand2 className="w-3.5 h-3.5" />
          Paste Plain Text
        </button>
      </div>

      {/* Tab Contents */}
      {activeTab === 'upload' && (
        <div className="border-2 border-dashed border-slate-300 rounded-2xl p-6 sm:p-8 text-center bg-slate-50 hover:border-indigo-400 transition">
          {isParsing ? (
            <div className="py-2 space-y-2">
              <Loader2 className="w-9 h-9 text-indigo-600 mx-auto animate-spin" />
              <div className="text-sm font-bold text-slate-900">
                Reading &amp; Parsing {uploadedFileName}...
              </div>
              <p className="text-xs text-slate-500">
                Extracting readable text, technical skills, experience, and ATS structure.
              </p>
            </div>
          ) : (
            <>
              <UploadCloud className="w-10 h-10 text-indigo-600 mx-auto mb-3" />
              <h3 className="text-sm font-bold text-slate-900 mb-1">
                Upload Resume PDF
              </h3>
              <p className="text-xs text-slate-500 mb-4 max-w-md mx-auto">
                Accepts <strong className="text-slate-700">.pdf</strong> format. Automatically extracts readable text, skills, work history, and education to compute accurate job matches.
              </p>
              <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2.5 bg-indigo-600 text-white rounded-xl text-xs font-bold shadow-sm hover:bg-indigo-700 transition">
                <UploadCloud className="w-4 h-4" />
                <span>Select .PDF Resume</span>
                <input
                  type="file"
                  accept=".pdf,application/pdf"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
            </>
          )}
        </div>
      )}

      {activeTab === 'paste' && (
        <div className="space-y-3">
          <textarea
            value={pastedText}
            onChange={(e) => setPastedText(e.target.value)}
            placeholder="Paste your raw resume text here (Work history, education, skills, metrics)..."
            rows={8}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs font-mono text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500"
          />
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => handleParseText(pastedText, 'Pasted_Resume.txt')}
              disabled={isParsing || !pastedText.trim()}
              className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-bold rounded-xl flex items-center gap-2 transition shadow-sm"
            >
              {isParsing ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Sparkles className="w-4 h-4" />
              )}
              <span>{isParsing ? 'Analyzing Resume...' : 'Analyze & Save Resume'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Clean Parsed Confirmation + Extracted Text Preview */}
      {parseStatus && (
        <div className="p-4 bg-emerald-50/70 border border-emerald-200 rounded-xl space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-900">
            <div className="flex items-center gap-2 font-bold">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                Parsed <strong>{parseStatus.fileName}</strong>
                {parseStatus.pageCount ? ` (${parseStatus.pageCount} page${parseStatus.pageCount > 1 ? 's' : ''})` : ''}
              </span>
            </div>
            <span className="font-mono text-[11px] bg-white text-emerald-800 px-2.5 py-0.5 rounded-lg border border-emerald-200 font-bold">
              {parseStatus.skillCount} Skills Detected
            </span>
          </div>
          {parseStatus.extractedText && (
            <div className="bg-white border border-emerald-200/80 rounded-lg p-3 space-y-1">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600">
                <Eye className="w-3.5 h-3.5 text-indigo-600" />
                <span>Extracted Text Preview</span>
              </div>
              <pre className="text-[11px] font-mono text-slate-700 whitespace-pre-wrap max-h-28 overflow-y-auto leading-relaxed">
                {parseStatus.extractedText.slice(0, 750)}
                {parseStatus.extractedText.length > 750 ? '...' : ''}
              </pre>
            </div>
          )}
        </div>
      )}

    </div>
  );
};
