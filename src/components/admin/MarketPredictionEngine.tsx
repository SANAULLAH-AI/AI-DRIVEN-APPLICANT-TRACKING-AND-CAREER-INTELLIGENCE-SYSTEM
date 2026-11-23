import React, { useState, useMemo } from 'react';
import { Job, CandidatePoolItem, JobApplication } from '../../types';
import { calculateCandidateMatchScore } from '../../utils/matchingEngine';
import {
  TrendingUp,
  LineChart,
  DollarSign,
  Calendar,
  Sparkles,
  Target,
  ArrowUpRight,
  Sliders,
  Download,
  RefreshCw,
  Clock,
  Briefcase,
  Users,
  Database,
  ShieldCheck,
  AlertTriangle,
  Info
} from 'lucide-react';

interface MarketPredictionEngineProps {
  jobs: Job[];
  candidates: CandidatePoolItem[];
  applications?: JobApplication[];
  minMatchThreshold?: number;
  onRefreshData?: () => Promise<void> | void;
  isRefreshingData?: boolean;
  onShowToast: (msg: string) => void;
}

type HorizonPeriod = '3m' | '6m' | '12m';
type MarketScenario = 'rapid_growth' | 'baseline' | 'conservative';

interface DomainTrend {
  id: string;
  name: string;
  currentRequisitions: number;
  applicationsCount: number;
  qualifiedCandidatePct: number;
  avgMatchScore: number;
  projectedGrowthPct: number;
  demandVelocity: 'High Activity' | 'Steady' | 'Niche';
  avgSalary: string;
  projectedSalary: string;
  topSkills: string[];
  talentShortageIndex: number;
}

interface SkillMomentum {
  skill: string;
  category: string;
  demandJobsCount: number;
  supplyCandidatesCount: number;
  currentDemandPct: number;
  candidateSupplyPct: number;
  projectedDemandPct: number;
  supplyGapPct: number;
  status: 'Critical Shortage' | 'High Demand' | 'Balanced Supply' | 'Low Demand';
}

function parseSalaryMidK(salaryRange?: string): number | null {
  if (!salaryRange || typeof salaryRange !== 'string') return null;
  const nums: number[] = [];
  const regex = /(\d+(?:,\d{3})*(?:\.\d+)?)\s*(k)?/gi;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(salaryRange)) !== null) {
    let val = parseFloat(match[1].replace(/,/g, ''));
    if (isNaN(val)) continue;
    if (!match[2] && val >= 10000) val = val / 1000;
    if (val >= 15 && val <= 800) nums.push(val);
  }
  if (nums.length === 0) return null;
  return nums.reduce((a, b) => a + b, 0) / nums.length;
}

function getCandidateSkillSet(c: any): Set<string> {
  const s = new Set<string>();
  const addAll = (arr?: string[]) => {
    if (!Array.isArray(arr)) return;
    arr.forEach((item) => {
      if (typeof item === 'string' && item.trim()) s.add(item.trim().toLowerCase());
    });
  };
  addAll(c?.skills);
  addAll(c?.studentProfile?.skills);
  addAll(c?.resume?.extractedSkills?.technical);
  addAll(c?.resume?.extractedSkills?.tools);
  return s;
}

function getCandidateExperience(c: any): number {
  const raw = c?.totalExperienceYears ?? c?.experienceYears ?? c?.studentProfile?.experienceYears;
  const n = Number(raw);
  return !isNaN(n) && n >= 0 ? n : 0;
}

