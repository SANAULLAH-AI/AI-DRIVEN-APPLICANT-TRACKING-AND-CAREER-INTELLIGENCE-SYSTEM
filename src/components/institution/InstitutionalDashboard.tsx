import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  User,
  Job,
  InstitutionalAggregatedMetric,
  InstitutionalRegionalFilter,
  CurriculumDemandMetric,
  CurriculumSyllabusProposal,
  TalentBookBatch
} from '../../types';
import {
  computeIndustryDemandMetrics,
  generateCurriculumSyllabusProposal
} from '../../utils/curriculumGenerator';
import { SyllabusProposalModal } from './SyllabusProposalModal';
import { EmployerTalentBookModal } from './EmployerTalentBookModal';
import {
  GraduationCap,
  TrendingUp,
  BarChart3,
  Shield,
  Search,
  Users,
  Award,
  BookOpen,
  ArrowUpRight,
  Download,
  Building,
  Target,
  Sparkles,
  RefreshCw,
  Share2,
  Plus,
  Briefcase,
  ChevronRight,
  Flame,
  Copy,
  Check,
  MapPin,
  DollarSign,
  Database,
  CheckCircle2,
  Clock,
  ArrowLeft
} from 'lucide-react';

interface InstitutionalDashboardProps {
  user: User;
  jobs: Job[];
  candidates: any[];
  onShowToast?: (msg: string) => void;
}

interface NormalizedStudent {
  id: string;
  name: string;
  email: string;
  role: string;
  location: string;
  skills: string[];
  atsScore: number;
  workStatus: string;
  rawWorkStatus: 'open_to_work' | 'already_working';
  currentCompany: string;
  experienceYears: number;
  education: string;
  hasResume: boolean;
}

interface InstitutionOverviewPayload {
  jobs: Job[];
  students: any[];
  applications: any[];
  stats?: {
    totalJobs: number;
    activeJobs: number;
    totalStudents: number;
    totalApplications: number;
    totalRecruiters: number;
    openToWorkCount: number;
    placedCount: number;
    avgAtsScore: number;
  };
  dbConnected?: boolean;
  fetchedAt?: string;
}

