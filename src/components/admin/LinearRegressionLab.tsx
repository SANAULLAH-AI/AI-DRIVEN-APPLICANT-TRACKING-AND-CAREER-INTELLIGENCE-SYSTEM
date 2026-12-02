import React, { useState, useMemo } from 'react';
import { Job, CandidatePoolItem, JobApplication } from '../../types';
import { calculateCandidateMatchScore } from '../../utils/matchingEngine';
import {
  Activity,
  Calculator,
  TrendingUp,
  RefreshCw,
  Sparkles,
  Layers,
  Code2,
  Info,
  Plus,
  Target,
  BarChart2,
  Sigma,
  Database,
  Table as TableIcon,
  AlertCircle
} from 'lucide-react';

interface LinearRegressionLabProps {
  jobs: Job[];
  candidates: CandidatePoolItem[];
  applications?: JobApplication[];
  onRefreshData?: () => Promise<void> | void;
  isRefreshingData?: boolean;
  onShowToast: (msg: string) => void;
}

type ModelTask =
  | 'ats_vs_match'
  | 'skills_vs_match'
  | 'exp_vs_salary'
  | 'match_vs_interview';

interface DataPoint {
  id: string;
  name: string;
  meta?: string;
  x: number;
  y: number;
  isLive?: boolean;
}

function parseSalaryMidpointK(salaryRange?: string): number | null {
  if (!salaryRange || typeof salaryRange !== 'string') return null;
  const nums: number[] = [];
  const regex = /(\d+(?:,\d{3})*(?:\.\d+)?)\s*(k)?/gi;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(salaryRange)) !== null) {
    let val = parseFloat(match[1].replace(/,/g, ''));
    if (isNaN(val)) continue;
    if (!match[2] && val >= 10000) {
      val = val / 1000;
    }
    if (val >= 15 && val <= 800) {
      nums.push(val);
    }
  }
  if (nums.length === 0) return null;
  const avg = nums.reduce((a, b) => a + b, 0) / nums.length;
  return Math.round(avg * 10) / 10;
}

function getCandidateExpYears(c: any): number {
  const raw = c?.totalExperienceYears ?? c?.experienceYears ?? c?.studentProfile?.experienceYears;
  const parsed = Number(raw);
  if (!isNaN(parsed) && parsed >= 0) return parsed;
  const expArr = c?.workExperience || c?.workHistory || c?.studentProfile?.workHistory || c?.resume?.workExperience;
  return Array.isArray(expArr) ? expArr.length * 1.5 : 1;
}

function getCandidateSkills(c: any): string[] {
  const set = new Set<string>();
  const addList = (arr?: string[]) => {
    if (!Array.isArray(arr)) return;
    arr.forEach((s) => {
      if (typeof s === 'string' && s.trim()) set.add(s.trim());
    });
  };
  addList(c?.skills);
  addList(c?.studentProfile?.skills);
  addList(c?.resume?.extractedSkills?.technical);
  addList(c?.resume?.extractedSkills?.tools);
  return Array.from(set);
}

function statusToConversionScore(status?: string): number {
  const s = (status || '').toLowerCase().trim();
  if (s === 'offered' || s === 'hired') return 100;
  if (s === 'interview scheduled' || s === 'interview') return 90;
  if (s === 'shortlisted') return 75;
  if (s === 'under review' || s === 'screening') return 50;
  if (s === 'applied') return 30;
  if (s === 'pass' || s === 'rejected') return 15;
  return 40;
}

const REFERENCE_CALIBRATION_DATA: Record<ModelTask, DataPoint[]> = {
  exp_vs_salary: [
    { id: 'ref_1', name: 'Baseline Sample (1y)', meta: 'Reference benchmark', x: 1.0, y: 78 },
    { id: 'ref_2', name: 'Baseline Sample (2.5y)', meta: 'Reference benchmark', x: 2.5, y: 98 },
    { id: 'ref_3', name: 'Baseline Sample (4y)', meta: 'Reference benchmark', x: 4.0, y: 132 },
    { id: 'ref_4', name: 'Baseline Sample (5.5y)', meta: 'Reference benchmark', x: 5.5, y: 160 },
    { id: 'ref_5', name: 'Baseline Sample (7.5y)', meta: 'Reference benchmark', x: 7.5, y: 195 },
    { id: 'ref_6', name: 'Baseline Sample (9y)', meta: 'Reference benchmark', x: 9.0, y: 222 },
  ],
  ats_vs_match: [
    { id: 'ref_1', name: 'Baseline Sample (55 ATS)', meta: 'Reference benchmark', x: 55, y: 58 },
    { id: 'ref_2', name: 'Baseline Sample (68 ATS)', meta: 'Reference benchmark', x: 68, y: 70 },
    { id: 'ref_3', name: 'Baseline Sample (78 ATS)', meta: 'Reference benchmark', x: 78, y: 79 },
    { id: 'ref_4', name: 'Baseline Sample (85 ATS)', meta: 'Reference benchmark', x: 85, y: 86 },
    { id: 'ref_5', name: 'Baseline Sample (92 ATS)', meta: 'Reference benchmark', x: 92, y: 93 },
  ],
  skills_vs_match: [
    { id: 'ref_1', name: 'Baseline Sample (3 skills)', meta: 'Reference benchmark', x: 3, y: 45 },
    { id: 'ref_2', name: 'Baseline Sample (6 skills)', meta: 'Reference benchmark', x: 6, y: 64 },
    { id: 'ref_3', name: 'Baseline Sample (9 skills)', meta: 'Reference benchmark', x: 9, y: 78 },
    { id: 'ref_4', name: 'Baseline Sample (12 skills)', meta: 'Reference benchmark', x: 12, y: 88 },
    { id: 'ref_5', name: 'Baseline Sample (15 skills)', meta: 'Reference benchmark', x: 15, y: 94 },
  ],
  match_vs_interview: [
    { id: 'ref_1', name: 'Baseline Sample (60% Match)', meta: 'Reference benchmark', x: 60, y: 25 },
    { id: 'ref_2', name: 'Baseline Sample (72% Match)', meta: 'Reference benchmark', x: 72, y: 45 },
    { id: 'ref_3', name: 'Baseline Sample (82% Match)', meta: 'Reference benchmark', x: 82, y: 75 },
    { id: 'ref_4', name: 'Baseline Sample (90% Match)', meta: 'Reference benchmark', x: 90, y: 90 },
    { id: 'ref_5', name: 'Baseline Sample (96% Match)', meta: 'Reference benchmark', x: 96, y: 98 },
  ],
};