export const MarketPredictionEngine: React.FC<MarketPredictionEngineProps> = ({
  jobs,
  candidates,
  applications = [],
  minMatchThreshold = 80,
  onRefreshData,
  isRefreshingData = false,
  onShowToast,
}) => {
  const [horizon, setHorizon] = useState<HorizonPeriod>('6m');
  const [scenario, setScenario] = useState<MarketScenario>('baseline');
  const [simThreshold, setSimThreshold] = useState<number>(minMatchThreshold);
  const [isSimulating, setIsSimulating] = useState(false);

  // Sync threshold default if admin policy updates and user hasn't dragged away
  React.useEffect(() => {
    setSimThreshold(minMatchThreshold);
  }, [minMatchThreshold]);

  const scenarioMultiplier = useMemo(() => {
    switch (scenario) {
      case 'rapid_growth':
        return 1.25;
      case 'conservative':
        return 0.82;
      default:
        return 1.0;
    }
  }, [scenario]);

  const horizonMonths = useMemo(() => {
    switch (horizon) {
      case '3m':
        return 3;
      case '12m':
        return 12;
      default:
        return 6;
    }
  }, [horizon]);

  // Real Platform Grounding Stats across ALL live jobs, candidates & applications
  const platformStats = useMemo(() => {
    const allJobs = jobs || [];
    const activeJobs = allJobs.filter((j) => j.status !== 'Closed');
    const poolJobs = activeJobs.length > 0 ? activeJobs : allJobs;

    // Deduplicate candidate pool by email or id so counts stay accurate
    const candMap = new Map<string, CandidatePoolItem>();
    (candidates || []).forEach((c: any) => {
      if (!c) return;
      const email = String(c.email || '').trim().toLowerCase();
      const key =
        email && email !== 'not detected' && email !== 'candidate@example.com' && !email.endsWith('@auraats.internal')
          ? `email:${email}`
          : `id:${c.id || Math.random()}`;
      if (!candMap.has(key)) candMap.set(key, c);
    });
    const candPool = Array.from(candMap.values());

    const liveApps = applications || [];
    const totalJobs = allJobs.length;
    const activeJobsCount = activeJobs.length;
    const totalCandidates = candPool.length;
    const openToWorkCount = candPool.filter(
      (c: any) => (c.workStatus || c.studentProfile?.workStatus) !== 'already_working'
    ).length;

    const jobSkillMap: Record<string, { display: string; count: number }> = {};
    const candSkillMap: Record<string, number> = {};

    poolJobs.forEach((j) => {
      const seenInJob = new Set<string>();
      [...(j.requiredSkills || []), ...(j.niceToHaveSkills || [])].forEach((sk) => {
        const clean = (sk || '').trim();
        const key = clean.toLowerCase();
        if (!key || seenInJob.has(key)) return;
        seenInJob.add(key);
        if (!jobSkillMap[key]) jobSkillMap[key] = { display: clean, count: 0 };
        jobSkillMap[key].count += 1;
      });
    });

    let totalExp = 0;
    candPool.forEach((c) => {
      totalExp += getCandidateExperience(c);
      const cSkills = getCandidateSkillSet(c);
      cSkills.forEach((key) => {
        candSkillMap[key] = (candSkillMap[key] || 0) + 1;
      });
    });

    // Evaluate 100% of active (candidate, job) pairs (no artificial .slice truncation)
    let pairCount = 0;
    let sumScore = 0;
    let passingPairsCount = 0;
    let candidatesWithAtLeastOneMatch = 0;

    if (poolJobs.length > 0 && candPool.length > 0) {
      candPool.forEach((c) => {
        let bestForCandidate = 0;
        poolJobs.forEach((j) => {
          const score = calculateCandidateMatchScore(c, j);
          sumScore += score;
          pairCount += 1;
          if (score >= simThreshold) passingPairsCount += 1;
          if (score > bestForCandidate) bestForCandidate = score;
        });
        if (bestForCandidate >= simThreshold) candidatesWithAtLeastOneMatch += 1;
      });
    }

    const avgReadiness = pairCount > 0 ? Math.round(sumScore / pairCount) : 0;
    const pairPassRatePct = pairCount > 0 ? Math.round((passingPairsCount / pairCount) * 100) : 0;
    const qualifiedCandidateRatePct =
      totalCandidates > 0 ? Math.round((candidatesWithAtLeastOneMatch / totalCandidates) * 100) : 0;
    const avgExpYears = totalCandidates > 0 ? Number((totalExp / totalCandidates).toFixed(1)) : 0;

    const shortlistedOrInterview = liveApps.filter((a) =>
      ['Shortlisted', 'Interview Scheduled', 'Offered'].includes(a.status)
    ).length;

    return {
      totalJobs,
      activeJobsCount,
      totalCandidates,
      openToWorkCount,
      totalApplications: liveApps.length,
      shortlistedOrInterview,
      jobSkillMap,
      candSkillMap,
      avgReadiness,
      pairCount,
      passingPairsCount,
      pairPassRatePct,
      candidatesWithAtLeastOneMatch,
      qualifiedCandidateRatePct,
      avgExpYears,
      poolJobs,
      candPool,
    };
  }, [jobs, candidates, applications, simThreshold]);

  // Real Skill Demand vs Candidate Supply Matrix (Top 10 required skills)
  const skillMomentumList: SkillMomentum[] = useMemo(() => {
    const mult = (horizonMonths / 6) * scenarioMultiplier;
    const { poolJobs, totalCandidates, jobSkillMap, candSkillMap } = platformStats;
    const denomJobs = Math.max(1, poolJobs.length);
    const denomCands = Math.max(1, totalCandidates);

    const sortedSkills = Object.entries(jobSkillMap)
      .sort((a, b) => b[1].count - a[1].count)
      .slice(0, 10);

    if (sortedSkills.length === 0) {
      return [];
    }

    return sortedSkills.map(([key, info]) => {
      const demandJobsCount = info.count;
      const supplyCandidatesCount = candSkillMap[key] || 0;
      const currentDemandPct = Math.round((demandJobsCount / denomJobs) * 100);
      const candidateSupplyPct = totalCandidates > 0 ? Math.round((supplyCandidatesCount / denomCands) * 100) : 0;
      const supplyGapPct = currentDemandPct - candidateSupplyPct;
      const projectedDemandPct = Math.min(100, Math.max(5, Math.round(currentDemandPct * (1 + 0.14 * mult))));

      let status: SkillMomentum['status'] = 'Balanced Supply';
      if (supplyGapPct >= 25) status = 'Critical Shortage';
      else if (currentDemandPct >= 40 && supplyGapPct > 0) status = 'High Demand';
      else if (currentDemandPct < 20) status = 'Low Demand';

      const lower = key;
      const category =
        /(python|pytorch|tensorflow|ml|ai|nlp|langchain|vector|rag|llm)/i.test(lower)
          ? 'AI / ML'
          : /(docker|kubernetes|aws|azure|gcp|ci\/cd|terraform|linux)/i.test(lower)
          ? 'Cloud / DevOps'
          : /(react|next|typescript|javascript|tailwind|vue|angular)/i.test(lower)
          ? 'Frontend / TypeScript'
          : 'Backend / Data';

      return {
        skill: info.display,
        category,
        demandJobsCount,
        supplyCandidatesCount,
        currentDemandPct,
        candidateSupplyPct,
        projectedDemandPct,
        supplyGapPct,
        status,
      };
    });
  }, [platformStats, horizonMonths, scenarioMultiplier]);

  const topBottleneckSkill = useMemo(() => {
    if (skillMomentumList.length === 0) return null;
    return [...skillMomentumList].sort((a, b) => b.supplyGapPct - a.supplyGapPct)[0];
  }, [skillMomentumList]);

  // Dynamic Domain Classification grounded in real jobs + real applications + real Match Guard pass rates
  const domainTrends: DomainTrend[] = useMemo(() => {
    const baseMult = (horizonMonths / 6) * scenarioMultiplier;
    const activeJobs = platformStats.poolJobs;
    const candPool = platformStats.candPool;
    const liveApps = applications || [];

    const categories: { id: string; name: string; matcher: RegExp }[] = [
      { id: 'ai_ml', name: 'AI, Machine Learning & NLP Systems', matcher: /(ai|ml|machine learning|nlp|pytorch|langchain|llm|data scientist|rag)/i },
      { id: 'fullstack', name: 'Full-Stack & Frontend Engineering', matcher: /(full[- ]?stack|react|frontend|typescript|node|next\.js|web)/i },
      { id: 'cloud_devops', name: 'Cloud, DevOps & Platform Engineering', matcher: /(devops|cloud|kubernetes|docker|aws|sre|terraform|ci\/cd)/i },
      { id: 'data_eng', name: 'Data Engineering & Backend APIs', matcher: /(backend|data engineer|sql|postgres|mongodb|kafka|spark|fastapi)/i },
      { id: 'cybersecurity', name: 'Security, Auth & Compliance', matcher: /(security|cyber|soc2|oauth|penetration|zero[- ]trust)/i },
    ];

    const assignedJobIds = new Set<string>();
    const results: DomainTrend[] = [];

    const buildDomain = (id: string, name: string, matchedJobs: Job[]): DomainTrend => {
      const matchedJobIds = new Set(matchedJobs.map((j) => j.id));
      const domainApps = liveApps.filter((a) => matchedJobIds.has(a.jobId));

      const salaries = matchedJobs.map((j) => parseSalaryMidK(j.salaryRange)).filter((v): v is number => v !== null);
      const avgSalNum = salaries.length > 0 ? Math.round(salaries.reduce((a, b) => a + b, 0) / salaries.length) : null;

      const skillFreq: Record<string, number> = {};
      matchedJobs.forEach((j) => {
        (j.requiredSkills || []).forEach((s) => {
          skillFreq[s] = (skillFreq[s] || 0) + 1;
        });
      });

      const topSkills = Object.entries(skillFreq)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 6)
        .map(([sk]) => sk);

      let scoreSum = 0;
      let pairTotal = 0;
      let qualifiedCandidates = 0;

      if (candPool.length > 0 && matchedJobs.length > 0) {
        candPool.forEach((c) => {
          let bestInDomain = 0;
          matchedJobs.forEach((j) => {
            const sc = calculateCandidateMatchScore(c, j);
            scoreSum += sc;
            pairTotal += 1;
            if (sc > bestInDomain) bestInDomain = sc;
          });
          if (bestInDomain >= simThreshold) qualifiedCandidates += 1;
        });
      }

      const qualifiedCandidatePct =
        candPool.length > 0 ? Math.round((qualifiedCandidates / candPool.length) * 100) : 0;
      const avgMatchScore = pairTotal > 0 ? Math.round(scoreSum / pairTotal) : 0;

      // Shortage index: 0..10 derived from unmet qualified pool (1 - qualifiedRatio) weighted by open jobs & applicant load
      const qualifiedRatio = candPool.length > 0 ? qualifiedCandidates / candPool.length : 0;
      const shortageRaw = matchedJobs.length === 0 ? 0 : Math.max(0.5, Math.min(9.9, (1 - qualifiedRatio) * 9.5));

      // Projected growth grounded in requisition share + application velocity in that sector
      const sharePct = activeJobs.length > 0 ? (matchedJobs.length / activeJobs.length) * 100 : 0;
      const appPressureBonus = matchedJobs.length > 0 ? Math.min(18, (domainApps.length / matchedJobs.length) * 4) : 0;
      const projectedGrowthPct = Math.round((sharePct * 0.45 + appPressureBonus + 8) * baseMult);

      const demandVelocity: DomainTrend['demandVelocity'] =
        matchedJobs.length >= 3 || domainApps.length >= 3
          ? 'High Activity'
          : matchedJobs.length >= 1
          ? 'Steady'
          : 'Niche';

      return {
        id,
        name,
        currentRequisitions: matchedJobs.length,
        applicationsCount: domainApps.length,
        qualifiedCandidatePct,
        avgMatchScore,
        projectedGrowthPct,
        demandVelocity,
        avgSalary: avgSalNum !== null ? `$${avgSalNum},000` : 'No Salary Listed',
        projectedSalary: avgSalNum !== null ? `$${Math.round(avgSalNum * (1 + 0.08 * baseMult))},000` : '—',
        topSkills: topSkills.length > 0 ? topSkills : ['No required skills specified'],
        talentShortageIndex: Number(shortageRaw.toFixed(1)),
      };
    };

    categories.forEach((cat) => {
      const matchedJobs = activeJobs.filter((j) => {
        const text = `${j.title} ${j.department} ${(j.requiredSkills || []).join(' ')}`;
        return cat.matcher.test(text);
      });
      if (matchedJobs.length > 0) {
        matchedJobs.forEach((j) => assignedJobIds.add(j.id));
        results.push(buildDomain(cat.id, cat.name, matchedJobs));
      }
    });

    // Catch any real jobs whose department/skills didn't match the 5 predefined regexes
    const otherJobs = activeJobs.filter((j) => !assignedJobIds.has(j.id));
    if (otherJobs.length > 0) {
      results.push(buildDomain('other_sectors', 'General Software & Other Departments', otherJobs));
    }

    return results.sort((a, b) => b.currentRequisitions - a.currentRequisitions || b.applicationsCount - a.applicationsCount);
  }, [platformStats, applications, horizonMonths, scenarioMultiplier, simThreshold]);

  // Real Compensation Matrix bucketed by job.experienceLevel
  const salaryTiers = useMemo(() => {
    const mult = (horizonMonths / 6) * scenarioMultiplier;
    const activeJobs = platformStats.poolJobs;
    const tiers: { label: string; levelMatch: Job['experienceLevel'][] }[] = [
      { label: 'Entry-Level / Junior', levelMatch: ['Entry-level'] },
      { label: 'Mid-Level Engineer', levelMatch: ['Mid-level'] },
      { label: 'Senior Engineer', levelMatch: ['Senior'] },
      { label: 'Lead / Principal', levelMatch: ['Lead'] },
    ];

    return tiers.map((t) => {
      const matchingJobs = activeJobs.filter((j) => t.levelMatch.includes(j.experienceLevel));
      const parsedSalaries = matchingJobs
        .map((j) => parseSalaryMidK(j.salaryRange))
        .filter((v): v is number => v !== null);

      if (parsedSalaries.length === 0) {
        return {
          tier: t.label,
          jobCount: matchingJobs.length,
          hasSalaryData: false,
          currentMedian: 0,
          projectedMedian: 0,
          growthDelta: 'N/A',
          maxObserved: 0,
        };
      }

      const avg = Math.round(parsedSalaries.reduce((a, b) => a + b, 0) / parsedSalaries.length);
      const maxVal = Math.round(Math.max(...parsedSalaries));
      const proj = Math.round(avg * (1 + 0.08 * mult));
      return {
        tier: t.label,
        jobCount: matchingJobs.length,
        hasSalaryData: true,
        currentMedian: avg,
        projectedMedian: proj,
        growthDelta: `+$${Math.max(1, proj - avg)}k`,
        maxObserved: maxVal,
      };
    });
  }, [platformStats.poolJobs, horizonMonths, scenarioMultiplier]);

  const avgShortageIndex = useMemo(() => {
    if (domainTrends.length === 0) return '0.0';
    const avg = domainTrends.reduce((a, b) => a + b.talentShortageIndex, 0) / domainTrends.length;
    return avg.toFixed(1);
  }, [domainTrends]);

  const handleSimulate = async () => {
    setIsSimulating(true);
    if (onRefreshData) {
      await onRefreshData();
    }
    setTimeout(() => {
      setIsSimulating(false);
      onShowToast(
        `Refreshed from DB & recalculated ${horizonMonths}-month forecast at ≥${simThreshold}% Match Guard.`
      );
    }, 250);
  };

  const handleExportReport = () => {
    const reportData = {
      generatedAt: new Date().toISOString(),
      forecastHorizon: `${horizonMonths} Months`,
      macroScenario: scenario,
      simulatedMatchGuardThresholdPct: simThreshold,
      observedPlatformMetrics: {
        totalJobs: platformStats.totalJobs,
        activeJobs: platformStats.activeJobsCount,
        totalUniqueCandidates: platformStats.totalCandidates,
        totalSubmittedApplications: platformStats.totalApplications,
        shortlistedOrInterviewApps: platformStats.shortlistedOrInterview,
        avgCandidateExperienceYears: platformStats.avgExpYears,
        avgCrossPoolMatchReadinessPct: platformStats.avgReadiness,
        qualifiedCandidatesClearingThresholdPct: platformStats.qualifiedCandidateRatePct,
      },
      domainBreakdown: domainTrends,
      skillSupplyDemandMatrix: skillMomentumList,
      compensationByExperienceLevel: salaryTiers,
    };

    const blob = new Blob([JSON.stringify(reportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `AuraATS_Market_Analytics_${horizon}_${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onShowToast('Live Market Analytics & Projection JSON exported.');
  };

  return (
    <div className="space-y-6 text-slate-800 animate-fade-in">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-blue-950 rounded-3xl p-6 text-white shadow-xl relative overflow-hidden border border-slate-800">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-mono flex items-center gap-1">
                <Database className="w-3 h-3" />
                Live DB Grounded ({platformStats.activeJobsCount} Active Jobs • {platformStats.totalCandidates} Candidates • {platformStats.totalApplications} Apps)
              </span>
              <span className="text-slate-400 text-xs">| Supply vs. Demand Analytics</span>
            </div>
            <h2 className="text-2xl font-extrabold tracking-tight flex items-center gap-2.5">
              <TrendingUp className="w-6 h-6 text-emerald-400" />
              <span>Market Prediction &amp; Hiring Capacity Engine</span>
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 max-w-3xl leading-relaxed">
              Evaluates every live job requisition against every candidate profile and submitted application in MongoDB.
              Discover which skills are in critical shortage, how many candidates pass your <strong className="text-white">≥{simThreshold}% Match Guard</strong>,
              and how compensation and hiring pressure scale across {horizonMonths} months.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleSimulate}
              disabled={isSimulating || isRefreshingData}
              className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white text-xs font-bold rounded-xl shadow-lg flex items-center gap-1.5 transition"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSimulating || isRefreshingData ? 'animate-spin text-amber-300' : ''}`} />
              <span>{isSimulating || isRefreshingData ? 'Syncing DB...' : 'Sync DB & Recompute'}</span>
            </button>
            <button
              type="button"
              onClick={handleExportReport}
              className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-bold rounded-xl flex items-center gap-1.5 transition"
            >
              <Download className="w-3.5 h-3.5 text-indigo-400" />
              <span>Export JSON Report</span>
            </button>
          </div>
        </div>

        {/* Model Control Strip */}
        <div className="mt-6 pt-5 border-t border-slate-800/80 grid grid-cols-1 lg:grid-cols-3 gap-4 text-xs items-center">
          <div className="flex flex-wrap items-center gap-2">
            <Calendar className="w-4 h-4 text-indigo-400 shrink-0" />
            <span className="text-slate-400 font-medium">Horizon:</span>
            <div className="flex bg-slate-800/90 rounded-xl p-1 border border-slate-700">
              {(['3m', '6m', '12m'] as HorizonPeriod[]).map((h) => (
                <button
                  key={h}
                  type="button"
                  onClick={() => setHorizon(h)}
                  className={`px-2.5 py-1 rounded-lg font-bold transition ${
                    horizon === h ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {h === '3m' ? '3 Mo' : h === '6m' ? '6 Mo' : '12 Mo'}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Sliders className="w-4 h-4 text-emerald-400 shrink-0" />
            <span className="text-slate-400 font-medium">Market Scenario:</span>
            <div className="flex bg-slate-800/90 rounded-xl p-1 border border-slate-700">
              <button
                type="button"
                onClick={() => setScenario('rapid_growth')}
                className={`px-2.5 py-1 rounded-lg font-bold transition ${
                  scenario === 'rapid_growth' ? 'bg-emerald-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Growth (1.25x)
              </button>
              <button
                type="button"
                onClick={() => setScenario('baseline')}
                className={`px-2.5 py-1 rounded-lg font-bold transition ${
                  scenario === 'baseline' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Baseline (1.0x)
              </button>
              <button
                type="button"
                onClick={() => setScenario('conservative')}
                className={`px-2.5 py-1 rounded-lg font-bold transition ${
                  scenario === 'conservative' ? 'bg-amber-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Slow (0.82x)
              </button>
            </div>
          </div>

          <div className="flex items-center gap-3 bg-slate-800/70 px-3.5 py-2 rounded-xl border border-slate-700/80">
            <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0" />
            <div className="flex-1 min-w-0">
              <div className="flex justify-between text-[11px] mb-0.5">
                <span className="text-slate-300 font-medium">Simulate Match Guard:</span>
                <strong className="font-mono text-amber-300">≥ {simThreshold}%</strong>
              </div>
              <input
                type="range"
                min={50}
                max={95}
                step={5}
                value={simThreshold}
                onChange={(e) => setSimThreshold(Number(e.target.value))}
                className="w-full accent-amber-400 cursor-pointer h-1.5"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Real Platform Grounding Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-sm flex items-center space-x-3">
          <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-xl shrink-0">
            <Briefcase className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs text-slate-500 font-medium">Active Requisitions</div>
            <div className="text-xl font-extrabold text-slate-900">
              {platformStats.activeJobsCount}{' '}
              <span className="text-xs font-medium text-slate-500">/ {platformStats.totalJobs} total</span>
            </div>
          </div>
        </div>

        <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-sm flex items-center space-x-3">
          <div className="p-2.5 bg-emerald-50 text-emerald-600 rounded-xl shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs text-slate-500 font-medium">Qualified Talent Supply</div>
            <div className="text-xl font-extrabold text-slate-900">
              {platformStats.candidatesWithAtLeastOneMatch} / {platformStats.totalCandidates}
              <span className="text-xs font-bold text-emerald-600 ml-1.5">
                ({platformStats.qualifiedCandidateRatePct}%)
              </span>
            </div>
            <div className="text-[10px] text-slate-400">Clear ≥{simThreshold}% on at least 1 active job</div>
          </div>
        </div>

        <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-sm flex items-center space-x-3">
          <div className="p-2.5 bg-purple-50 text-purple-600 rounded-xl shrink-0">
            <Target className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs text-slate-500 font-medium">Submitted Applications</div>
            <div className="text-xl font-extrabold text-purple-600">
              {platformStats.totalApplications}
              <span className="text-xs font-semibold text-slate-500 ml-1.5">
                ({platformStats.shortlistedOrInterview} progressed)
              </span>
            </div>
            <div className="text-[10px] text-slate-400">Shortage Index: {avgShortageIndex} / 10</div>
          </div>
        </div>

        <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-sm flex items-center space-x-3">
          <div className="p-2.5 bg-amber-50 text-amber-600 rounded-xl shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-xs text-slate-500 font-medium">Top Bottleneck Skill Gap</div>
            <div className="text-base font-extrabold text-slate-900 truncate">
              {topBottleneckSkill ? topBottleneckSkill.skill : 'No skill gaps'}
            </div>
            <div className="text-[10px] text-slate-400">
              {topBottleneckSkill
                ? `${topBottleneckSkill.currentDemandPct}% job demand vs ${topBottleneckSkill.candidateSupplyPct}% pool supply`
                : `Avg readiness: ${platformStats.avgReadiness}%`}
            </div>
          </div>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Observed Domain Breakdown & Projection */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <LineChart className="w-5 h-5 text-indigo-600" />
                  <span>Active Sector Demand &amp; Hiring Capacity ({horizonMonths} Months)</span>
                </h3>
                <p className="text-xs text-slate-500">
                  Real open jobs, submitted applications, qualified candidate share (≥{simThreshold}%), and projected demand by domain.
                </p>
              </div>
              <span className="px-2.5 py-1 bg-slate-100 text-slate-700 text-xs font-extrabold rounded-lg border border-slate-200">
                {platformStats.pairCount} Live Pair Evaluations
              </span>
            </div>

            {domainTrends.length === 0 ? (
              <div className="p-8 text-center bg-slate-50 rounded-2xl border border-slate-200 space-y-2">
                <Info className="w-6 h-6 text-slate-400 mx-auto" />
                <div className="text-sm font-bold text-slate-700">No Active Job Postings in Database</div>
                <p className="text-xs text-slate-500">
                  Post at least one job requisition from a Recruiter account to compute sector hiring demand and shortage projections.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {domainTrends.map((domain) => (
                  <div
                    key={domain.id}
                    className="p-4 rounded-xl border border-slate-200 hover:border-indigo-300 hover:shadow-md transition bg-slate-50/50 space-y-3"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-slate-900 text-sm">{domain.name}</span>
                          <span className="px-2 py-0.5 text-[10px] font-extrabold rounded-full bg-indigo-100 text-indigo-700">
                            {domain.demandVelocity}
                          </span>
                          <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-emerald-100 text-emerald-700">
                            {domain.qualifiedCandidatePct}% Pool Qualifies (≥{simThreshold}%)
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                          <span>Active Jobs: <strong className="text-slate-900">{domain.currentRequisitions}</strong></span>
                          <span>•</span>
                          <span>Applications: <strong className="text-slate-900">{domain.applicationsCount}</strong></span>
                          <span>•</span>
                          <span>Avg Match: <strong className="text-indigo-700">{domain.avgMatchScore}%</strong></span>
                          <span>•</span>
                          <span>Avg Salary: <strong className="text-slate-800">{domain.avgSalary}</strong></span>
                          {domain.projectedSalary !== '—' && (
                            <>
                              <span>•</span>
                              <span>Proj ({horizonMonths}m): <strong className="text-emerald-700">{domain.projectedSalary}</strong></span>
                            </>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <div className="text-right">
                          <div className="text-[10px] uppercase font-bold text-slate-400">Supply Gap</div>
                          <div className="text-sm font-extrabold text-amber-600 font-mono">{domain.talentShortageIndex} / 10</div>
                        </div>
                        <div className="text-right pl-3 border-l border-slate-200">
                          <div className="text-[10px] uppercase font-bold text-slate-400">Proj. Demand</div>
                          <div className="text-base font-extrabold text-emerald-600 flex items-center justify-end">
                            <ArrowUpRight className="w-4 h-4" />
                            +{domain.projectedGrowthPct}%
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-indigo-500 to-emerald-500 rounded-full transition-all duration-500"
                        style={{ width: `${Math.min(100, Math.max(6, domain.projectedGrowthPct * 1.4))}%` }}
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      <span className="text-[11px] font-bold text-slate-400 mr-1">Top Required Skills:</span>
                      {domain.topSkills.map((sk) => (
                        <span
                          key={sk}
                          className="px-2 py-0.5 bg-white border border-slate-200 text-slate-700 rounded-md text-[11px] font-medium"
                        >
                          {sk}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Col: Live Skill Demand vs Candidate Supply */}
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
            <div className="border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-purple-600" />
                <span>Skill Demand vs. Candidate Supply</span>
              </h3>
              <p className="text-xs text-slate-500">
                Real job skill frequency compared directly against indexed candidate resumes &amp; profiles.
              </p>
            </div>

            {skillMomentumList.length === 0 ? (
              <div className="p-4 text-xs text-slate-500 bg-slate-50 rounded-xl border border-slate-200">
                No job skill requirements indexed yet. Post active jobs to generate live skill demand rankings.
              </div>
            ) : (
              <div className="space-y-3">
                {skillMomentumList.map((item) => (
                  <div
                    key={item.skill}
                    className="p-3 rounded-xl border border-slate-100 hover:border-slate-300 transition bg-slate-50/40 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-xs font-bold text-slate-900">{item.skill}</div>
                        <div className="text-[10px] text-slate-400">
                          {item.category} • Required in {item.demandJobsCount} job(s), {item.supplyCandidatesCount} candidate(s) have it
                        </div>
                      </div>
                      <span
                        className={`px-2 py-0.5 text-[10px] font-extrabold rounded-full shrink-0 ${
                          item.status === 'Critical Shortage'
                            ? 'bg-rose-100 text-rose-700'
                            : item.status === 'High Demand'
                            ? 'bg-purple-100 text-purple-700'
                            : 'bg-emerald-100 text-emerald-700'
                        }`}
                      >
                        {item.status}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-[10px]">
                      <div>
                        <div className="flex justify-between text-slate-500 mb-0.5">
                          <span>Demand</span>
                          <strong className="text-slate-800">{item.currentDemandPct}%</strong>
                        </div>
                        <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                          <div className="bg-indigo-600 h-1.5 rounded-full" style={{ width: `${item.currentDemandPct}%` }} />
                        </div>
                      </div>
                      <div>
                        <div className="flex justify-between text-slate-500 mb-0.5">
                          <span>Supply</span>
                          <strong className="text-slate-800">{item.candidateSupplyPct}%</strong>
                        </div>
                        <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                          <div className="bg-emerald-500 h-1.5 rounded-full" style={{ width: `${item.candidateSupplyPct}%` }} />
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-[11px] pt-0.5">
                      <span className={`font-mono font-bold ${item.supplyGapPct > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                        Gap: {item.supplyGapPct > 0 ? `+${item.supplyGapPct}% deficit` : `${item.supplyGapPct}% surplus`}
                      </span>
                      <span className="font-bold font-mono text-indigo-700">
                        Proj {horizonMonths}m: {item.projectedDemandPct}%
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Section: Compensation by Experience Level */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <DollarSign className="w-5 h-5 text-emerald-600" />
              <span>Observed Job Compensation &amp; {horizonMonths}-Month Projection</span>
            </h3>
            <p className="text-xs text-slate-500">
              Aggregated directly from posted <code>salaryRange</code> strings on live job requisitions by experience tier.
            </p>
          </div>
          <span className="text-xs font-mono text-slate-500">
            Source: {platformStats.poolJobs.length} Active Job Postings (Avg Pool Exp: {platformStats.avgExpYears} yrs)
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {salaryTiers.map((tier) => (
            <div
              key={tier.tier}
              className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2 hover:border-emerald-300 transition"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-bold text-slate-700">{tier.tier}</div>
                <span className="text-[10px] font-mono text-slate-500">{tier.jobCount} jobs</span>
              </div>
              {tier.hasSalaryData ? (
                <>
                  <div className="flex items-baseline gap-2">
                    <span className="text-2xl font-black text-slate-900 font-mono">${tier.projectedMedian}k</span>
                    <span className="text-xs font-bold text-emerald-600 font-mono">{tier.growthDelta}</span>
                  </div>
                  <div className="pt-2 border-t border-slate-200 text-[11px] text-slate-500 space-y-1">
                    <div className="flex justify-between">
                      <span>Observed Avg:</span>
                      <strong className="text-slate-700">${tier.currentMedian}k / yr</strong>
                    </div>
                    <div className="flex justify-between">
                      <span>Max Posted:</span>
                      <strong className="text-indigo-700">${tier.maxObserved}k / yr</strong>
                    </div>
                  </div>
                </>
              ) : (
                <div className="py-3 text-xs text-slate-400 font-mono">
                  No salary data posted for this tier yet.
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