export const InstitutionalDashboard: React.FC<InstitutionalDashboardProps> = ({
  user,
  jobs,
  candidates,
  onShowToast,
}) => {
  // Navigation tabs
  const [activeTab, setActiveTab] = useState<'curriculum' | 'talentbook' | 'jobs' | 'macro'>('curriculum');

  // Live MongoDB Database Sync State
  const [liveOverview, setLiveOverview] = useState<InstitutionOverviewPayload | null>(null);
  const [isSyncingDb, setIsSyncingDb] = useState<boolean>(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);

  const fetchLiveOverview = useCallback(
    async (silent = true) => {
      setIsSyncingDb(true);
      try {
        const res = await fetch('/api/institution/overview');
        const data = await res.json();
        if (data.success) {
          setLiveOverview({
            jobs: Array.isArray(data.jobs) ? data.jobs : [],
            students: Array.isArray(data.students) ? data.students : [],
            applications: Array.isArray(data.applications) ? data.applications : [],
            stats: data.stats,
            dbConnected: data.dbConnected,
            fetchedAt: data.fetchedAt,
          });
          setLastSyncedAt(data.fetchedAt || new Date().toISOString());
          if (!silent && onShowToast) {
            onShowToast(
              `Synced ${data.jobs?.length || 0} jobs & ${data.students?.length || 0} student profiles from MongoDB Atlas`
            );
          }
        }
      } catch (err) {
        if (!silent && onShowToast) {
          onShowToast('Could not refresh live database; displaying latest cached records.');
        }
      } finally {
        setIsSyncingDb(false);
      }
    },
    [onShowToast]
  );

  useEffect(() => {
    fetchLiveOverview(true);
  }, [fetchLiveOverview]);

  // Authoritative real datasets (prefer live DB overview when loaded)
  const effectiveJobs = useMemo<Job[]>(() => {
    if (liveOverview && Array.isArray(liveOverview.jobs)) {
      return liveOverview.jobs;
    }
    return jobs || [];
  }, [liveOverview, jobs]);

  const effectiveRawStudents = useMemo<any[]>(() => {
    if (liveOverview && Array.isArray(liveOverview.students)) {
      return liveOverview.students;
    }
    return candidates || [];
  }, [liveOverview, candidates]);

  const effectiveApplications = useMemo<any[]>(() => {
    return liveOverview?.applications || [];
  }, [liveOverview]);

  // Tab 1: Curriculum Intelligence State
  const [selectedTrack, setSelectedTrack] = useState<string>('all');
  const [skillSearchQuery, setSkillSearchQuery] = useState<string>('');
  const [selectedProposal, setSelectedProposal] = useState<CurriculumSyllabusProposal | null>(null);

  // Tab 2: Talent Book Showcase State
  const [selectedBatchId, setSelectedBatchId] = useState<string>('batch_all');
  const [talentSearch, setTalentSearch] = useState<string>('');
  const [minAtsThreshold, setMinAtsThreshold] = useState<number>(0);
  const [isTalentBookModalOpen, setIsTalentBookModalOpen] = useState<boolean>(false);
  const [isCreateBatchModalOpen, setIsCreateBatchModalOpen] = useState<boolean>(false);
  const [newBatchTitle, setNewBatchTitle] = useState<string>('');
  const [newBatchRole, setNewBatchRole] = useState<string>('Full-Stack Software Engineer');
  const [copiedLink, setCopiedLink] = useState<boolean>(false);
  const [customBatches, setCustomBatches] = useState<TalentBookBatch[]>(() => {
    try {
      const saved = localStorage.getItem('auraats_inst_custom_batches');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Tab 3 (Jobs Pipeline) State
  const [jobSearchQuery, setJobSearchQuery] = useState<string>('');

  // Tab 4: Systemic Matching Query Builder State
  const defaultSkillKeywords = useMemo(() => {
    const counts = new Map<string, { label: string; count: number }>();
    effectiveJobs.forEach((j) => {
      (j.requiredSkills || []).forEach((sk) => {
        const key = sk.toLowerCase().trim();
        if (!key) return;
        const prev = counts.get(key);
        counts.set(key, { label: sk.trim(), count: (prev?.count || 0) + 1 });
      });
    });
    const topFromJobs = Array.from(counts.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 6)
      .map((x) => x.label);
    return topFromJobs.length > 0 ? topFromJobs : ['React', 'TypeScript', 'Python', 'Docker', 'AWS'];
  }, [effectiveJobs]);

  const [filter, setFilter] = useState<InstitutionalRegionalFilter>({
    region: 'All Regions',
    targetRole: effectiveJobs[0]?.title || 'Full Stack & Cloud Engineering',
    skillKeywords: defaultSkillKeywords,
    minMatchThreshold: 50,
    maxMatchThreshold: 85,
  });
  const [hasCustomizedSkills, setHasCustomizedSkills] = useState(false);

  useEffect(() => {
    if (!hasCustomizedSkills && defaultSkillKeywords.length > 0) {
      setFilter((prev) => ({
        ...prev,
        targetRole: effectiveJobs[0]?.title || prev.targetRole,
        skillKeywords: defaultSkillKeywords,
      }));
    }
  }, [defaultSkillKeywords, effectiveJobs, hasCustomizedSkills]);

  const [newSkillTag, setNewSkillTag] = useState('');

  // Normalize all real students/candidates without fabricating skills, degrees, or scores
  const normalizedTalentPool = useMemo<NormalizedStudent[]>(() => {
    const seenEmails = new Set<string>();
    const seenIds = new Set<string>();
    const list: NormalizedStudent[] = [];

    effectiveRawStudents.forEach((cand, idx) => {
      if (!cand) return;
      const rawName = (cand.fullName || cand.name || '').trim();
      const rawEmail = (cand.email || '').trim();
      if (!rawName || rawName === 'Candidate Profile') return;

      const cleanId = cand.id ? String(cand.id).trim() : '';
      const lowerEmail = rawEmail.toLowerCase();
      const isRealEmail =
        Boolean(lowerEmail) &&
        lowerEmail !== 'candidate@example.com' &&
        lowerEmail !== 'not detected' &&
        !lowerEmail.endsWith('@auraats.internal');

      if (cleanId && seenIds.has(cleanId)) return;
      if (isRealEmail && seenEmails.has(lowerEmail)) return;
      if (cleanId) seenIds.add(cleanId);
      if (isRealEmail) seenEmails.add(lowerEmail);

      const prof = cand.studentProfile || {};
      const resume = cand.parsedResume || cand.resume || prof.resume || null;

      const technical = [
        ...(Array.isArray(cand.skills) ? cand.skills : []),
        ...(Array.isArray(prof.skills) ? prof.skills : []),
        ...(Array.isArray(cand.extractedSkillsCategorized?.technical) ? cand.extractedSkillsCategorized.technical : []),
        ...(Array.isArray(resume?.extractedSkills?.technical) ? resume.extractedSkills.technical : []),
      ];
      const tools = [
        ...(Array.isArray(cand.extractedSkillsCategorized?.tools) ? cand.extractedSkillsCategorized.tools : []),
        ...(Array.isArray(resume?.extractedSkills?.tools) ? resume.extractedSkills.tools : []),
      ];
      const allSkills = Array.from(
        new Set([...technical, ...tools].filter((s) => typeof s === 'string' && s.trim().length > 0))
      );

      const eduList =
        Array.isArray(cand.education) && cand.education.length > 0
          ? cand.education
          : Array.isArray(prof.education) && prof.education.length > 0
          ? prof.education
          : Array.isArray(resume?.education)
          ? resume.education
          : [];

      const firstEdu = eduList[0];
      const educationText = firstEdu
        ? [firstEdu.degree, firstEdu.fieldOfStudy, firstEdu.institution]
            .filter((p) => typeof p === 'string' && p.trim().length > 0)
            .join(' • ')
        : '';

      const expYears = Number(cand.experienceYears ?? cand.totalExperienceYears ?? prof.experienceYears ?? 0);

      let atsScore = Number(resume?.atsHealthScore ?? cand.atsHealthScore ?? cand.matchScore ?? 0);
      if (!atsScore || atsScore <= 0) {
        // Compute deterministic readiness from real profile attributes if no parsed resume score exists
        let computed = 15;
        const headlineStr = cand.headline || cand.title || prof.headline || '';
        if (headlineStr && headlineStr !== 'Candidate' && headlineStr !== 'Student Candidate') computed += 10;
        if (eduList.length > 0) computed += 15;
        if (expYears > 0 || (cand.workHistory && cand.workHistory.length > 0)) computed += 15;
        if (allSkills.length > 0) computed += Math.min(35, allSkills.length * 6);
        atsScore = Math.min(95, computed);
      }

      const rawWorkStatus = cand.workStatus === 'already_working' ? 'already_working' : 'open_to_work';
      const currentCompany = cand.currentCompany || prof.currentCompany || '';

      list.push({
        id: cand.id || `cand-${idx}`,
        name: rawName,
        email: rawEmail && rawEmail !== 'Not detected' ? rawEmail : '',
        role: cand.headline || cand.title || prof.headline || prof.desiredRole || cand.role || 'Student Candidate',
        location: cand.location || prof.location || '',
        skills: allSkills,
        atsScore: Math.min(100, Math.max(0, Math.round(atsScore))),
        workStatus:
          rawWorkStatus === 'already_working'
            ? currentCompany
              ? `Working at ${currentCompany}`
              : 'Placed / Working'
            : 'Open to Work',
        rawWorkStatus,
        currentCompany,
        experienceYears: Number.isFinite(expYears) ? expYears : 0,
        education: educationText,
        hasResume: Boolean(resume),
      });
    });

    return list.sort((a, b) => b.atsScore - a.atsScore);
  }, [effectiveRawStudents]);

  // Dynamic Talent Book Batches built from real active DB jobs + All Cohort + custom batches
  const talentBatches = useMemo<TalentBookBatch[]>(() => {
    const allBatch: TalentBookBatch = {
      id: 'batch_all',
      title: 'All Verified Cohort Students (Live Database)',
      description: 'Complete deduplicated roster of registered students and uploaded candidate profiles from MongoDB.',
      targetRole: 'All Engineering & Technical Roles',
      minAtsScore: minAtsThreshold,
      candidateIds: normalizedTalentPool.map((s) => s.id),
      createdAt: new Date().toISOString().split('T')[0],
      isPublicLinkActive: true,
      employerAccessKey: 'aura-inst-live-cohort',
    };

    const jobDerivedBatches: TalentBookBatch[] = effectiveJobs
      .filter((j) => j.status !== 'Closed')
      .map((job) => ({
        id: `batch_job_${job.id}`,
        title: `${job.title} (${job.companyName})`,
        description: `Students aligned with ${job.companyName}'s required stack: ${(job.requiredSkills || []).join(', ')}`,
        targetRole: job.title,
        minAtsScore: minAtsThreshold,
        candidateIds: [],
        createdAt: job.postedDate || new Date().toISOString().split('T')[0],
        isPublicLinkActive: true,
        employerAccessKey: `aura-${job.id}`,
      }));

    return [allBatch, ...jobDerivedBatches, ...customBatches];
  }, [effectiveJobs, normalizedTalentPool, customBatches, minAtsThreshold]);

  const currentBatch = useMemo(() => {
    return talentBatches.find((b) => b.id === selectedBatchId) || talentBatches[0];
  }, [talentBatches, selectedBatchId]);

  const selectedBatchJob = useMemo(() => {
    if (!currentBatch?.id.startsWith('batch_job_')) return null;
    const jobId = currentBatch.id.replace('batch_job_', '');
    return effectiveJobs.find((j) => j.id === jobId) || null;
  }, [currentBatch, effectiveJobs]);

  // Compute live real-time demand metrics from real DB jobs and real students
  const demandMetrics = useMemo(() => {
    return computeIndustryDemandMetrics(effectiveJobs, normalizedTalentPool);
  }, [effectiveJobs, normalizedTalentPool]);

  // Filtered demand metrics
  const filteredDemandMetrics = useMemo(() => {
    return demandMetrics.filter((m) => {
      const matchTrack = selectedTrack === 'all' || m.category === selectedTrack;
      const matchSearch =
        !skillSearchQuery.trim() ||
        m.skill.toLowerCase().includes(skillSearchQuery.toLowerCase()) ||
        m.category.toLowerCase().includes(skillSearchQuery.toLowerCase()) ||
        m.topHiringCompanies.some((c) => c.toLowerCase().includes(skillSearchQuery.toLowerCase()));
      return matchTrack && matchSearch;
    });
  }, [demandMetrics, selectedTrack, skillSearchQuery]);

  // Critical deficits summary
  const criticalDeficits = useMemo(() => {
    return demandMetrics.filter((m) => m.gapSeverity === 'Critical Deficit');
  }, [demandMetrics]);

  // Filtered talent book candidates (respects ATS threshold, search, and job-batch skill alignment if a job batch is chosen)
  const filteredTalentBook = useMemo(() => {
    return normalizedTalentPool.filter((cand) => {
      const passesAts = cand.atsScore >= minAtsThreshold;
      const matchesSearch =
        !talentSearch.trim() ||
        cand.name.toLowerCase().includes(talentSearch.toLowerCase()) ||
        cand.email.toLowerCase().includes(talentSearch.toLowerCase()) ||
        cand.skills.some((s) => s.toLowerCase().includes(talentSearch.toLowerCase())) ||
        cand.role.toLowerCase().includes(talentSearch.toLowerCase());

      let matchesBatch = true;
      if (selectedBatchJob && (selectedBatchJob.requiredSkills || []).length > 0) {
        const reqLower = selectedBatchJob.requiredSkills.map((r) => r.toLowerCase());
        matchesBatch = cand.skills.some((sk) =>
          reqLower.some((r) => sk.toLowerCase().includes(r) || r.includes(sk.toLowerCase()))
        );
      }

      return passesAts && matchesSearch && matchesBatch;
    });
  }, [normalizedTalentPool, minAtsThreshold, talentSearch, selectedBatchJob]);

  // Real Live Jobs Analysis (matching real students against every real DB job)
  const enrichedJobs = useMemo(() => {
    return effectiveJobs
      .filter((job) => {
        if (!jobSearchQuery.trim()) return true;
        const q = jobSearchQuery.toLowerCase();
        return (
          job.title.toLowerCase().includes(q) ||
          job.companyName.toLowerCase().includes(q) ||
          job.location.toLowerCase().includes(q) ||
          (job.requiredSkills || []).some((s) => s.toLowerCase().includes(q))
        );
      })
      .map((job) => {
        const reqSkills = job.requiredSkills || [];
        const studentMatches = normalizedTalentPool
          .map((st) => {
            if (reqSkills.length === 0) return { student: st, pct: st.atsScore };
            const matchedCount = reqSkills.filter((req) =>
              st.skills.some(
                (sk) => sk.toLowerCase().includes(req.toLowerCase()) || req.toLowerCase().includes(sk.toLowerCase())
              )
            ).length;
            const pct = Math.round((matchedCount / reqSkills.length) * 100);
            return { student: st, pct };
          })
          .sort((a, b) => b.pct - a.pct);

        const qualifiedCount = studentMatches.filter((m) => m.pct >= 50).length;
        const topMatches = studentMatches.filter((m) => m.pct > 0).slice(0, 3);
        const realAppsCount = effectiveApplications.filter((a) => a.jobId === job.id).length;

        return {
          job,
          qualifiedCount,
          topMatches,
          realAppsCount: Math.max(realAppsCount, (job as any).applicantCount || 0),
        };
      });
  }, [effectiveJobs, normalizedTalentPool, effectiveApplications, jobSearchQuery]);

  // Available dynamic regions from real DB students & jobs
  const availableRegions = useMemo(() => {
    const locs = new Set<string>();
    normalizedTalentPool.forEach((s) => {
      if (s.location && s.location.trim()) locs.add(s.location.trim());
    });
    effectiveJobs.forEach((j) => {
      if (j.location && j.location.trim()) locs.add(j.location.trim());
    });
    return ['All Regions', ...Array.from(locs)];
  }, [normalizedTalentPool, effectiveJobs]);

  // Tab 4: 100% Real Macro Cohort Aggregation (ZERO hardcoded fake counts or percentages)
  const aggregatedData = useMemo<InstitutionalAggregatedMetric>(() => {
    const scopedStudents =
      filter.region === 'All Regions'
        ? normalizedTalentPool
        : normalizedTalentPool.filter(
            (s) =>
              s.location.toLowerCase().includes(filter.region.toLowerCase()) ||
              filter.region.toLowerCase().includes(s.location.toLowerCase())
          );

    const totalTalent = scopedStudents.length;
    let bracketCount = 0;
    let totalScore = 0;
    const bracketBuckets = [
      { bracket: '0% - 49% (High Deficit)', count: 0 },
      { bracket: '50% - 69% (Needs Skill Bridge)', count: 0 },
      { bracket: '70% - 84% (Near Industry-Ready)', count: 0 },
      { bracket: '85% - 100% (Employer Ready)', count: 0 },
    ];

    const skillDeficitCounts = new Map<string, number>();
    const trackedSkills = filter.skillKeywords.length > 0 ? filter.skillKeywords : defaultSkillKeywords;
    trackedSkills.forEach((sk) => skillDeficitCounts.set(sk, 0));

    scopedStudents.forEach((cand) => {
      const skillsLower = cand.skills.map((s) => s.toLowerCase());

      // Track real missing skills for this student
      trackedSkills.forEach((targetSkill) => {
        const tLower = targetSkill.toLowerCase().trim();
        const hasSkill = skillsLower.some((s) => s.includes(tLower) || tLower.includes(s));
        if (!hasSkill) {
          skillDeficitCounts.set(targetSkill, (skillDeficitCounts.get(targetSkill) || 0) + 1);
        }
      });

      const matched = trackedSkills.filter((k) =>
        skillsLower.some((s) => s.includes(k.toLowerCase()) || k.toLowerCase().includes(s))
      );
      const skillRatio = trackedSkills.length > 0 ? (matched.length / trackedSkills.length) * 100 : cand.atsScore;
      // Blend real target-skill overlap (70%) and verified profile/resume ATS health (30%)
      const score = Math.round(skillRatio * 0.7 + cand.atsScore * 0.3);
      totalScore += score;

      if (score >= filter.minMatchThreshold && score <= filter.maxMatchThreshold) {
        bracketCount++;
      }

      if (score < 50) bracketBuckets[0].count++;
      else if (score < 70) bracketBuckets[1].count++;
      else if (score < 85) bracketBuckets[2].count++;
      else bracketBuckets[3].count++;
    });

    const deficientSkills = Array.from(skillDeficitCounts.entries())
      .map(([skill, count]) => ({
        skill,
        deficitCount: count,
        recommendation:
          count > 0
            ? `${count} of ${totalTalent} students lack ${skill} — add hands-on lab module to close this gap`
            : `100% of analyzed students already cover ${skill}`,
      }))
      .sort((a, b) => b.deficitCount - a.deficitCount)
      .slice(0, 6);

    const topFocus = deficientSkills[0]?.skill || trackedSkills[0] || 'Core Engineering Stack';
    const avgScore = totalTalent > 0 ? Math.round(totalScore / totalTalent) : 0;
    const bracketPct = totalTalent > 0 ? Math.round((bracketCount / totalTalent) * 100) : 0;

    return {
      totalAnalyzedTalent: totalTalent,
      matchingBracketCount: bracketCount,
      bracketPercentage: bracketPct,
      averageRegionalAtsScore: avgScore,
      topDeficientSkills: deficientSkills,
      skillBracketDistribution: bracketBuckets,
      trainingRecommendation:
        totalTalent === 0
          ? `No registered students matched the region filter "${filter.region}". Switch to "All Regions" to analyze the full database cohort.`
          : `Based on ${totalTalent} real student profiles and ${effectiveJobs.length} database jobs, prioritizing "${topFocus}" (${deficientSkills[0]?.deficitCount || 0} students missing) will elevate ${bracketCount} students currently in the ${filter.minMatchThreshold}%-${filter.maxMatchThreshold}% band toward employer-ready placement (≥85%).`,
    };
  }, [normalizedTalentPool, filter, defaultSkillKeywords, effectiveJobs.length]);

  const handleOpenSyllabus = (metric: CurriculumDemandMetric) => {
    const proposal = generateCurriculumSyllabusProposal(
      metric.skill,
      metric.category,
      currentBatch?.targetRole || 'Full-Stack Software Engineer'
    );
    setSelectedProposal(proposal);
  };

  const handleCreateBatch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBatchTitle.trim()) return;

    const newBatch: TalentBookBatch = {
      id: `batch_${Date.now()}`,
      title: newBatchTitle.trim(),
      description: `Custom curated talent book targeting ${newBatchRole}.`,
      targetRole: newBatchRole,
      minAtsScore: minAtsThreshold,
      candidateIds: filteredTalentBook.map((c) => c.id),
      createdAt: new Date().toISOString().split('T')[0],
      isPublicLinkActive: true,
      employerAccessKey: `aura-inst-${Date.now().toString().slice(-6)}`,
    };

    const updatedCustom = [newBatch, ...customBatches];
    setCustomBatches(updatedCustom);
    try {
      localStorage.setItem('auraats_inst_custom_batches', JSON.stringify(updatedCustom));
    } catch {
      // ignore storage quota errors
    }
    setSelectedBatchId(newBatch.id);
    setIsCreateBatchModalOpen(false);
    setNewBatchTitle('');
    if (onShowToast) {
      onShowToast(`Created new curated Talent Book: "${newBatch.title}"`);
    }
  };

  const handleCopyEmployerLink = () => {
    const instName = user.institutionProfile?.organizationName || user.name || 'Abasyn University Islamabad Campus';
    const shareableUrl = `${window.location.origin}/?talentbook=${currentBatch.employerAccessKey}&inst=${encodeURIComponent(
      instName
    )}`;
    navigator.clipboard.writeText(shareableUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
    if (onShowToast) {
      onShowToast('Private Employer Sourcing Link copied to clipboard!');
    }
  };

  const handleExportMacroReport = () => {
    const reportData = {
      institution: user.institutionProfile?.organizationName || user.name || 'Abasyn University Islamabad Campus',
      queryParameters: filter,
      databaseCounts: {
        activeJobs: effectiveJobs.length,
        realCohortStudents: normalizedTalentPool.length,
        applications: effectiveApplications.length,
      },
      summary: aggregatedData,
      generatedAt: new Date().toISOString(),
    };

    const blob = new Blob([JSON.stringify(reportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `EdTech_Macro_Market_Intelligence_${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    if (onShowToast) {
      onShowToast('Macro Market Intelligence Report exported successfully!');
    }
  };

  const handleAddSkill = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSkillTag.trim()) return;
    setHasCustomizedSkills(true);
    if (!filter.skillKeywords.includes(newSkillTag.trim())) {
      setFilter({
        ...filter,
        skillKeywords: [...filter.skillKeywords, newSkillTag.trim()],
      });
    }
    setNewSkillTag('');
  };

  const handleRemoveSkill = (skill: string) => {
    setHasCustomizedSkills(true);
    setFilter({
      ...filter,
      skillKeywords: filter.skillKeywords.filter((s) => s !== skill),
    });
  };

  const avgRealAts = useMemo(() => {
    if (normalizedTalentPool.length === 0) return 0;
    return Math.round(
      normalizedTalentPool.reduce((sum, s) => sum + s.atsScore, 0) / normalizedTalentPool.length
    );
  }, [normalizedTalentPool]);

  const openToWorkRealCount = useMemo(
    () => normalizedTalentPool.filter((s) => s.rawWorkStatus === 'open_to_work').length,
    [normalizedTalentPool]
  );

  const isSubScreenOpen = Boolean(selectedProposal || isTalentBookModalOpen || isCreateBatchModalOpen);
  const prevSubScreenOpenRef = React.useRef<boolean>(false);
  useEffect(() => {
    if (prevSubScreenOpenRef.current !== isSubScreenOpen) {
      prevSubScreenOpenRef.current = isSubScreenOpen;
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [isSubScreenOpen]);

  if (selectedProposal) {
    return (
      <SyllabusProposalModal
        proposal={selectedProposal}
        onClose={() => setSelectedProposal(null)}
        onShowToast={onShowToast}
      />
    );
  }

  if (isTalentBookModalOpen) {
    return (
      <EmployerTalentBookModal
        batch={currentBatch}
        candidates={filteredTalentBook}
        institutionName={user.institutionProfile?.organizationName || user.name || 'Abasyn University Islamabad Campus'}
        onClose={() => setIsTalentBookModalOpen(false)}
        onShowToast={onShowToast}
      />
    );
  }

  if (isCreateBatchModalOpen) {
    const instName = user.institutionProfile?.organizationName || user.name || 'Abasyn University Islamabad Campus';
    return (
      <div className="space-y-6 max-w-4xl mx-auto">
        {/* Top Full-Page Navigation Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-2xl px-4 py-3 shadow-sm">
          <button
            type="button"
            onClick={() => setIsCreateBatchModalOpen(false)}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Student Roster &amp; Talent Book</span>
          </button>
          <div className="text-xs text-slate-500 font-medium">
            Institute Portal <span className="mx-1.5 text-slate-300">/</span>
            <span className="text-slate-900 font-semibold">Create Curated Talent Book Batch</span>
          </div>
        </div>

        {/* Full-Page Header Banner */}
        <div className="bg-gradient-to-r from-indigo-900 via-blue-900 to-slate-900 text-white rounded-3xl p-6 sm:p-8 shadow-lg border border-indigo-700/40 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-1 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-indigo-200 text-[11px] font-mono font-bold flex items-center gap-1.5">
              <GraduationCap className="w-3.5 h-3.5" />
              {instName}
            </span>
            <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-[11px] font-mono font-bold flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5" />
              {filteredTalentBook.length} Matching Students Included
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Create New Curated Talent Book Batch
          </h1>
          <p className="text-sm text-slate-300 max-w-2xl">
            Package the {filteredTalentBook.length} currently filtered real database student profiles (ATS ≥ {minAtsThreshold}%) into a shareable employer sourcing showcase.
          </p>
        </div>

        {/* Full-Page Batch Creation Form */}
        <form
          onSubmit={handleCreateBatch}
          className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2 md:col-span-2">
              <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                Talent Book Batch Name
              </label>
              <input
                type="text"
                value={newBatchTitle}
                onChange={(e) => setNewBatchTitle(e.target.value)}
                placeholder="e.g. Fall 2026: Abasyn BSCS Cohort"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-800 focus:outline-none focus:border-indigo-500"
                required
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                Target Role Track
              </label>
              <select
                value={newBatchRole}
                onChange={(e) => setNewBatchRole(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-800 focus:outline-none focus:border-indigo-500"
              >
                <option value="Full-Stack Software Engineer">Full-Stack Software Engineer</option>
                <option value="Frontend & Mobile Engineer">Frontend & Mobile Engineer</option>
                <option value="Cloud, DevOps & SRE">Cloud, DevOps &amp; SRE</option>
                <option value="AI / Backend Systems Engineer">AI / Backend Systems Engineer</option>
              </select>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                Active Cohort Snapshot
              </label>
              <div className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-700 flex items-center justify-between">
                <span>Students captured by current filter</span>
                <span className="font-mono font-bold text-indigo-700">
                  {filteredTalentBook.length} Students
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsCreateBatchModalOpen(false)}
              className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition inline-flex items-center gap-2"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Cancel &amp; Back</span>
            </button>
            <button
              type="submit"
              className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-sm transition inline-flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              <span>Create &amp; Curate Batch</span>
            </button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 rounded-3xl p-6 sm:p-8 text-white shadow-xl relative overflow-hidden border border-blue-700/40">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-1 rounded-full bg-blue-500/20 border border-blue-400/30 text-blue-200 text-xs font-mono font-bold flex items-center gap-1.5">
                <GraduationCap className="w-4 h-4 text-blue-300" />
                Institutional EdTech Portal
              </span>
              <span className="px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-xs font-mono font-bold flex items-center gap-1.5">
                <Database className="w-3.5 h-3.5" />
                {liveOverview?.dbConnected ? 'Live MongoDB Atlas Synced' : 'Live Database Sync'}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Student Placement & Skills Alignment Dashboard
            </h1>
            <p className="text-slate-300 text-xs sm:text-sm leading-relaxed">
              Live synchronization with {effectiveJobs.length} database job postings and {normalizedTalentPool.length} verified student profiles. Generate curriculum interventions and curate Talent Books directly from real database data.
            </p>
          </div>

          <div className="shrink-0 flex flex-col items-end gap-3">
            <div className="bg-white/10 backdrop-blur-md px-4 py-3 rounded-2xl border border-white/20 text-right">
              <div className="text-[11px] text-blue-200 uppercase font-mono tracking-wider">Institution Profile</div>
              <div className="text-sm font-bold text-white flex items-center justify-end gap-1.5 mt-0.5">
                <Building className="w-4 h-4 text-blue-300 shrink-0" />
                <span>{user.institutionProfile?.organizationName || user.name || 'Abasyn University Islamabad Campus'}</span>
              </div>
              <div className="text-[11px] text-blue-200/90 mt-1">
                {user.institutionProfile?.region || 'Islamabad'} • {user.institutionProfile?.contactEmail || user.email || 'admission@abasynisb.edu.pk'}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => fetchLiveOverview(false)}
                disabled={isSyncingDb}
                className="px-3 py-2 bg-white/15 hover:bg-white/25 text-white border border-white/20 rounded-xl text-xs font-bold flex items-center gap-1.5 transition"
                title="Refresh live jobs and student profiles from MongoDB"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isSyncingDb ? 'animate-spin' : ''}`} />
                <span>{isSyncingDb ? 'Syncing...' : 'Sync Live DB'}</span>
              </button>
              <button
                onClick={() => setIsTalentBookModalOpen(true)}
                className="px-3.5 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm transition"
              >
                <Share2 className="w-3.5 h-3.5 text-amber-300" />
                <span>Employer Talent Book</span>
              </button>
            </div>
          </div>
        </div>

        {/* Live Database Metrics Strip */}
        <div className="relative z-10 mt-6 pt-5 border-t border-white/15 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="bg-white/10 rounded-2xl px-4 py-3 border border-white/10">
            <div className="text-blue-200 text-[11px] font-medium">Real Database Jobs</div>
            <div className="text-xl font-extrabold font-mono mt-0.5">{effectiveJobs.length}</div>
          </div>
          <div className="bg-white/10 rounded-2xl px-4 py-3 border border-white/10">
            <div className="text-blue-200 text-[11px] font-medium">Cohort Students (DB)</div>
            <div className="text-xl font-extrabold font-mono mt-0.5">
              {normalizedTalentPool.length}{' '}
              <span className="text-[11px] font-normal text-emerald-300">({openToWorkRealCount} open)</span>
            </div>
          </div>
          <div className="bg-white/10 rounded-2xl px-4 py-3 border border-white/10">
            <div className="text-blue-200 text-[11px] font-medium">Avg Cohort ATS Score</div>
            <div className="text-xl font-extrabold font-mono mt-0.5">{avgRealAts}%</div>
          </div>
          <div className="bg-white/10 rounded-2xl px-4 py-3 border border-white/10">
            <div className="text-blue-200 text-[11px] font-medium">Job Applications (DB)</div>
            <div className="text-xl font-extrabold font-mono mt-0.5">{effectiveApplications.length}</div>
          </div>
        </div>
      </div>

      {/* Main Tab Navigation */}
      <div className="bg-white rounded-2xl p-2 border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setActiveTab('curriculum')}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition ${
              activeTab === 'curriculum'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <TrendingUp className="w-4 h-4" />
            <span>Industry Demand vs. Curriculum</span>
            {criticalDeficits.length > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-mono">
                {criticalDeficits.length} Deficits
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('talentbook')}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition ${
              activeTab === 'talentbook'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Student Roster & Talent Book</span>
            <span className="px-1.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-mono font-bold">
              {filteredTalentBook.length} Students
            </span>
          </button>

          <button
            onClick={() => setActiveTab('jobs')}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition ${
              activeTab === 'jobs'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Briefcase className="w-4 h-4" />
            <span>Live Database Jobs</span>
            <span className="px-1.5 py-0.5 rounded-full bg-blue-100 text-blue-800 text-[10px] font-mono font-bold">
              {effectiveJobs.length} Active
            </span>
          </button>

          <button
            onClick={() => setActiveTab('macro')}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition ${
              activeTab === 'macro'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            <span>Macro Cohort Analytics</span>
          </button>
        </div>

        <div className="flex items-center gap-2 px-3 py-1 bg-slate-50 rounded-xl border border-slate-200 text-[11px] text-slate-500 font-mono">
          <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
          <span>
            {effectiveJobs.length} Jobs • {normalizedTalentPool.length} Real Students
            {lastSyncedAt ? ` • Synced ${new Date(lastSyncedAt).toLocaleTimeString()}` : ''}
          </span>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* TAB 1: REAL-TIME INDUSTRY DEMAND VS. CURRICULUM INTELLIGENCE              */}
      {/* ========================================================================= */}
      {activeTab === 'curriculum' && (
        <div className="space-y-6">
          {/* Critical Gaps Alert Banner */}
          {criticalDeficits.length > 0 && (
            <div className="p-5 bg-gradient-to-r from-rose-50 via-amber-50 to-orange-50 border border-rose-200 rounded-3xl space-y-3 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 bg-rose-600 text-white rounded-xl shadow-sm">
                    <Flame className="w-5 h-5 text-amber-300" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-rose-950">
                      High-Priority Industry Deficit Detected ({criticalDeficits.length} Skills)
                    </h3>
                    <p className="text-xs text-rose-900 mt-0.5">
                      Live recruiter job postings require these skills, while fewer than 30% of registered cohort students have them verified on their profiles.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => handleOpenSyllabus(criticalDeficits[0])}
                    className="px-3.5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm transition"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>Auto-Generate Course Module</span>
                  </button>
                </div>
              </div>

              {/* Badges of top missing skills */}
              <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-rose-200/60">
                <span className="text-[11px] font-bold text-rose-900 uppercase font-mono">Urgent Interventions:</span>
                {criticalDeficits.map((d) => (
                  <button
                    key={d.skill}
                    onClick={() => handleOpenSyllabus(d)}
                    className="px-2.5 py-1 bg-white hover:bg-rose-100 text-rose-900 rounded-lg text-xs font-bold border border-rose-200 flex items-center gap-1.5 transition shadow-xs"
                    title="Click to generate syllabus proposal"
                  >
                    <span>{d.skill}</span>
                    <span className="text-[10px] text-rose-600 font-mono">
                      (Demand {d.recruiterDemandPct}% vs Cohort {d.cohortCoveragePct}%)
                    </span>
                    <ArrowUpRight className="w-3 h-3 text-rose-600" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Filter & Search Bar */}
          <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
            {/* Track Selector */}
            <div className="flex flex-wrap items-center gap-1.5 overflow-x-auto">
              {[
                { id: 'all', label: 'All Technologies' },
                { id: 'Cloud & Infrastructure', label: 'Cloud & Infra' },
                { id: 'Frontend & Mobile', label: 'Frontend & Mobile' },
                { id: 'Backend & Data', label: 'Backend & Data' },
                { id: 'AI & ML', label: 'AI & ML' },
                { id: 'DevOps & Tooling', label: 'DevOps & Tooling' },
              ].map((trk) => (
                <button
                  key={trk.id}
                  onClick={() => setSelectedTrack(trk.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition shrink-0 ${
                    selectedTrack === trk.id
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                  }`}
                >
                  {trk.label}
                </button>
              ))}
            </div>

            {/* Search Input */}
            <div className="relative w-full md:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={skillSearchQuery}
                onChange={(e) => setSkillSearchQuery(e.target.value)}
                placeholder="Search skill or hiring company..."
                className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          {/* Demand vs. Supply Matrix Grid */}
          {filteredDemandMetrics.length === 0 ? (
            <div className="p-12 text-center bg-white rounded-3xl border border-slate-200 space-y-2">
              <Briefcase className="w-10 h-10 text-slate-300 mx-auto" />
              <h4 className="font-bold text-slate-800 text-base">No Matching Skills Found in Active Jobs</h4>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                No active recruiter jobs match your current track/search filter. Clear your filter or sync live database jobs.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredDemandMetrics.map((metric) => (
                <div
                  key={metric.skill}
                  className="bg-white rounded-3xl border border-slate-200 hover:border-indigo-300 p-5 shadow-sm hover:shadow-md transition space-y-4 flex flex-col justify-between"
                >
                  <div className="space-y-3">
                    {/* Header */}
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400 block">
                          {metric.category}
                        </span>
                        <h4 className="text-base font-bold text-slate-900 mt-0.5">{metric.skill}</h4>
                      </div>

                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                          metric.gapSeverity === 'Critical Deficit'
                            ? 'bg-rose-100 text-rose-800 border border-rose-200'
                            : metric.gapSeverity === 'Emerging Gap'
                            ? 'bg-amber-100 text-amber-800 border border-amber-200'
                            : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                        }`}
                      >
                        {metric.gapSeverity}
                      </span>
                    </div>

                    {/* Progress Comparison Bars */}
                    <div className="space-y-2 pt-1">
                      {/* Recruiter Demand Bar */}
                      <div className="space-y-1">
                        <div className="flex justify-between text-[11px] font-semibold text-slate-700">
                          <span className="flex items-center gap-1">
                            <Building className="w-3 h-3 text-indigo-600" />
                            <span>Employer Demand:</span>
                          </span>
                          <span className="font-mono text-indigo-700 font-bold">
                            {metric.recruiterDemandPct}% ({metric.recruiterDemandCount} {metric.recruiterDemandCount === 1 ? 'job' : 'jobs'})
                          </span>
                        </div>
                        <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                          <div
                            className="bg-indigo-600 h-full rounded-full transition-all"
                            style={{ width: `${metric.recruiterDemandPct}%` }}
                          />
                        </div>
                      </div>

                      {/* Student Cohort Coverage Bar */}
                      <div className="space-y-1">
                        <div className="flex justify-between text-[11px] font-semibold text-slate-700">
                          <span className="flex items-center gap-1">
                            <GraduationCap className="w-3 h-3 text-emerald-600" />
                            <span>Cohort Students Qualified:</span>
                          </span>
                          <span className="font-mono text-emerald-700 font-bold">
                            {metric.cohortCoveragePct}% ({metric.cohortCoverageCount} students)
                          </span>
                        </div>
                        <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all ${
                              metric.cohortCoveragePct < 30 ? 'bg-rose-500' : 'bg-emerald-500'
                            }`}
                            style={{ width: `${Math.max(4, metric.cohortCoveragePct)}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Market Data */}
                    <div className="pt-2 border-t border-slate-100 space-y-1.5 text-xs text-slate-600">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-500">Job Salary Range:</span>
                        <span className="font-mono font-bold text-slate-900">{metric.avgMarketSalary}</span>
                      </div>
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-500">Hiring Companies (DB):</span>
                        <span className="font-medium text-slate-800 truncate max-w-[170px]" title={metric.topHiringCompanies.join(', ')}>
                          {metric.topHiringCompanies.length > 0 ? metric.topHiringCompanies.join(', ') : 'No company listed'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Action CTA */}
                  <div className="pt-3 border-t border-slate-100">
                    <button
                      onClick={() => handleOpenSyllabus(metric)}
                      className="w-full py-2 px-3 bg-slate-50 hover:bg-indigo-50 hover:text-indigo-700 border border-slate-200 hover:border-indigo-200 rounded-xl text-xs font-bold text-slate-800 flex items-center justify-center gap-1.5 transition group shadow-xs"
                    >
                      <BookOpen className="w-3.5 h-3.5 text-indigo-600 group-hover:scale-110 transition-transform" />
                      <span>Generate {metric.recommendedModuleWeeks}-Week Curriculum Blueprint</span>
                      <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-indigo-600 transition" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 2: PARTNER RECRUITER "TALENT BOOK" SHOWCASE                           */}
      {/* ========================================================================= */}
      {activeTab === 'talentbook' && (
        <div className="space-y-6">
          {/* Top Talent Book Toolbar */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-5">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                    <Users className="w-5 h-5 text-indigo-600" />
                    <span>Student Cohort & "Talent Book" Showcase</span>
                  </h2>
                  <span className="px-2.5 py-0.5 bg-emerald-100 text-emerald-800 rounded-full text-xs font-mono font-bold">
                    {filteredTalentBook.length} of {normalizedTalentPool.length} Students (≥{minAtsThreshold}%)
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  Showing verified student accounts and uploaded resumes directly from the live database. Filter by minimum ATS readiness or target job track.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={handleCopyEmployerLink}
                  className="px-3.5 py-2 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm transition"
                >
                  {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedLink ? 'Link Copied' : 'Copy Private Recruiter Link'}</span>
                </button>

                <button
                  onClick={() => setIsTalentBookModalOpen(true)}
                  className="px-4 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-sm transition"
                >
                  <Share2 className="w-3.5 h-3.5 text-amber-300" />
                  <span>Open Employer Showcase Preview</span>
                </button>
              </div>
            </div>

            {/* Batch Selector & Filters */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Batch Selector */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 flex items-center justify-between">
                  <span>Curated Talent Batch (Jobs & Tracks)</span>
                  <button
                    onClick={() => setIsCreateBatchModalOpen(true)}
                    className="text-indigo-600 hover:text-indigo-800 text-[11px] font-bold flex items-center gap-0.5"
                  >
                    <Plus className="w-3 h-3" />
                    <span>New Batch</span>
                  </button>
                </label>
                <select
                  value={selectedBatchId}
                  onChange={(e) => setSelectedBatchId(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 font-semibold focus:outline-none focus:border-indigo-500"
                >
                  {talentBatches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.title}
                    </option>
                  ))}
                </select>
              </div>

              {/* ATS Threshold Slider */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-700">ATS Readiness Filter:</span>
                  <span className="font-mono font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-lg border border-emerald-200">
                    ≥{minAtsThreshold}% Score
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={95}
                  step={5}
                  value={minAtsThreshold}
                  onChange={(e) => setMinAtsThreshold(Number(e.target.value))}
                  className="w-full accent-emerald-600 cursor-pointer pt-1"
                />
              </div>

              {/* Student Search */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">Search Students, Email or Skills</label>
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={talentSearch}
                    onChange={(e) => setTalentSearch(e.target.value)}
                    placeholder="Search name, Python, React, email..."
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Student Roster Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredTalentBook.map((student, idx) => (
              <div
                key={`${student.id}_${idx}`}
                className="bg-white rounded-3xl border border-slate-200 hover:border-indigo-300 p-5 shadow-sm hover:shadow-md transition space-y-3.5 flex flex-col justify-between"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h4 className="font-bold text-slate-900 text-sm truncate">{student.name}</h4>
                        <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                          {student.workStatus}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5 truncate">{student.role}</p>
                      {student.email && (
                        <p className="text-[11px] text-slate-400 truncate">{student.email}</p>
                      )}
                    </div>

                    <div className="px-2.5 py-1 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white font-mono font-bold text-xs shadow-xs flex items-center gap-1 shrink-0">
                      <Award className="w-3 h-3 text-amber-300" />
                      <span>{student.atsScore}%</span>
                    </div>
                  </div>

                  <div className="text-[11px] text-slate-600 bg-slate-50 px-2.5 py-1.5 rounded-xl border border-slate-100 flex items-center gap-1.5">
                    <GraduationCap className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                    <span className="truncate">
                      {student.education || 'Education details not added yet'}
                    </span>
                  </div>

                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                      Verified Technical Skills ({student.skills.length}):
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {student.skills.length === 0 ? (
                        <span className="px-2 py-0.5 bg-amber-50 text-amber-700 rounded-lg text-[11px] font-medium border border-amber-200">
                          No skills added yet
                        </span>
                      ) : (
                        student.skills.slice(0, 6).map((sk, i) => (
                          <span
                            key={i}
                            className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded-lg text-[11px] font-medium border border-slate-200"
                          >
                            {sk}
                          </span>
                        ))
                      )}
                      {student.skills.length > 6 && (
                        <span className="px-1.5 py-0.5 bg-slate-50 text-slate-500 rounded text-[10px]">
                          +{student.skills.length - 6} more
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                  <span className="text-[11px] text-slate-400 font-mono">
                    {student.experienceYears > 0 ? `${student.experienceYears} yrs exp` : 'Fresher / Entry'}
                  </span>
                  <button
                    onClick={() => setIsTalentBookModalOpen(true)}
                    className="text-indigo-600 hover:text-indigo-800 font-bold flex items-center gap-1 transition"
                  >
                    <span>Preview in Talent Book</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {filteredTalentBook.length === 0 && (
            <div className="p-12 text-center bg-white rounded-3xl border border-slate-200 space-y-3">
              <Users className="w-10 h-10 text-slate-300 mx-auto" />
              <h4 className="font-bold text-slate-800 text-base">No Students Match Current Filter</h4>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Lower the ATS threshold or switch back to "All Verified Cohort Students" to view every registered student in the database.
              </p>
              <button
                onClick={() => {
                  setMinAtsThreshold(0);
                  setSelectedBatchId('batch_all');
                  setTalentSearch('');
                }}
                className="px-4 py-2 bg-indigo-50 text-indigo-700 rounded-xl text-xs font-bold border border-indigo-200 hover:bg-indigo-100 transition"
              >
                Show All Real Cohort Students
              </button>
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 3: LIVE DATABASE JOBS PIPELINE                                        */}
      {/* ========================================================================= */}
      {activeTab === 'jobs' && (
        <div className="space-y-6">
          <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Briefcase className="w-5 h-5 text-indigo-600" />
                <span>Live Recruiter Job Postings (MongoDB Atlas)</span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Real-time active job requisitions cross-referenced against your {normalizedTalentPool.length} registered cohort students.
              </p>
            </div>

            <div className="relative w-full md:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={jobSearchQuery}
                onChange={(e) => setJobSearchQuery(e.target.value)}
                placeholder="Search job title, company, skill..."
                className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          {enrichedJobs.length === 0 ? (
            <div className="p-12 text-center bg-white rounded-3xl border border-slate-200 space-y-2">
              <Briefcase className="w-10 h-10 text-slate-300 mx-auto" />
              <h4 className="font-bold text-slate-800 text-base">No Database Jobs Found</h4>
              <p className="text-xs text-slate-500">Try clearing your search filter or clicking Sync Live DB.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {enrichedJobs.map(({ job, qualifiedCount, topMatches, realAppsCount }) => (
                <div
                  key={job.id}
                  className="bg-white rounded-3xl border border-slate-200 hover:border-indigo-300 p-6 shadow-sm hover:shadow-md transition space-y-4 flex flex-col justify-between"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px] font-bold">
                            {job.companyName}
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                            {job.status || 'Active'}
                          </span>
                        </div>
                        <h3 className="text-base font-bold text-slate-900 mt-1.5">{job.title}</h3>
                        <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500 mt-1">
                          <span className="flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-slate-400" />
                            {job.location}
                          </span>
                          <span className="flex items-center gap-1">
                            <DollarSign className="w-3 h-3 text-emerald-600" />
                            {job.salaryRange}
                          </span>
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3 text-slate-400" />
                            {job.minExperienceYears}+ yrs exp
                          </span>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <div className="px-2.5 py-1 rounded-xl bg-slate-900 text-white font-mono text-xs font-bold">
                          {qualifiedCount} Ready
                        </div>
                        <div className="text-[10px] text-slate-400 mt-1">{realAppsCount} applications</div>
                      </div>
                    </div>

                    <p className="text-xs text-slate-600 line-clamp-2">{job.description}</p>

                    <div>
                      <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                        Required Technical Skills ({(job.requiredSkills || []).length})
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {(job.requiredSkills || []).map((sk, idx) => (
                          <span
                            key={idx}
                            className="px-2.5 py-0.5 bg-slate-100 text-slate-700 rounded-lg text-[11px] font-medium border border-slate-200"
                          >
                            {sk}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Top Real Matching Cohort Students */}
                    <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 space-y-2">
                      <div className="text-[11px] font-bold text-slate-700 flex items-center justify-between">
                        <span>Top Matching Students in Database:</span>
                        <span className="text-[10px] text-indigo-600 font-mono">Skill Overlap Match</span>
                      </div>
                      {topMatches.length === 0 ? (
                        <div className="text-[11px] text-slate-500">
                          No cohort students currently list matching skills for this role.
                        </div>
                      ) : (
                        <div className="space-y-1.5">
                          {topMatches.map(({ student, pct }, mIdx) => (
                            <div
                              key={`${student.id}_${mIdx}`}
                              className="flex items-center justify-between text-xs bg-white px-2.5 py-1.5 rounded-xl border border-slate-200"
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                <span className="font-semibold text-slate-800 truncate">{student.name}</span>
                              </div>
                              <span className="font-mono font-bold text-emerald-700 shrink-0">{pct}% match</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
                    <button
                      onClick={() => {
                        setSelectedBatchId(`batch_job_${job.id}`);
                        setActiveTab('talentbook');
                      }}
                      className="text-indigo-600 hover:text-indigo-800 font-bold flex items-center gap-1 transition"
                    >
                      <span>View Matching Students in Talent Book</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 4: MACRO COHORT ANALYTICS & REGIONAL SYSTEMIC MATCHING                */}
      {/* ========================================================================= */}
      {activeTab === 'macro' && (
        <div className="space-y-6">
          {/* Systemic Matching Query Builder */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <Target className="w-5 h-5 text-indigo-600" />
                  Systemic Matching Parameters (Live DB)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Evaluate real cohort skill readiness against active database job skill requirements.
                </p>
              </div>

              <button
                onClick={handleExportMacroReport}
                className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl flex items-center gap-2 shadow-sm transition"
              >
                <Download className="w-4 h-4" />
                <span>Export Macro Analysis (.JSON)</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {/* Target Role Track */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">Target Industry Role Track</label>
                <input
                  type="text"
                  value={filter.targetRole}
                  onChange={(e) => setFilter({ ...filter, targetRole: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 focus:outline-none focus:border-indigo-500 font-medium"
                  placeholder="e.g. Full Stack Engineer"
                />
              </div>

              {/* Region */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">Student / Job Region Filter</label>
                <select
                  value={filter.region}
                  onChange={(e) => setFilter({ ...filter, region: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 focus:outline-none focus:border-indigo-500 font-medium"
                >
                  {availableRegions.map((reg) => (
                    <option key={reg} value={reg}>
                      {reg}
                    </option>
                  ))}
                </select>
              </div>

              {/* Affinity Match Bracket Sliders */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-700">Match Affinity Bracket:</span>
                  <span className="font-mono font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-lg border border-indigo-200">
                    {filter.minMatchThreshold}% - {filter.maxMatchThreshold}%
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <div>
                    <span className="text-[10px] text-slate-500 block">Min Threshold</span>
                    <input
                      type="range"
                      min={0}
                      max={75}
                      value={filter.minMatchThreshold}
                      onChange={(e) => setFilter({ ...filter, minMatchThreshold: Number(e.target.value) })}
                      className="w-full accent-indigo-600 cursor-pointer"
                    />
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 block">Max Threshold</span>
                    <input
                      type="range"
                      min={50}
                      max={100}
                      value={filter.maxMatchThreshold}
                      onChange={(e) => setFilter({ ...filter, maxMatchThreshold: Number(e.target.value) })}
                      className="w-full accent-indigo-600 cursor-pointer"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Skill Taxonomy Filter Tag Manager */}
            <div className="space-y-2 pt-2 border-t border-slate-100">
              <label className="text-xs font-bold text-slate-700 flex items-center justify-between">
                <span>Target Skill Matrix (Synced from Active DB Jobs)</span>
                <span className="text-[11px] text-slate-400 font-normal">Add or remove skills to adjust cohort evaluation</span>
              </label>
              <div className="flex flex-wrap items-center gap-2">
                {filter.skillKeywords.map((sk) => (
                  <span
                    key={sk}
                    className="px-3 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-xl border border-slate-200 flex items-center gap-1.5 transition"
                  >
                    <span>{sk}</span>
                    <button
                      onClick={() => handleRemoveSkill(sk)}
                      className="text-slate-400 hover:text-red-500"
                      title="Remove skill"
                    >
                      ×
                    </button>
                  </span>
                ))}

                <form onSubmit={handleAddSkill} className="inline-flex items-center gap-1">
                  <input
                    type="text"
                    value={newSkillTag}
                    onChange={(e) => setNewSkillTag(e.target.value)}
                    placeholder="+ Add skill requirement..."
                    className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500"
                  />
                </form>
              </div>
            </div>
          </div>

          {/* Macro Analytics Metrics Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm space-y-2">
              <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
                <span>Analyzed Student Cohort</span>
                <Users className="w-4 h-4 text-blue-600" />
              </div>
              <div className="text-3xl font-extrabold text-slate-900 font-mono">
                {aggregatedData.totalAnalyzedTalent}
              </div>
              <div className="text-[11px] text-slate-500">
                Real deduplicated student & resume records from DB
              </div>
            </div>

            <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm space-y-2">
              <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
                <span>In Target Bracket ({filter.minMatchThreshold}%-{filter.maxMatchThreshold}%)</span>
                <Target className="w-4 h-4 text-indigo-600" />
              </div>
              <div className="text-3xl font-extrabold text-indigo-600 font-mono">
                {aggregatedData.matchingBracketCount}
              </div>
              <div className="text-[11px] text-indigo-700 font-medium">
                {aggregatedData.bracketPercentage}% of analyzed cohort
              </div>
            </div>

            <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm space-y-2">
              <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
                <span>Average Cohort Readiness</span>
                <Award className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="text-3xl font-extrabold text-emerald-600 font-mono">
                {aggregatedData.averageRegionalAtsScore} / 100
              </div>
              <div className="text-[11px] text-slate-500">
                Computed from real student skills & ATS health
              </div>
            </div>

            <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm space-y-2">
              <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
                <span>Active DB Jobs Pipeline</span>
                <Sparkles className="w-4 h-4 text-amber-500" />
              </div>
              <div className="text-3xl font-extrabold text-amber-600 font-mono">
                {effectiveJobs.length} Jobs
              </div>
              <div className="text-[11px] text-slate-500">
                Live employer requisitions in MongoDB Atlas
              </div>
            </div>
          </div>

          {/* Aggregated Visualizations: Talent Bracket Distribution & Real Skill Deficits */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Aggregated Skill-Bracket Distribution */}
            <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-5">
              <div>
                <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-indigo-600" />
                  Cohort Readiness Distribution
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Real distribution of {aggregatedData.totalAnalyzedTalent} students against selected skill matrix.
                </p>
              </div>

              <div className="space-y-4">
                {aggregatedData.skillBracketDistribution.map((item, idx) => {
                  const pct =
                    aggregatedData.totalAnalyzedTalent > 0
                      ? Math.round((item.count / aggregatedData.totalAnalyzedTalent) * 100)
                      : 0;

                  return (
                    <div key={idx} className="space-y-1.5">
                      <div className="flex justify-between text-xs font-semibold text-slate-700">
                        <span>{item.bracket}</span>
                        <span className="font-mono text-slate-900">
                          {item.count} {item.count === 1 ? 'student' : 'students'} ({pct}%)
                        </span>
                      </div>
                      <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${
                            idx === 0
                              ? 'bg-rose-500'
                              : idx === 1
                              ? 'bg-amber-500'
                              : idx === 2
                              ? 'bg-blue-500'
                              : 'bg-emerald-500'
                          }`}
                          style={{ width: `${pct > 0 ? Math.max(5, pct) : 0}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 text-xs text-slate-600 space-y-1.5">
                <div className="font-bold text-slate-800 flex items-center gap-1.5">
                  <Shield className="w-4 h-4 text-emerald-600" />
                  Verified Real-Time Aggregation
                </div>
                <p className="text-[11px] leading-relaxed">
                  All distribution bars and averages are calculated directly from live MongoDB student accounts, parsed resumes, and active job postings.
                </p>
              </div>
            </div>

            {/* Actionable Curriculum Blueprint Summary */}
            <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-5">
              <div>
                <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-indigo-600" />
                  Actual Cohort Skill Deficits
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Exact count of students missing each tracked requirement from your active skill matrix.
                </p>
              </div>

              <div className="space-y-3">
                {aggregatedData.topDeficientSkills.map((def, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                  >
                    <div className="space-y-0.5">
                      <div className="font-bold text-slate-900 flex items-center gap-2">
                        <span>{def.skill}</span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                            def.deficitCount > 0 ? 'bg-rose-100 text-rose-800' : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          {def.deficitCount} missing
                        </span>
                      </div>
                      <div className="text-slate-500 text-[11px]">{def.recommendation}</div>
                    </div>

                    <button
                      onClick={() =>
                        handleOpenSyllabus({
                          skill: def.skill,
                          category: 'Backend & Data',
                          recruiterDemandCount: 1,
                          recruiterDemandPct: 100,
                          cohortCoverageCount: Math.max(0, aggregatedData.totalAnalyzedTalent - def.deficitCount),
                          cohortCoveragePct: 0,
                          gapSeverity: 'Critical Deficit',
                          avgMarketSalary: 'Market Competitive',
                          topHiringCompanies: [],
                          recommendedModuleWeeks: 4,
                          learningObjective: '',
                        })
                      }
                      className="px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-lg text-[11px] font-semibold shrink-0 transition"
                    >
                      View Syllabus
                    </button>
                  </div>
                ))}
              </div>

              <div className="p-4 bg-indigo-50 border border-indigo-200 rounded-2xl space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-900">
                  <Sparkles className="w-4 h-4 text-indigo-600" />
                  <span>Institutional Recommendation</span>
                </div>
                <p className="text-xs text-indigo-950 leading-relaxed">
                  {aggregatedData.trainingRecommendation}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