export const LinearRegressionLab: React.FC<LinearRegressionLabProps> = ({
  jobs,
  candidates,
  applications = [],
  onRefreshData,
  isRefreshingData = false,
  onShowToast,
}) => {
  const [task, setTask] = useState<ModelTask>('ats_vs_match');
  const [showResiduals, setShowResiduals] = useState<boolean>(true);
  const [showConfidenceBands, setShowConfidenceBands] = useState<boolean>(true);
  const [includeCalibrationFallback, setIncludeCalibrationFallback] = useState<boolean>(false);
  const [hoveredPoint, setHoveredPoint] = useState<DataPoint | null>(null);
  const [selectedRecordId, setSelectedRecordId] = useState<string>('');

  const [inferenceInputX, setInferenceInputX] = useState<number>(80);

  const [newPointName, setNewPointName] = useState<string>('');
  const [newPointX, setNewPointX] = useState<string>('');
  const [newPointY, setNewPointY] = useState<string>('');
  const [customPoints, setCustomPoints] = useState<DataPoint[]>([]);

  // Extract 100% Real Live Platform Data Points (zero artificial truncation)
  const liveExtraction = useMemo(() => {
    const allJobs = jobs || [];
    const activeJobs = allJobs.filter((j) => j.status !== 'Closed');
    const poolJobs = activeJobs.length > 0 ? activeJobs : allJobs;
    const liveApps = applications || [];

    // Deduplicate candidate pool by BOTH id and real non-internal email
    const candMap = new Map<string, any>();
    const seenCandIds = new Set<string>();
    (candidates || []).forEach((c: any) => {
      if (!c) return;
      const email = String(c.email || '').trim().toLowerCase();
      const isRealEmail =
        Boolean(email) &&
        email !== 'not detected' &&
        email !== 'candidate@example.com' &&
        !email.endsWith('@auraats.internal');
      const cid = c.id ? String(c.id).trim() : '';
      if (cid && seenCandIds.has(cid)) return;
      const key = isRealEmail ? `email:${email}` : `id:${cid || Math.random()}`;
      if (candMap.has(key)) return;
      if (cid) seenCandIds.add(cid);
      candMap.set(key, c);
    });
    const liveCandidates = Array.from(candMap.values());

    const resolveTargetJob = (c: any): Job | null => {
      if (poolJobs.length === 0) return null;
      const candApp = liveApps.find(
        (a) =>
          a.candidateId === c.id ||
          (c.email && a.candidateEmail?.toLowerCase() === c.email.toLowerCase())
      );
      if (candApp?.jobId) {
        const applied = allJobs.find((j) => j.id === candApp.jobId);
        if (applied) return applied;
      }
      if (c?.appliedJobId) {
        const applied = allJobs.find((j) => j.id === c.appliedJobId);
        if (applied) return applied;
      }
      let bestJob = poolJobs[0];
      let bestScore = -1;
      for (const j of poolJobs) {
        const s = calculateCandidateMatchScore(c, j);
        if (s > bestScore) {
          bestScore = s;
          bestJob = j;
        }
      }
      return bestJob;
    };

    const points: DataPoint[] = [];

    if (task === 'exp_vs_salary') {
      allJobs.forEach((j, idx) => {
        const salaryMid = parseSalaryMidpointK(j.salaryRange);
        if (salaryMid !== null) {
          points.push({
            id: `job_${j.id}_${idx}`,
            name: `${j.title} @ ${j.companyName}`,
            meta: `Job Requisition (${j.experienceLevel})`,
            x: Number(j.minExperienceYears ?? 2),
            y: salaryMid,
            isLive: true,
          });
        }
      });
      liveCandidates.forEach((c: any, idx) => {
        const salRaw = Number(c?.desiredMinSalary ?? c?.studentProfile?.desiredMinSalary);
        if (!isNaN(salRaw) && salRaw > 0) {
          const salK = salRaw >= 1000 ? Math.round(salRaw / 1000) : salRaw;
          points.push({
            id: `cand_sal_${c.id || 'c'}_${idx}`,
            name: `${c.fullName || c.name || 'Candidate'}`,
            meta: 'Candidate Desired Comp',
            x: getCandidateExpYears(c),
            y: salK,
            isLive: true,
          });
        }
      });
    } else if (task === 'ats_vs_match') {
      liveCandidates.forEach((c: any, idx) => {
        const atsScore = Number(
          c?.atsHealthScore ?? c?.resume?.atsHealthScore ?? c?.parsedResume?.atsHealthScore
        );
        const targetJob = resolveTargetJob(c);
        if (!isNaN(atsScore) && atsScore > 0 && targetJob) {
          const matchScore = calculateCandidateMatchScore(c, targetJob);
          points.push({
            id: `cand_ats_${c.id || 'c'}_${idx}`,
            name: `${c.fullName || c.name || 'Candidate'}`,
            meta: `Best/Applied Job: ${targetJob.title}`,
            x: atsScore,
            y: matchScore,
            isLive: true,
          });
        }
      });
    } else if (task === 'skills_vs_match') {
      liveCandidates.forEach((c: any, idx) => {
        const skillCount = getCandidateSkills(c).length;
        const targetJob = resolveTargetJob(c);
        if (skillCount > 0 && targetJob) {
          const matchScore = calculateCandidateMatchScore(c, targetJob);
          points.push({
            id: `cand_sk_${c.id || 'c'}_${idx}`,
            name: `${c.fullName || c.name || 'Candidate'}`,
            meta: `${skillCount} verified skills → ${targetJob.title}`,
            x: skillCount,
            y: matchScore,
            isLive: true,
          });
        }
      });
    } else if (task === 'match_vs_interview') {
      // First pull real submitted applications from DB
      if (liveApps.length > 0) {
        liveApps.forEach((app, idx) => {
          const matchedCand = liveCandidates.find(
            (c) =>
              c.id === app.candidateId ||
              (app.candidateEmail && c.email?.toLowerCase() === app.candidateEmail.toLowerCase())
          );
          const matchedJob = allJobs.find((j) => j.id === app.jobId);
          const matchScore =
            matchedCand && matchedJob
              ? calculateCandidateMatchScore(matchedCand, matchedJob)
              : Number(app.matchScoreAtApplication || 0);
          if (matchScore > 0) {
            points.push({
              id: `app_conv_${app.id || idx}`,
              name: `${matchedCand?.fullName || matchedCand?.name || app.candidateEmail || 'Applicant'}`,
              meta: `${app.jobTitle || matchedJob?.title || 'Job'} • Status: ${app.status}`,
              x: matchScore,
              y: statusToConversionScore(app.status),
              isLive: true,
            });
          }
        });
      } else {
        // Fallback to candidate pipeline statuses if applications collection has 0 docs
        liveCandidates.forEach((c: any, idx) => {
          const targetJob = resolveTargetJob(c);
          if (targetJob) {
            const matchScore = calculateCandidateMatchScore(c, targetJob);
            const conv = statusToConversionScore(c.status);
            points.push({
              id: `cand_conv_${c.id || idx}`,
              name: `${c.fullName || c.name || 'Candidate'}`,
              meta: `${targetJob.title} • Status: ${c.status || 'Applied'}`,
              x: matchScore,
              y: conv,
              isLive: true,
            });
          }
        });
      }
    }

    const hasSufficientLive = points.length >= 2;
    const basePoints =
      hasSufficientLive
        ? points
        : includeCalibrationFallback
        ? [...points, ...REFERENCE_CALIBRATION_DATA[task]]
        : points;

    return {
      hasSufficientLive,
      livePoints: points,
      liveCount: points.length,
      basePoints,
    };
  }, [task, jobs, candidates, applications, includeCalibrationFallback]);

  const activeDataset: DataPoint[] = useMemo(() => {
    return [...liveExtraction.basePoints, ...customPoints];
  }, [liveExtraction.basePoints, customPoints]);

  const taskConfig = useMemo(() => {
    const xs = activeDataset.map((d) => d.x);
    const ys = activeDataset.map((d) => d.y);
    const minDataX = xs.length ? Math.min(...xs) : 0;
    const maxDataX = xs.length ? Math.max(...xs) : 100;
    const minDataY = ys.length ? Math.min(...ys) : 0;
    const maxDataY = ys.length ? Math.max(...ys) : 100;

    switch (task) {
      case 'exp_vs_salary':
        return {
          title: 'Experience Years vs. Posted Salary ($k/yr)',
          question: 'How much does each additional year of required experience increase offered compensation in live postings?',
          xLabel: 'Experience Required / Candidate Yrs',
          xUnit: 'Yrs',
          yLabel: 'Compensation ($k / yr)',
          yUnit: '$k/yr',
          xMin: Math.max(0, Math.floor(Math.min(0, minDataX))),
          xMax: Math.max(12, Math.ceil(maxDataX + 1)),
          yMin: Math.max(20, Math.floor(Math.min(50, minDataY - 15))),
          yMax: Math.max(240, Math.ceil(maxDataY + 20)),
          defaultInference: 4,
          inferenceStep: 0.5,
          inferenceMin: 0,
          inferenceMax: 15,
          emptyHint: 'Fewer than 2 jobs/candidates have numeric salary ranges yet. Add jobs with salary ranges (e.g. "$120k - $150k") or load calibration data to inspect.',
        };
      case 'ats_vs_match':
        return {
          title: 'Resume ATS Health Score vs. Live Job Match Score',
          question: 'Do candidates with higher resume ATS Health Scores achieve higher Match Scores against active jobs?',
          xLabel: 'Resume ATS Health Score (0 - 100)',
          xUnit: 'pts',
          yLabel: 'Computed Match Score (%)',
          yUnit: '%',
          xMin: Math.min(40, Math.floor(minDataX - 5)),
          xMax: Math.max(100, Math.ceil(maxDataX)),
          yMin: Math.min(30, Math.floor(minDataY - 5)),
          yMax: Math.max(100, Math.ceil(maxDataY)),
          defaultInference: 82,
          inferenceStep: 1,
          inferenceMin: 30,
          inferenceMax: 100,
          emptyHint: 'Need at least 2 candidates with parsed ATS Health Scores and 1 active job in the database.',
        };
      case 'skills_vs_match':
        return {
          title: 'Candidate Technical Skill Count vs. Job Match Score',
          question: 'How strongly does listing more verified technical skills predict higher job eligibility?',
          xLabel: 'Candidate Technical Skill Count',
          xUnit: 'Skills',
          yLabel: 'Computed Match Score (%)',
          yUnit: '%',
          xMin: 0,
          xMax: Math.max(20, Math.ceil(maxDataX + 2)),
          yMin: Math.min(20, Math.floor(minDataY - 5)),
          yMax: 100,
          defaultInference: 8,
          inferenceStep: 1,
          inferenceMin: 1,
          inferenceMax: 25,
          emptyHint: 'Need at least 2 candidate profiles with extracted skills and 1 active job in the database.',
        };
      case 'match_vs_interview':
        return {
          title: 'Match Score vs. Hiring Funnel Progression',
          question: 'Are applicants with higher Match Scores advancing further through Applied → Shortlisted → Interview → Offered?',
          xLabel: 'Match Score at Application / Evaluation (%)',
          xUnit: '%',
          yLabel: 'Funnel Progression Score (15–100)',
          yUnit: 'pts',
          xMin: Math.min(30, Math.floor(minDataX - 5)),
          xMax: 100,
          yMin: 0,
          yMax: 105,
          defaultInference: 85,
          inferenceStep: 1,
          inferenceMin: 30,
          inferenceMax: 100,
          emptyHint: 'Need at least 2 submitted applications or candidate statuses in the database.',
        };
    }
  }, [task, activeDataset]);

  React.useEffect(() => {
    setInferenceInputX(taskConfig.defaultInference);
    setCustomPoints([]);
    setSelectedRecordId('');
    setHoveredPoint(null);
  }, [task]);

  // MATHEMATICAL ORDINARY LEAST SQUARES (OLS)
  const regressionMetrics = useMemo(() => {
    const n = activeDataset.length;
    if (n < 2) {
      return {
        valid: false,
        slope: 0,
        intercept: 0,
        r2: 0,
        r: 0,
        mse: 0,
        rmse: 0,
        standardError: 0,
        meanX: 0,
        meanY: 0,
      };
    }

    const sumX = activeDataset.reduce((sum, p) => sum + p.x, 0);
    const sumY = activeDataset.reduce((sum, p) => sum + p.y, 0);
    const meanX = sumX / n;
    const meanY = sumY / n;

    let numerator = 0;
    let denominatorX = 0;
    let denominatorY = 0;

    activeDataset.forEach((p) => {
      const diffX = p.x - meanX;
      const diffY = p.y - meanY;
      numerator += diffX * diffY;
      denominatorX += diffX * diffX;
      denominatorY += diffY * diffY;
    });

    const slope = denominatorX !== 0 ? numerator / denominatorX : 0;
    const intercept = meanY - slope * meanX;

    const r =
      denominatorX !== 0 && denominatorY !== 0
        ? numerator / Math.sqrt(denominatorX * denominatorY)
        : 0;

    let ssRes = 0;
    let ssTot = 0;

    activeDataset.forEach((p) => {
      const predictedY = slope * p.x + intercept;
      ssRes += Math.pow(p.y - predictedY, 2);
      ssTot += Math.pow(p.y - meanY, 2);
    });

    const r2 = ssTot !== 0 ? Math.max(0, 1 - ssRes / ssTot) : 0;
    const mse = ssRes / n;
    const rmse = Math.sqrt(mse);
    const standardError = n > 2 ? Math.sqrt(ssRes / (n - 2)) : 0;

    return {
      valid: true,
      slope,
      intercept,
      r2,
      r,
      mse,
      rmse,
      standardError,
      meanX,
      meanY,
    };
  }, [activeDataset]);

  const predictedValue = useMemo(() => {
    if (!regressionMetrics.valid) return 0;
    const raw = regressionMetrics.slope * inferenceInputX + regressionMetrics.intercept;
    return parseFloat(raw.toFixed(2));
  }, [regressionMetrics, inferenceInputX]);

  const confidenceMargin = useMemo(() => {
    return parseFloat((1.96 * regressionMetrics.standardError).toFixed(2));
  }, [regressionMetrics]);

  const selectedRecord = useMemo(
    () => activeDataset.find((p) => p.id === selectedRecordId) || null,
    [activeDataset, selectedRecordId]
  );

  const SVG_WIDTH = 680;
  const SVG_HEIGHT = 360;
  const PADDING = { top: 30, right: 30, bottom: 50, left: 60 };

  const plotWidth = SVG_WIDTH - PADDING.left - PADDING.right;
  const plotHeight = SVG_HEIGHT - PADDING.top - PADDING.bottom;

  const scaleX = (x: number) => {
    const { xMin, xMax } = taskConfig;
    const span = Math.max(1e-6, xMax - xMin);
    const clamped = Math.max(xMin, Math.min(xMax, x));
    return PADDING.left + ((clamped - xMin) / span) * plotWidth;
  };

  const scaleY = (y: number) => {
    const { yMin, yMax } = taskConfig;
    const span = Math.max(1e-6, yMax - yMin);
    const clamped = Math.max(yMin, Math.min(yMax, y));
    return SVG_HEIGHT - PADDING.bottom - ((clamped - yMin) / span) * plotHeight;
  };

  const lineStart = {
    x: scaleX(taskConfig.xMin),
    y: scaleY(regressionMetrics.slope * taskConfig.xMin + regressionMetrics.intercept),
  };
  const lineEnd = {
    x: scaleX(taskConfig.xMax),
    y: scaleY(regressionMetrics.slope * taskConfig.xMax + regressionMetrics.intercept),
  };

  const handleAddPoint = (e: React.FormEvent) => {
    e.preventDefault();
    const xVal = parseFloat(newPointX);
    const yVal = parseFloat(newPointY);

    if (isNaN(xVal) || isNaN(yVal)) {
      onShowToast('Please enter valid numeric values for X and Y.');
      return;
    }

    const newPt: DataPoint = {
      id: `custom_${Date.now()}`,
      name: newPointName.trim() || `What-If Scenario #${customPoints.length + 1}`,
      meta: 'Simulated test coordinate',
      x: xVal,
      y: yVal,
    };

    setCustomPoints((prev) => [...prev, newPt]);
    setNewPointName('');
    setNewPointX('');
    setNewPointY('');
    onShowToast(`Added test point (${xVal}, ${yVal}) and re-fitted OLS regression.`);
  };

  const handleSelectLiveRecord = (id: string) => {
    setSelectedRecordId(id);
    const pt = activeDataset.find((d) => d.id === id);
    if (pt) {
      setInferenceInputX(pt.x);
      setHoveredPoint(pt);
    }
  };

  const handleExportPython = () => {
    const code = `# AuraATS OLS Linear Regression Export
# Task: ${taskConfig.title}
# Live DB Records: ${liveExtraction.liveCount}
# Generated: ${new Date().toISOString()}

import numpy as np
from sklearn.linear_model import LinearRegression

X = np.array([${activeDataset.map((d) => d.x).join(', ')}]).reshape(-1, 1)
y = np.array([${activeDataset.map((d) => d.y).join(', ')}])

model = LinearRegression()
model.fit(X, y)

slope = model.coef_[0]
intercept = model.intercept_
r2_score = model.score(X, y)

print(f"Regression Equation: y = {slope:.4f} * x + {intercept:.4f}")
print(f"R2 Score: {r2_score:.4f}")

pred = model.predict(np.array([[${inferenceInputX}]]))
print(f"Predicted Output for X=${inferenceInputX}: {pred[0]:.2f}")
`;

    const blob = new Blob([code], { type: 'text/x-python' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `auraats_linear_regression_${task}.py`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onShowToast('Python Scikit-Learn script downloaded!');
  };

  const r2StrengthLabel = !regressionMetrics.valid
    ? 'Need ≥2 points'
    : regressionMetrics.r2 >= 0.7
    ? 'Strong Fit'
    : regressionMetrics.r2 >= 0.4
    ? 'Moderate Fit'
    : 'Real Multi-Factor Scatter';

  return (
    <div className="space-y-6 text-slate-800 animate-fade-in">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-950 rounded-3xl p-6 text-white shadow-xl relative overflow-hidden border border-slate-800">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-indigo-500/20 text-indigo-300 border border-indigo-500/40 font-mono">
                Closed-Form OLS Statistical Model
              </span>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold font-mono border flex items-center gap-1 ${
                  liveExtraction.hasSufficientLive
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                    : 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                }`}
              >
                <Database className="w-3 h-3" />
                {`${liveExtraction.liveCount} LIVE DB RECORDS MATCHED`}
              </span>
            </div>
            <h2 className="text-2xl font-extrabold tracking-tight flex items-center gap-2.5">
              <Sigma className="w-6 h-6 text-indigo-400" />
              <span>Linear Regression Predictive Analytics Lab</span>
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 max-w-3xl leading-relaxed">
              <strong className="text-white">Question Answered:</strong> {taskConfig.question}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {onRefreshData && (
              <button
                type="button"
                onClick={() => onRefreshData()}
                disabled={isRefreshingData}
                className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-bold rounded-xl flex items-center gap-1.5 transition"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isRefreshingData ? 'animate-spin text-emerald-400' : 'text-emerald-400'}`} />
                <span>{isRefreshingData ? 'Syncing DB...' : 'Sync DB Records'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleExportPython}
              disabled={!regressionMetrics.valid}
              className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-bold rounded-xl shadow-lg flex items-center gap-1.5 transition"
            >
              <Code2 className="w-4 h-4" />
              <span>Export Scikit-Learn</span>
            </button>
            {customPoints.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setCustomPoints([]);
                  onShowToast('Custom scenario points cleared.');
                }}
                className="px-3.5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold rounded-xl flex items-center gap-1.5 transition"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Clear Test Points ({customPoints.length})</span>
              </button>
            )}
          </div>
        </div>

        {/* Task Switcher */}
        <div className="mt-6 pt-5 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-slate-400 font-medium mr-1">Analyze Relationship:</span>
            <button
              type="button"
              onClick={() => setTask('ats_vs_match')}
              className={`px-3 py-1.5 rounded-xl font-bold transition flex items-center gap-1.5 ${
                task === 'ats_vs_match'
                  ? 'bg-indigo-600 text-white shadow-lg'
                  : 'bg-slate-800/80 text-slate-400 hover:text-slate-200'
              }`}
            >
              <Target className="w-3.5 h-3.5" />
              <span>ATS Health → Match %</span>
            </button>
            <button
              type="button"
              onClick={() => setTask('skills_vs_match')}
              className={`px-3 py-1.5 rounded-xl font-bold transition flex items-center gap-1.5 ${
                task === 'skills_vs_match'
                  ? 'bg-indigo-600 text-white shadow-lg'
                  : 'bg-slate-800/80 text-slate-400 hover:text-slate-200'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Skill Count → Match %</span>
            </button>
            <button
              type="button"
              onClick={() => setTask('match_vs_interview')}
              className={`px-3 py-1.5 rounded-xl font-bold transition flex items-center gap-1.5 ${
                task === 'match_vs_interview'
                  ? 'bg-indigo-600 text-white shadow-lg'
                  : 'bg-slate-800/80 text-slate-400 hover:text-slate-200'
              }`}
            >
              <Activity className="w-3.5 h-3.5" />
              <span>Match % → Funnel Stage</span>
            </button>
            <button
              type="button"
              onClick={() => setTask('exp_vs_salary')}
              className={`px-3 py-1.5 rounded-xl font-bold transition flex items-center gap-1.5 ${
                task === 'exp_vs_salary'
                  ? 'bg-indigo-600 text-white shadow-lg'
                  : 'bg-slate-800/80 text-slate-400 hover:text-slate-200'
              }`}
            >
              <TrendingUp className="w-3.5 h-3.5" />
              <span>Experience → Salary</span>
            </button>
          </div>

          {!liveExtraction.hasSufficientLive && (
            <label className="flex items-center gap-2 bg-amber-500/10 border border-amber-500/30 px-3 py-1.5 rounded-xl cursor-pointer text-amber-200">
              <input
                type="checkbox"
                checked={includeCalibrationFallback}
                onChange={(e) => setIncludeCalibrationFallback(e.target.checked)}
                className="rounded accent-amber-400"
              />
              <span className="font-semibold">Include Reference Baseline (N &lt; 2 live)</span>
            </label>
          )}
        </div>
      </div>

      {/* Warning Notice if < 2 live records and user hasn't enabled calibration baseline */}
      {!liveExtraction.hasSufficientLive && !includeCalibrationFallback && (
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-start gap-2.5 text-amber-900">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <strong className="block font-bold">Only {liveExtraction.liveCount} Live Record Found for "{taskConfig.title}"</strong>
              <span className="text-amber-800">{taskConfig.emptyHint}</span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIncludeCalibrationFallback(true)}
            className="px-3.5 py-2 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl shrink-0 transition"
          >
            Load Reference Samples to Preview OLS
          </button>
        </div>
      )}

      {/* Model Math & OLS Summary KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-sm space-y-1">
          <div className="text-xs text-slate-500 font-medium">Fitted OLS Equation</div>
          <div className="text-sm sm:text-base font-mono font-extrabold text-indigo-700 truncate">
            {regressionMetrics.valid
              ? `ŷ = ${regressionMetrics.slope.toFixed(2)}x ${regressionMetrics.intercept >= 0 ? '+' : '-'} ${Math.abs(regressionMetrics.intercept).toFixed(2)}`
              : 'Need ≥ 2 points'}
          </div>
          <div className="text-[11px] text-slate-400">
            Slope m={regressionMetrics.slope.toFixed(3)}, Intercept b={regressionMetrics.intercept.toFixed(2)}
          </div>
        </div>

        <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-sm space-y-1">
          <div className="text-xs text-slate-500 font-medium">R² Fit Strength</div>
          <div className="text-xl sm:text-2xl font-mono font-black text-emerald-600">
            {(regressionMetrics.r2 * 100).toFixed(1)}%
          </div>
          <div className="text-[11px] text-slate-400">Pearson r = {regressionMetrics.r.toFixed(3)} ({r2StrengthLabel})</div>
        </div>

        <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-sm space-y-1">
          <div className="text-xs text-slate-500 font-medium">Prediction Error (RMSE)</div>
          <div className="text-xl sm:text-2xl font-mono font-black text-slate-900">
            ±{regressionMetrics.rmse.toFixed(2)} <span className="text-xs font-normal text-slate-500">{taskConfig.yUnit}</span>
          </div>
          <div className="text-[11px] text-slate-400">MSE = {regressionMetrics.mse.toFixed(2)}</div>
        </div>

        <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-sm space-y-1">
          <div className="text-xs text-slate-500 font-medium">Active Sample Size (N)</div>
          <div className="text-xl sm:text-2xl font-mono font-black text-purple-600">
            {activeDataset.length} Records
          </div>
          <div className="text-[11px] text-slate-400">
            {liveExtraction.liveCount} Live DB + {customPoints.length} Test{includeCalibrationFallback && !liveExtraction.hasSufficientLive ? ' + Baseline' : ''}
          </div>
        </div>
      </div>

      {/* Main Grid: Scatter Plot & Interactive Inference Playground */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <BarChart2 className="w-5 h-5 text-indigo-600" />
                  <span>{taskConfig.title}</span>
                </h3>
                <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500 mt-1">
                  <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-blue-600 inline-block" /> Live DB Record</span>
                  <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block" /> Custom Scenario</span>
                  <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" /> Predicted Query (ŷ)</span>
                </div>
              </div>

              <div className="flex items-center gap-3 text-xs shrink-0">
                <label className="flex items-center gap-1.5 cursor-pointer text-slate-600 font-medium">
                  <input
                    type="checkbox"
                    checked={showResiduals}
                    onChange={(e) => setShowResiduals(e.target.checked)}
                    className="rounded text-indigo-600 focus:ring-indigo-500"
                  />
                  <span>Residuals</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer text-slate-600 font-medium">
                  <input
                    type="checkbox"
                    checked={showConfidenceBands}
                    onChange={(e) => setShowConfidenceBands(e.target.checked)}
                    className="rounded text-indigo-600 focus:ring-indigo-500"
                  />
                  <span>95% CI Band</span>
                </label>
              </div>
            </div>

            <div className="relative w-full overflow-x-auto">
              <svg
                viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
                className="w-full h-auto bg-slate-50/70 rounded-xl border border-slate-200 select-none"
              >
                {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
                  const yVal = taskConfig.yMin + ratio * (taskConfig.yMax - taskConfig.yMin);
                  const yPos = scaleY(yVal);
                  return (
                    <g key={`y_${ratio}`}>
                      <line
                        x1={PADDING.left}
                        y1={yPos}
                        x2={SVG_WIDTH - PADDING.right}
                        y2={yPos}
                        stroke="#e2e8f0"
                        strokeDasharray="4 4"
                      />
                      <text
                        x={PADDING.left - 8}
                        y={yPos + 4}
                        textAnchor="end"
                        className="text-[10px] font-mono fill-slate-400"
                      >
                        {Math.round(yVal)}
                      </text>
                    </g>
                  );
                })}

                {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
                  const xVal = taskConfig.xMin + ratio * (taskConfig.xMax - taskConfig.xMin);
                  const xPos = scaleX(xVal);
                  return (
                    <g key={`x_${ratio}`}>
                      <line
                        x1={xPos}
                        y1={PADDING.top}
                        x2={xPos}
                        y2={SVG_HEIGHT - PADDING.bottom}
                        stroke="#e2e8f0"
                        strokeDasharray="4 4"
                      />
                      <text
                        x={xPos}
                        y={SVG_HEIGHT - PADDING.bottom + 18}
                        textAnchor="middle"
                        className="text-[10px] font-mono fill-slate-400"
                      >
                        {xVal.toFixed(0)}
                      </text>
                    </g>
                  );
                })}

                {regressionMetrics.valid && showConfidenceBands && (
                  <polygon
                    points={`
                      ${lineStart.x},${scaleY(regressionMetrics.slope * taskConfig.xMin + regressionMetrics.intercept - confidenceMargin)}
                      ${lineEnd.x},${scaleY(regressionMetrics.slope * taskConfig.xMax + regressionMetrics.intercept - confidenceMargin)}
                      ${lineEnd.x},${scaleY(regressionMetrics.slope * taskConfig.xMax + regressionMetrics.intercept + confidenceMargin)}
                      ${lineStart.x},${scaleY(regressionMetrics.slope * taskConfig.xMin + regressionMetrics.intercept + confidenceMargin)}
                    `}
                    fill="#6366f1"
                    fillOpacity="0.08"
                  />
                )}

                {regressionMetrics.valid &&
                  showResiduals &&
                  activeDataset.map((pt) => {
                    const predY = regressionMetrics.slope * pt.x + regressionMetrics.intercept;
                    const px = scaleX(pt.x);
                    const pyActual = scaleY(pt.y);
                    const pyPredicted = scaleY(predY);
                    return (
                      <line
                        key={`res_${pt.id}`}
                        x1={px}
                        y1={pyActual}
                        x2={px}
                        y2={pyPredicted}
                        stroke="#f43f5e"
                        strokeWidth="1.2"
                        strokeDasharray="2 2"
                        opacity="0.65"
                      />
                    );
                  })}

                {regressionMetrics.valid && (
                  <>
                    <line
                      x1={lineStart.x}
                      y1={lineStart.y}
                      x2={lineEnd.x}
                      y2={lineEnd.y}
                      stroke="#4f46e5"
                      strokeWidth="3"
                      strokeLinecap="round"
                    />
                    <circle
                      cx={scaleX(inferenceInputX)}
                      cy={scaleY(predictedValue)}
                      r="7"
                      fill="#10b981"
                      stroke="#ffffff"
                      strokeWidth="2.5"
                    />
                  </>
                )}

                {activeDataset.map((pt) => {
                  const cx = scaleX(pt.x);
                  const cy = scaleY(pt.y);
                  const isHighlighted = hoveredPoint?.id === pt.id || selectedRecordId === pt.id;
                  return (
                    <g key={pt.id} className="cursor-pointer">
                      <circle
                        cx={cx}
                        cy={cy}
                        r={isHighlighted ? '8' : '5.5'}
                        fill={pt.id.startsWith('custom') ? '#f59e0b' : pt.isLive ? '#2563eb' : '#64748b'}
                        stroke={isHighlighted ? '#0f172a' : '#ffffff'}
                        strokeWidth={isHighlighted ? '2.5' : '2'}
                        onMouseEnter={() => setHoveredPoint(pt)}
                        onMouseLeave={() => setHoveredPoint(null)}
                        onClick={() => handleSelectLiveRecord(pt.id)}
                        className="transition-all duration-150"
                      />
                    </g>
                  );
                })}

                <text
                  x={SVG_WIDTH / 2}
                  y={SVG_HEIGHT - 12}
                  textAnchor="middle"
                  className="text-xs font-bold fill-slate-600 font-sans"
                >
                  {taskConfig.xLabel} ({taskConfig.xUnit})
                </text>

                <text
                  x={-SVG_HEIGHT / 2}
                  y={18}
                  transform="rotate(-90)"
                  textAnchor="middle"
                  className="text-xs font-bold fill-slate-600 font-sans"
                >
                  {taskConfig.yLabel}
                </text>
              </svg>
            </div>

            {hoveredPoint ? (
              <div className="p-3 bg-slate-900 text-white rounded-xl text-xs flex flex-wrap items-center justify-between gap-2 shadow">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`w-2.5 h-2.5 rounded-full ${hoveredPoint.isLive ? 'bg-blue-400' : 'bg-amber-400'}`} />
                  <span className="font-bold">{hoveredPoint.name}</span>
                  {hoveredPoint.meta && <span className="text-slate-400 text-[11px]">({hoveredPoint.meta})</span>}
                  <span className="text-slate-500">|</span>
                  <span>X: <strong>{hoveredPoint.x} {taskConfig.xUnit}</strong></span>
                  <span>•</span>
                  <span>Actual Y: <strong>{hoveredPoint.y} {taskConfig.yUnit}</strong></span>
                </div>
                {regressionMetrics.valid && (
                  <div className="font-mono text-emerald-400">
                    ŷ Pred: {(regressionMetrics.slope * hoveredPoint.x + regressionMetrics.intercept).toFixed(1)} (Residual:{' '}
                    {(hoveredPoint.y - (regressionMetrics.slope * hoveredPoint.x + regressionMetrics.intercept)) >= 0 ? '+' : ''}
                    {(hoveredPoint.y - (regressionMetrics.slope * hoveredPoint.x + regressionMetrics.intercept)).toFixed(1)})
                  </div>
                )}
              </div>
            ) : (
              <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-[11px] text-slate-500 text-center flex items-center justify-center gap-1.5">
                <Info className="w-3.5 h-3.5 text-slate-400" />
                <span>Hover or click any point on the chart (or row in the DB Inspector below) to compare Actual Y vs. Predicted ŷ.</span>
              </div>
            )}
          </div>
        </div>

        {/* Right Col: Predictor & What-If Input */}
        <div className="space-y-4">
          <div className="bg-gradient-to-b from-white to-indigo-50/40 rounded-2xl border border-indigo-200 p-5 shadow-sm space-y-4">
            <div className="border-b border-indigo-100 pb-3">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Calculator className="w-5 h-5 text-indigo-600" />
                <span>Candidate / What-If Predictor</span>
              </h3>
              <p className="text-xs text-slate-500">
                Pick a real database record or drag the slider to evaluate ŷ = mx + b.
              </p>
            </div>

            {activeDataset.length > 0 && (
              <div className="space-y-1">
                <label className="block text-[11px] font-bold text-slate-700">Inspect Real DB Record:</label>
                <select
                  value={selectedRecordId}
                  onChange={(e) => handleSelectLiveRecord(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-indigo-200 bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="">-- Choose a real record ({activeDataset.length}) --</option>
                  {activeDataset.map((pt) => (
                    <option key={pt.id} value={pt.id}>
                      {pt.name} (X={pt.x}, Y={pt.y})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="space-y-2">
              <div className="flex justify-between items-center text-xs">
                <span className="font-bold text-slate-700">{taskConfig.xLabel}:</span>
                <span className="font-mono font-black text-base text-indigo-700 bg-indigo-100 px-2 py-0.5 rounded-lg">
                  {inferenceInputX} {taskConfig.xUnit}
                </span>
              </div>
              <input
                type="range"
                min={taskConfig.inferenceMin}
                max={taskConfig.inferenceMax}
                step={taskConfig.inferenceStep}
                value={inferenceInputX}
                onChange={(e) => {
                  setSelectedRecordId('');
                  setInferenceInputX(parseFloat(e.target.value));
                }}
                className="w-full accent-indigo-600 cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-slate-400 font-mono">
                <span>Min: {taskConfig.inferenceMin}</span>
                <span>Max: {taskConfig.inferenceMax}</span>
              </div>
            </div>

            <div className="p-4 bg-white rounded-xl border border-indigo-100 shadow-sm space-y-2 text-center">
              <div className="text-[11px] uppercase tracking-wider font-bold text-slate-400">
                OLS Predicted Outcome (ŷ)
              </div>
              <div className="text-3xl font-black text-emerald-600 font-mono">
                {regressionMetrics.valid ? `${predictedValue}` : 'N/A'}{' '}
                <span className="text-sm font-bold">{regressionMetrics.valid ? taskConfig.yUnit : ''}</span>
              </div>
              {regressionMetrics.valid && (
                <div className="text-[11px] text-slate-500 font-mono">
                  95% CI: [{(predictedValue - confidenceMargin).toFixed(1)}, {(predictedValue + confidenceMargin).toFixed(1)}]
                </div>
              )}
              {selectedRecord && regressionMetrics.valid && (
                <div className="pt-2 border-t border-slate-100 text-[11px] flex justify-between text-slate-600">
                  <span>Actual DB Value: <strong className="text-slate-900">{selectedRecord.y} {taskConfig.yUnit}</strong></span>
                  <span className="font-mono font-bold text-indigo-700">
                    Err: {(selectedRecord.y - predictedValue >= 0 ? '+' : '')}{(selectedRecord.y - predictedValue).toFixed(1)}
                  </span>
                </div>
              )}
            </div>

            <div className="p-3 bg-indigo-50/80 rounded-xl text-xs text-indigo-900 space-y-1">
              <div className="font-bold flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                <span>Plain-English Interpretation</span>
              </div>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                {regressionMetrics.valid
                  ? `Across ${activeDataset.length} observations, every +1 ${taskConfig.xUnit} change shifts the expected target by ${regressionMetrics.slope >= 0 ? '+' : ''}${regressionMetrics.slope.toFixed(2)} ${taskConfig.yUnit} (explaining ${(regressionMetrics.r2 * 100).toFixed(0)}% of variance).`
                  : 'Add or load at least 2 numeric records to fit slope and variance explained.'}
              </p>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
            <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
              <Plus className="w-4 h-4 text-emerald-600" />
              <span>Add Hypothetical Point (Re-Fit OLS)</span>
            </h4>

            <form onSubmit={handleAddPoint} className="space-y-2.5 text-xs">
              <div>
                <label className="block text-slate-500 text-[11px] mb-1">Label / Observation Name</label>
                <input
                  type="text"
                  placeholder="e.g. Target Senior Hire"
                  value={newPointName}
                  onChange={(e) => setNewPointName(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-slate-500 text-[11px] mb-1">Feature X ({taskConfig.xUnit})</label>
                  <input
                    type="number"
                    step="any"
                    placeholder="e.g. 85"
                    value={newPointX}
                    onChange={(e) => setNewPointX(e.target.value)}
                    required
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 text-[11px] mb-1">Target Y ({taskConfig.yUnit})</label>
                  <input
                    type="number"
                    step="any"
                    placeholder="e.g. 90"
                    value={newPointY}
                    onChange={(e) => setNewPointY(e.target.value)}
                    required
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-xs font-mono"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-lg transition shadow flex items-center justify-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5 text-emerald-400" />
                <span>Add Point &amp; Recompute OLS</span>
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* Live Dataset Records Inspector Table */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <TableIcon className="w-5 h-5 text-indigo-600" />
              <span>Live Database Observations &amp; OLS Residuals ({activeDataset.length})</span>
            </h3>
            <p className="text-xs text-slate-500">
              Every exact record plotted above — click any row to inspect its prediction vs. actual outcome.
            </p>
          </div>
        </div>

        {activeDataset.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-500 bg-slate-50 rounded-xl border border-slate-200">
            No data points currently active for this regression view.
          </div>
        ) : (
          <div className="overflow-x-auto border border-slate-200 rounded-xl max-h-80 overflow-y-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase tracking-wider text-slate-600">
                <tr>
                  <th className="p-3">Record / Entity</th>
                  <th className="p-3">Source</th>
                  <th className="p-3 text-right">Input X ({taskConfig.xUnit})</th>
                  <th className="p-3 text-right">Actual Y ({taskConfig.yUnit})</th>
                  <th className="p-3 text-right">Predicted ŷ</th>
                  <th className="p-3 text-right">Residual (Y - ŷ)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {activeDataset.map((pt) => {
                  const pred = regressionMetrics.valid
                    ? regressionMetrics.slope * pt.x + regressionMetrics.intercept
                    : pt.y;
                  const err = pt.y - pred;
                  const isSel = selectedRecordId === pt.id;
                  return (
                    <tr
                      key={pt.id}
                      onClick={() => handleSelectLiveRecord(pt.id)}
                      className={`cursor-pointer transition ${
                        isSel ? 'bg-indigo-50/90' : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="p-3">
                        <div className="font-bold text-slate-900">{pt.name}</div>
                        {pt.meta && <div className="text-[10px] text-slate-500">{pt.meta}</div>}
                      </td>
                      <td className="p-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                            pt.isLive
                              ? 'bg-blue-50 text-blue-700 border-blue-200'
                              : pt.id.startsWith('custom')
                              ? 'bg-amber-50 text-amber-700 border-amber-200'
                              : 'bg-slate-100 text-slate-600 border-slate-200'
                          }`}
                        >
                          {pt.isLive ? 'Live DB' : pt.id.startsWith('custom') ? 'Custom' : 'Baseline'}
                        </span>
                      </td>
                      <td className="p-3 text-right font-mono font-bold text-slate-800">{pt.x}</td>
                      <td className="p-3 text-right font-mono font-bold text-slate-900">{pt.y}</td>
                      <td className="p-3 text-right font-mono text-indigo-700 font-bold">
                        {regressionMetrics.valid ? pred.toFixed(1) : '—'}
                      </td>
                      <td
                        className={`p-3 text-right font-mono font-bold ${
                          Math.abs(err) <= 5
                            ? 'text-emerald-600'
                            : err > 0
                            ? 'text-blue-600'
                            : 'text-rose-600'
                        }`}
                      >
                        {regressionMetrics.valid ? `${err >= 0 ? '+' : ''}${err.toFixed(1)}` : '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
