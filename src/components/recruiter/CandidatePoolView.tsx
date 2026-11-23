import React, { useState } from 'react';
import { Job, ApplicationStatus, WorkStatus } from '../../types';
import {
  Search,
  Sparkles,
  Star,
  CheckCircle2,
  User,
  FileText,
  ArrowUpRight,
  MessageSquare,
  Filter,
  Building2,
  Eye,
  Download,
  CheckSquare,
  Square,
  Mail,
  Send,
  X,
  Briefcase,
  UserCheck,
  UserX,
  ArrowLeft
} from 'lucide-react';

interface CandidatePoolViewProps {
  candidates: any[];
  jobs: Job[];
  minThreshold?: number;
  onThresholdChange?: (val: number) => void;
  onSelectCandidate: (candidate: any) => void;
  onUpdateCandidateStatus: (candidateId: string, jobId: string, newStatus: ApplicationStatus, feedback?: string) => void;
}

export const CandidatePoolView: React.FC<CandidatePoolViewProps> = ({
  candidates,
  jobs,
  minThreshold = 80,
  onThresholdChange,
  onSelectCandidate,
  onUpdateCandidateStatus,
}) => {
  const [selectedJobId, setSelectedJobId] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [minScoreFilter, setMinScoreFilter] = useState<number>(minThreshold);
  const [workStatusFilter, setWorkStatusFilter] = useState<'all' | 'open_to_work' | 'already_working'>('all');

  React.useEffect(() => {
    setMinScoreFilter(minThreshold);
  }, [minThreshold]);

  // Bulk selection state
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkActionModal, setBulkActionModal] = useState<{ isOpen: boolean; status: ApplicationStatus | null }>({
    isOpen: false,
    status: null,
  });
  const [bulkEmailTemplate, setBulkEmailTemplate] = useState('');
  const [bulkSuccessAlert, setBulkSuccessAlert] = useState<string | null>(null);

  // Filter candidates safely
  const candidateList = Array.isArray(candidates) ? candidates : [];
  const jobList = Array.isArray(jobs) ? jobs : [];

  const projectedCandidates = candidateList.map((cand) => {
    if (!cand) return cand;
    if (
      selectedJobId !== 'all' &&
      cand.isTalentPoolMatch &&
      cand.jobMatchScores &&
      typeof cand.jobMatchScores[selectedJobId] === 'number'
    ) {
      return {
        ...cand,
        appliedJobId: selectedJobId,
        matchScore: cand.jobMatchScores[selectedJobId],
      };
    }
    return cand;
  });

  // Candidates matching job, search, AND recruiter's score threshold
  const thresholdQualifiedCandidates = projectedCandidates.filter((cand) => {
    if (!cand) return false;
    const matchesJob =
      selectedJobId === 'all' ||
      cand.appliedJobId === selectedJobId;
    const query = (searchQuery || '').trim().toLowerCase();
    const candName = (cand.name || cand.fullName || '').toLowerCase();
    const candEmail = (cand.email || '').toLowerCase();
    const candHeadline = (cand.headline || cand.role || cand.title || '').toLowerCase();

    const matchesSearch =
      !query ||
      candName.includes(query) ||
      candEmail.includes(query) ||
      candHeadline.includes(query);
    const matchesScore = (cand.matchScore ?? 0) >= minScoreFilter;

    return matchesJob && matchesSearch && matchesScore;
  });

  // Summary counts strictly within threshold-matching candidates (not entire system pool)
  const totalOpenToWork = thresholdQualifiedCandidates.filter((c) => (c.workStatus || 'open_to_work') === 'open_to_work').length;
  const totalAlreadyWorking = thresholdQualifiedCandidates.filter((c) => c.workStatus === 'already_working').length;

  const filteredCandidates = thresholdQualifiedCandidates.filter((cand) => {
    const candWorkStatus = cand.workStatus || 'open_to_work';
    return workStatusFilter === 'all' || candWorkStatus === workStatusFilter;
  });

  // Sort candidates by match score descending (90-100% candidates strictly at the top)
  const sortedCandidates = [...filteredCandidates].sort((a, b) => (b.matchScore ?? 0) - (a.matchScore ?? 0));

  const topTier = sortedCandidates.filter((c) => (c.matchScore ?? 0) >= 90);
  const midTier = sortedCandidates.filter((c) => (c.matchScore ?? 0) >= 80 && (c.matchScore ?? 0) < 90);
  const lowerTier = sortedCandidates.filter((c) => (c.matchScore ?? 0) < 80);

  const topTierOpenToWork = topTier.filter((c) => (c.workStatus || 'open_to_work') === 'open_to_work').length;

  const getCandidateRowKey = (cand: any) => `${cand?.id || 'cand'}::${cand?.appliedJobId || 'pool'}`;

  const handleToggleSelectAll = () => {
    if (selectedIds.length === sortedCandidates.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(sortedCandidates.map((c) => getCandidateRowKey(c)));
    }
  };

  const handleToggleSelect = (rowKey: string) => {
    if (selectedIds.includes(rowKey)) {
      setSelectedIds(selectedIds.filter((i) => i !== rowKey));
    } else {
      setSelectedIds([...selectedIds, rowKey]);
    }
  };

  const handleOpenBulkModal = (status: ApplicationStatus) => {
    let defaultMsg = '';
    if (status === 'Shortlisted') {
      defaultMsg = 'Congratulations! Your profile has met our initial ATS requirements and is shortlisted for further review.';
    } else if (status === 'Interview Scheduled') {
      defaultMsg = 'We are excited to invite you for an interview! Please review the attached interview details.';
    } else if (status === 'Pass') {
      defaultMsg = 'Thank you for your application. Although your qualifications were impressive, we have chosen to proceed with other candidates.';
    }
    setBulkEmailTemplate(defaultMsg);
    setBulkActionModal({ isOpen: true, status });
  };

  const handleExecuteBulkAction = () => {
    if (!bulkActionModal.status || selectedIds.length === 0) return;

    selectedIds.forEach((rowKey) => {
      const cand = projectedCandidates.find((c) => c && getCandidateRowKey(c) === rowKey);
      if (cand) {
        onUpdateCandidateStatus(cand.id, cand.appliedJobId, bulkActionModal.status!, bulkEmailTemplate);
      }
    });

    const count = selectedIds.length;
    const statusName = bulkActionModal.status;
    setSelectedIds([]);
    setBulkActionModal({ isOpen: false, status: null });
    setBulkSuccessAlert(`Successfully updated ${count} candidates to "${statusName}" and sent notification template!`);
    setTimeout(() => setBulkSuccessAlert(null), 4000);
  };

  if (bulkActionModal.isOpen) {
    const selectedCandidatesList = selectedIds
      .map((rowKey) => projectedCandidates.find((c) => c && getCandidateRowKey(c) === rowKey))
      .filter(Boolean);

    return (
      <div className="space-y-6 max-w-5xl mx-auto pb-8 text-slate-800">
        {/* Full-Page Top Navigation Bar */}
        <div className="bg-white rounded-2xl px-4 sm:px-6 py-3.5 border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setBulkActionModal({ isOpen: false, status: null })}
            className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold flex items-center gap-2 transition whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Candidate Pipeline</span>
          </button>

          <div className="text-xs text-slate-500 font-medium flex items-center gap-2">
            <span>Recruiter Portal</span>
            <span className="text-slate-300">/</span>
            <span className="font-semibold text-slate-900">Bulk {bulkActionModal.status} ({selectedCandidatesList.length} Candidates)</span>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-xs space-y-6">
          <div className="border-b border-slate-100 pb-4 flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-indigo-50 border border-indigo-200 flex items-center justify-center text-indigo-600 shrink-0">
              <Mail className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">
                Bulk {bulkActionModal.status} Outreach ({selectedCandidatesList.length} Candidates)
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Update status to <strong className="text-indigo-700">{bulkActionModal.status}</strong> and dispatch automated candidate notifications in MongoDB.
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-bold text-slate-700">Selected Candidates ({selectedCandidatesList.length})</div>
            <div className="flex flex-wrap gap-2">
              {selectedCandidatesList.map((cand: any, idx: number) => {
                const rowKey = getCandidateRowKey(cand);
                return (
                  <div
                    key={`${rowKey}_${idx}`}
                    className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs flex items-center gap-2"
                  >
                    <span className="font-semibold text-slate-800">{cand.name || cand.fullName}</span>
                    <span className="font-mono text-emerald-700 font-bold">{cand.matchScore ?? 0}%</span>
                    <button
                      type="button"
                      onClick={() => handleToggleSelect(rowKey)}
                      className="text-slate-400 hover:text-rose-600 font-bold"
                      title="Remove from batch"
                    >
                      ×
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-700 block">Notification Message Template</label>
            <textarea
              rows={6}
              value={bulkEmailTemplate}
              onChange={(e) => setBulkEmailTemplate(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs sm:text-sm text-slate-800 focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setBulkActionModal({ isOpen: false, status: null })}
              className="px-4 py-2.5 bg-slate-100 text-slate-700 font-bold rounded-xl text-xs hover:bg-slate-200 transition"
            >
              Cancel
            </button>

            <button
              type="button"
              disabled={selectedIds.length === 0}
              onClick={handleExecuteBulkAction}
              className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold rounded-xl text-xs flex items-center gap-2 shadow-xs transition"
            >
              <Send className="w-4 h-4" />
              <span>Confirm &amp; Send to {selectedIds.length} Candidates</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 text-slate-800">
      
      {/* Alert Notification */}
      {bulkSuccessAlert && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-2xl text-xs font-bold flex items-center justify-between shadow-sm animate-fade-in">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{bulkSuccessAlert}</span>
          </div>
          <button onClick={() => setBulkSuccessAlert(null)} className="text-emerald-700 hover:text-emerald-900">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Search & Job Filter Controls */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex flex-col sm:flex-row items-center gap-3 w-full sm:w-auto">
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                placeholder="Search candidate name, email, role..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500"
              />
            </div>

            <select
              value={selectedJobId}
              onChange={(e) => setSelectedJobId(e.target.value)}
              className="w-full sm:w-64 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-indigo-500 font-medium"
            >
              <option value="all">All Jobs ({jobs.length})</option>
              {jobs.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.title}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-3 w-full sm:w-auto justify-end">
            <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-xs w-full sm:w-auto">
              <span className="text-slate-500 font-semibold whitespace-nowrap">Match Criteria Threshold:</span>
              <input
                type="range"
                min={50}
                max={95}
                step={1}
                value={minScoreFilter}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setMinScoreFilter(val);
                  if (onThresholdChange) onThresholdChange(val);
                }}
                className="w-28 accent-indigo-600 cursor-pointer"
              />
              <span className="font-mono font-bold text-indigo-600 min-w-[36px] text-right">
                {minScoreFilter}%+
              </span>
            </div>

            <button
              id="filter-top-tier-btn"
              onClick={() => {
                const next = minScoreFilter >= 90 ? minThreshold : 90;
                setMinScoreFilter(next);
                if (onThresholdChange) onThresholdChange(next);
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition shrink-0 ${
                minScoreFilter >= 90
                  ? 'bg-amber-500 text-white shadow-sm'
                  : 'bg-slate-50 text-slate-700 border border-slate-200 hover:bg-slate-100'
              }`}
            >
              <Star className="w-3.5 h-3.5 fill-current" />
              <span>90%+ Unlocked ({topTier.length})</span>
            </button>
          </div>
        </div>

        {/* WORK STATUS FILTER ROW (Open to Work vs Already Working) */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-bold text-slate-600 flex items-center gap-1.5">
              <Briefcase className="w-3.5 h-3.5 text-indigo-600" />
              Talent Pool Status:
            </span>
            <div className="inline-flex bg-slate-100 p-1 rounded-xl gap-1">
              <button
                type="button"
                id="filter-all-work-status"
                onClick={() => setWorkStatusFilter('all')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                  workStatusFilter === 'all'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <span>All Matching</span>
                <span className="text-[10px] px-1.5 py-0.2 bg-slate-200 rounded-full font-mono font-semibold">
                  {thresholdQualifiedCandidates.length}
                </span>
              </button>
              
              <button
                type="button"
                id="filter-open-to-work"
                onClick={() => setWorkStatusFilter('open_to_work')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                  workStatusFilter === 'open_to_work'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-emerald-700 hover:text-emerald-900 hover:bg-emerald-50'
                }`}
              >
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span>Open to Work</span>
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono font-semibold ${
                  workStatusFilter === 'open_to_work' ? 'bg-emerald-700 text-white' : 'bg-emerald-100 text-emerald-800'
                }`}>
                  {totalOpenToWork}
                </span>
              </button>

              <button
                type="button"
                id="filter-already-working"
                onClick={() => setWorkStatusFilter('already_working')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                  workStatusFilter === 'already_working'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-blue-700 hover:text-blue-900 hover:bg-blue-50'
                }`}
              >
                <Briefcase className="w-3 h-3" />
                <span>Already Working</span>
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono font-semibold ${
                  workStatusFilter === 'already_working' ? 'bg-blue-700 text-white' : 'bg-blue-100 text-blue-800'
                }`}>
                  {totalAlreadyWorking}
                </span>
              </button>
            </div>
          </div>

          <div className="text-xs text-slate-500 flex items-center gap-2">
            {workStatusFilter === 'open_to_work' && (
              <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-lg">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                Showing actively seeking candidates only (Employed candidates hidden)
              </span>
            )}
            {workStatusFilter === 'already_working' && (
              <span className="inline-flex items-center gap-1 text-blue-700 font-semibold bg-blue-50 border border-blue-200 px-2.5 py-1 rounded-lg">
                <Briefcase className="w-3.5 h-3.5 text-blue-600" />
                Showing candidates currently employed (Job pool matching paused by student)
              </span>
            )}
          </div>
        </div>

        {/* BULK SELECTION ACTIONS BAR */}
        <div className="flex flex-wrap items-center justify-between border-t border-slate-100 pt-3 gap-2 text-xs">
          <div className="flex items-center space-x-2">
            <button
              type="button"
              onClick={handleToggleSelectAll}
              className="flex items-center gap-1.5 text-slate-700 hover:text-indigo-600 font-bold px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 transition"
            >
              {selectedIds.length === sortedCandidates.length && sortedCandidates.length > 0 ? (
                <CheckSquare className="w-4 h-4 text-indigo-600" />
              ) : (
                <Square className="w-4 h-4 text-slate-400" />
              )}
              <span>Select All ({selectedIds.length}/{sortedCandidates.length})</span>
            </button>
            {selectedIds.length > 0 && (
              <span className="text-slate-500 font-medium hidden sm:inline">
                {selectedIds.length} candidate{selectedIds.length > 1 ? 's' : ''} selected
              </span>
            )}
          </div>

          {selectedIds.length > 0 ? (
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-slate-500 font-bold uppercase text-[10px] tracking-wider">Bulk Actions:</span>
              <button
                type="button"
                onClick={() => handleOpenBulkModal('Shortlisted')}
                className="px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-white font-bold rounded-lg text-xs flex items-center gap-1 shadow-sm transition"
              >
                <Star className="w-3.5 h-3.5 fill-white" />
                <span>Bulk Shortlist ({selectedIds.length})</span>
              </button>

              <button
                type="button"
                onClick={() => handleOpenBulkModal('Interview Scheduled')}
                className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg text-xs flex items-center gap-1 shadow-sm transition"
              >
                <Mail className="w-3.5 h-3.5" />
                <span>Invite to Interview</span>
              </button>

              <button
                type="button"
                onClick={() => handleOpenBulkModal('Pass')}
                className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold rounded-lg text-xs border border-rose-200 transition"
              >
                <span>Bulk Reject</span>
              </button>
            </div>
          ) : (
            <span className="text-slate-400 italic text-[11px]">Select checkboxes to enable bulk candidate status updates and email notifications.</span>
          )}
        </div>
      </div>

      {/* SECTION 1: TOP TIER CANDIDATES (90-100% AUTOMATIC SHORTLIST ORDER) */}
      {topTier.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between border-b border-amber-200 pb-2">
            <h3 className="text-sm font-bold text-amber-800 uppercase tracking-wider flex items-center gap-2">
              <Star className="w-4 h-4 fill-amber-500 text-amber-500" />
              Top Candidate Shortlist (90% - 100% Match Tier)
            </h3>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs text-emerald-800 font-bold bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-300 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                {topTierOpenToWork} Open to Work
              </span>
              <span className="text-xs text-amber-900 font-mono font-bold bg-amber-100 px-2.5 py-0.5 rounded-full border border-amber-300">
                {topTier.length} Total Candidates
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {topTier.map((cand, idx) => {
              const rowKey = getCandidateRowKey(cand);
              return (
                <CandidateCard
                  key={`${rowKey}_${idx}`}
                  candidate={cand}
                  jobs={jobs}
                  isSelected={selectedIds.includes(rowKey)}
                  onToggleSelect={() => handleToggleSelect(rowKey)}
                  onSelectCandidate={onSelectCandidate}
                  onUpdateCandidateStatus={onUpdateCandidateStatus}
                  isTopTier
                />
              );
            })}
          </div>
        </div>
      )}

      {/* SECTION 2: QUALIFIED MID TIER (80-89%) */}
      {midTier.length > 0 && minScoreFilter < 90 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between border-b border-slate-200 pb-2 mt-6">
            <h3 className="text-sm font-bold text-emerald-800 uppercase tracking-wider flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              Qualified Applicants (80% - 89% Match Tier)
            </h3>
            <span className="text-xs text-slate-500 font-mono font-semibold">
              {midTier.length} Candidates
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {midTier.map((cand, idx) => {
              const rowKey = getCandidateRowKey(cand);
              return (
                <CandidateCard
                  key={`${rowKey}_${idx}`}
                  candidate={cand}
                  jobs={jobs}
                  isSelected={selectedIds.includes(rowKey)}
                  onToggleSelect={() => handleToggleSelect(rowKey)}
                  onSelectCandidate={onSelectCandidate}
                  onUpdateCandidateStatus={onUpdateCandidateStatus}
                />
              );
            })}
          </div>
        </div>
      )}

      {/* SECTION 3: SKILL GAP POOL (<80%) */}
      {lowerTier.length > 0 && minScoreFilter < 80 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between border-b border-slate-200 pb-2 mt-6">
            <h3 className="text-sm font-bold text-slate-600 uppercase tracking-wider flex items-center gap-2">
              <Filter className="w-4 h-4 text-slate-500" />
              Skill Gap Needed Pool (&lt;80% Match)
            </h3>
            <span className="text-xs text-slate-500 font-mono font-semibold">
              {lowerTier.length} Candidates
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {lowerTier.map((cand, idx) => {
              const rowKey = getCandidateRowKey(cand);
              return (
                <CandidateCard
                  key={`${rowKey}_${idx}`}
                  candidate={cand}
                  jobs={jobs}
                  isSelected={selectedIds.includes(rowKey)}
                  onToggleSelect={() => handleToggleSelect(rowKey)}
                  onSelectCandidate={onSelectCandidate}
                  onUpdateCandidateStatus={onUpdateCandidateStatus}
                />
              );
            })}
          </div>
        </div>
      )}

      {/* EMPTY CANDIDATE POOL STATE */}
      {sortedCandidates.length === 0 && (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center space-y-4 shadow-sm my-4">
          <div className="w-16 h-16 bg-indigo-50 border border-indigo-200 rounded-2xl flex items-center justify-center mx-auto text-indigo-600">
            <User className="w-8 h-8" />
          </div>
          <div className="max-w-md mx-auto space-y-1.5">
            <h3 className="text-base font-bold text-slate-900">
              {jobList.length === 0
                ? 'Post a Job Description to Match Candidates'
                : 'No Candidates Match Current Filters'}
            </h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              {jobList.length === 0
                ? 'Create your first job posting using "Post Job Description" above. Our ATS engine will immediately score and display matching candidates from the MongoDB talent pool.'
                : 'Try lowering the Match Criteria Threshold slider, clearing search keywords, or switching Talent Pool Status to "All Matching".'}
            </p>
          </div>
        </div>
      )}

    </div>
  );
};

interface CandidateCardProps {
  candidate: any;
  jobs: Job[];
  isSelected?: boolean;
  onToggleSelect?: () => void;
  onSelectCandidate: (candidate: any) => void;
  onUpdateCandidateStatus: (candidateId: string, jobId: string, newStatus: ApplicationStatus, feedback?: string) => void;
  isTopTier?: boolean;
}

const CandidateCard: React.FC<CandidateCardProps> = ({
  candidate,
  jobs,
  isSelected,
  onToggleSelect,
  onSelectCandidate,
  onUpdateCandidateStatus,
  isTopTier,
}) => {
  const job = (jobs || []).find((j) => j && j.id === candidate.appliedJobId);
  const candName = candidate.name || candidate.fullName || 'Candidate';
  const candAvatar =
    candidate.avatar ||
    candidate.avatarUrl ||
    `https://ui-avatars.com/api/?name=${encodeURIComponent(candName)}&background=4f46e5&color=ffffff&bold=true`;
  const candHeadline = candidate.headline || candidate.title || candidate.role || 'Job Applicant';
  const matchScore = candidate.matchScore ?? 0;
  const skillsList = candidate.resume?.extractedSkills?.technical || candidate.skills || [];

  return (
    <div
      className={`bg-white border rounded-2xl p-5 space-y-4 transition-all hover:shadow-md flex flex-col justify-between ${
        isSelected ? 'ring-2 ring-indigo-600 border-indigo-400 bg-indigo-50/10' : ''
      } ${
        isTopTier
          ? 'border-amber-300 shadow-sm bg-gradient-to-br from-white via-amber-50/20 to-white'
          : 'border-slate-200'
      }`}
    >
      <div>
        <div className="flex items-start justify-between gap-3 mb-2">
          <div className="flex items-center space-x-3">
            {onToggleSelect && (
              <button
                type="button"
                onClick={onToggleSelect}
                className="p-1 text-slate-400 hover:text-indigo-600 transition"
              >
                {isSelected ? (
                  <CheckSquare className="w-5 h-5 text-indigo-600" />
                ) : (
                  <Square className="w-5 h-5 text-slate-300" />
                )}
              </button>
            )}
            <img
              src={candAvatar}
              alt={candName}
              className="w-11 h-11 rounded-2xl object-cover ring-2 ring-indigo-500/30"
            />
            <div>
              <div className="flex items-center space-x-2">
                <h4 className="font-bold text-slate-900 text-base font-sans">{candName}</h4>
                {isTopTier && (
                  <span className="px-2 py-0.5 rounded text-[10px] font-extrabold uppercase bg-amber-100 text-amber-800 border border-amber-300">
                    90%+ Shortlist
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500">{candHeadline}</p>

              {/* Work Status: Open to Work vs Already Working */}
              <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                {candidate.workStatus === 'already_working' ? (
                  <span
                    className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-50 text-blue-700 border border-blue-200"
                    title="Employed at current company. Talent pool parsing paused by candidate."
                  >
                    <Briefcase className="w-3 h-3 text-blue-600 shrink-0" />
                    <span>Already Working{candidate.currentCompany ? ` at ${candidate.currentCompany}` : ''}</span>
                    <span className="text-[9px] px-1.5 py-0.2 rounded bg-blue-200/60 text-blue-900 font-mono font-normal">
                      Paused
                    </span>
                  </span>
                ) : (
                  <span
                    className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-300"
                    title="Actively seeking new roles. Profile parsed and indexed in job pool."
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                    <span>Open to Work</span>
                    <span className="text-[9px] px-1.5 py-0.2 rounded bg-emerald-200/60 text-emerald-900 font-mono font-normal">
                      Active
                    </span>
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Match Badge */}
          <div className="text-right shrink-0">
            <div
              className={`px-3 py-1 rounded-xl font-mono text-sm font-black border ${
                matchScore >= 90
                  ? 'bg-amber-50 text-amber-800 border-amber-300'
                  : matchScore >= 80
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                  : 'bg-slate-100 text-slate-600 border-slate-200'
              }`}
            >
              {matchScore}% Match
            </div>
          </div>
        </div>

        {job && (
          <div className="text-xs text-indigo-700 font-bold bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200 my-2 flex items-center justify-between gap-2">
            <span className="truncate">
              {candidate.isTalentPoolMatch ? `AI Matched Job: ${job.title}` : `Applied Job: ${job.title}`}
            </span>
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
              candidate.isTalentPoolMatch
                ? 'bg-indigo-100 text-indigo-700'
                : 'bg-emerald-100 text-emerald-700'
            }`}>
              {candidate.isTalentPoolMatch
                ? 'Talent Pool Match'
                : candidate.appliedAt
                ? `Applied ${new Date(candidate.appliedAt).toLocaleDateString()}`
                : 'Applicant'}
            </span>
          </div>
        )}

        {candidate.candidateResponseStatus && (
          <div className="my-1.5 px-3 py-1 bg-indigo-50 border border-indigo-200 text-indigo-900 rounded-lg text-xs font-bold flex items-center justify-between">
            <span>Candidate Reaction:</span>
            <span
              className={
                candidate.candidateResponseStatus === 'Accepted'
                  ? 'text-emerald-700 font-extrabold'
                  : candidate.candidateResponseStatus === 'Reschedule Requested'
                  ? 'text-amber-700 font-extrabold'
                  : 'text-rose-700 font-extrabold'
              }
            >
              {candidate.candidateResponseStatus}{' '}
              {candidate.candidateResponseStatus === 'Accepted'
                ? '✓'
                : candidate.candidateResponseStatus === 'Reschedule Requested'
                ? '⏰'
                : '✕'}
            </span>
          </div>
        )}

        {/* Skills Preview */}
        <div className="flex flex-wrap gap-1.5 my-2">
          {skillsList.slice(0, 5).map((sk: string, i: number) => (
            <span
              key={i}
              className="px-2 py-0.5 rounded text-[10px] bg-slate-100 text-slate-700 border border-slate-200 font-semibold"
            >
              {sk}
            </span>
          ))}
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
        <select
          value={candidate.status || 'Under Review'}
          onChange={(e) =>
            onUpdateCandidateStatus(candidate.id, candidate.appliedJobId, e.target.value as ApplicationStatus)
          }
          className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 text-xs text-indigo-900 font-semibold focus:outline-none"
        >
          <option value="Under Review">Under Review</option>
          <option value="Shortlisted">Shortlisted 🌟</option>
          <option value="Interview Scheduled">Interview Scheduled 📅</option>
          <option value="Offered">Offered 🏆</option>
          <option value="Pass">Pass</option>
        </select>

        <button
          id={`view-candidate-details-btn-${candidate.id}`}
          onClick={() => onSelectCandidate(candidate)}
          className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold flex items-center gap-1 transition shadow-sm"
        >
          <Eye className="w-3.5 h-3.5" />
          <span>Full Audit</span>
        </button>
      </div>

    </div>
  );
};
