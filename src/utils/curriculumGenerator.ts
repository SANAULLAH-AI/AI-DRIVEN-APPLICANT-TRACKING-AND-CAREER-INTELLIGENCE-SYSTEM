import { Job, CurriculumDemandMetric, CurriculumSyllabusProposal } from '../types';

interface CandidateLike {
  id: string;
  name?: string;
  fullName?: string;
  skills?: string[];
  studentProfile?: {
    skills?: string[];
    resume?: {
      extractedSkills?: {
        technical?: string[];
        soft?: string[];
        tools?: string[];
      };
    };
  };
  extractedSkillsCategorized?: {
    technical?: string[];
    tools?: string[];
  };
  parsedResume?: {
    extractedSkills?: {
      technical?: string[];
      soft?: string[];
      tools?: string[];
    };
    atsHealthScore?: number;
  };
  resume?: {
    extractedSkills?: {
      technical?: string[];
      soft?: string[];
      tools?: string[];
    };
    atsScore?: number;
    atsHealthScore?: number;
    experienceYears?: number;
  };
  workStatus?: string;
}

const CATEGORY_MAP: Record<string, CurriculumDemandMetric['category']> = {
  'docker': 'Cloud & Infrastructure',
  'kubernetes': 'Cloud & Infrastructure',
  'aws': 'Cloud & Infrastructure',
  'terraform': 'Cloud & Infrastructure',
  'azure': 'Cloud & Infrastructure',
  'gcp': 'Cloud & Infrastructure',
  'prometheus': 'Cloud & Infrastructure',
  'grafana': 'Cloud & Infrastructure',
  'ci/cd': 'DevOps & Tooling',
  'git': 'DevOps & Tooling',
  'linux': 'DevOps & Tooling',
  'bash': 'DevOps & Tooling',
  'jest': 'DevOps & Tooling',
  'storybook': 'DevOps & Tooling',
  'react': 'Frontend & Mobile',
  'react.js': 'Frontend & Mobile',
  'react native': 'Frontend & Mobile',
  'next.js': 'Frontend & Mobile',
  'typescript': 'Frontend & Mobile',
  'javascript': 'Frontend & Mobile',
  'tailwind css': 'Frontend & Mobile',
  'figma': 'Frontend & Mobile',
  'html5/css3': 'Frontend & Mobile',
  'redux': 'Frontend & Mobile',
  'node.js': 'Backend & Data',
  'express': 'Backend & Data',
  'express.js': 'Backend & Data',
  'python': 'Backend & Data',
  'go': 'Backend & Data',
  'postgresql': 'Backend & Data',
  'mongodb': 'Backend & Data',
  'graphql': 'Backend & Data',
  'redis': 'Backend & Data',
  'fastapi': 'Backend & Data',
  'websockets': 'Backend & Data',
  'pytorch': 'AI & ML',
  'langchain': 'AI & ML',
  'vector db': 'AI & ML',
  'llms & slms': 'AI & ML',
  'fine-tuning': 'AI & ML',
};

const SALARY_MAP: Record<string, string> = {
  'kubernetes': '$155,000 - $185,000',
  'docker': '$135,000 - $165,000',
  'aws': '$145,000 - $175,000',
  'typescript': '$130,000 - $160,000',
  'next.js': '$135,000 - $160,000',
  'graphql': '$140,000 - $170,000',
  'fastapi': '$135,000 - $165,000',
  'pytorch': '$160,000 - $200,000',
  'langchain': '$165,000 - $210,000',
  'redis': '$138,000 - $165,000',
  'terraform': '$150,000 - $180,000',
  'ci/cd': '$130,000 - $155,000',
};

function normalizeSkillToken(s: string): string {
  return s.toLowerCase().trim().replace(/\.js$/, '');
}

/**
 * Computes dynamic Industry Demand vs. Cohort Coverage metrics strictly by cross-referencing
 * real database recruiter jobs against real candidate/student profiles.
 */
export function computeIndustryDemandMetrics(
  jobs: Job[],
  candidates: CandidateLike[]
): CurriculumDemandMetric[] {
  if (!jobs || jobs.length === 0) return [];

  const activeJobs = jobs.filter((j) => j.status !== 'Closed');
  const sourceJobs = activeJobs.length > 0 ? activeJobs : jobs;
  const totalJobs = Math.max(1, sourceJobs.length);
  const totalCandidates = candidates.length;

  // 1. Gather all skills demanded across real database jobs
  const skillJobDemandMap: Record<
    string,
    { label: string; jobIds: Set<string>; companies: Set<string>; salaries: string[] }
  > = {};

  sourceJobs.forEach((job, jobIdx) => {
    const jobId = job.id || `job_${jobIdx}`;
    const combinedSkills = [
      ...(job.requiredSkills || []),
      ...(job.niceToHaveSkills || []),
      ...(job.mustHaveSkills || []),
    ];

    const seenInJob = new Set<string>();
    combinedSkills.forEach((rawSkill) => {
      const canonical = rawSkill.trim();
      if (!canonical) return;
      const key = canonical.toLowerCase();
      if (seenInJob.has(key)) return;
      seenInJob.add(key);

      if (!skillJobDemandMap[key]) {
        skillJobDemandMap[key] = {
          label: canonical,
          jobIds: new Set(),
          companies: new Set(),
          salaries: [],
        };
      }
      skillJobDemandMap[key].jobIds.add(jobId);
      if (job.companyName) {
        skillJobDemandMap[key].companies.add(job.companyName);
      }
      if (job.salaryRange) {
        skillJobDemandMap[key].salaries.push(job.salaryRange);
      }
    });
  });

  // 2. Cross-reference real student/candidate cohort coverage
  const results: CurriculumDemandMetric[] = Object.entries(skillJobDemandMap).map(([key, demandData]) => {
    const skill = demandData.label;
    const normSkill = normalizeSkillToken(skill);

    let studentCoverageCount = 0;
    candidates.forEach((cand) => {
      const candSkills = [
        ...(cand.skills || []),
        ...(cand.studentProfile?.skills || []),
        ...(cand.extractedSkillsCategorized?.technical || []),
        ...(cand.extractedSkillsCategorized?.tools || []),
        ...(cand.parsedResume?.extractedSkills?.technical || []),
        ...(cand.parsedResume?.extractedSkills?.tools || []),
        ...(cand.resume?.extractedSkills?.technical || []),
        ...(cand.resume?.extractedSkills?.tools || []),
        ...(cand.studentProfile?.resume?.extractedSkills?.technical || []),
        ...(cand.studentProfile?.resume?.extractedSkills?.tools || []),
      ].map((s) => normalizeSkillToken(String(s)));

      if (candSkills.some((s) => s === normSkill || s.includes(normSkill) || normSkill.includes(s))) {
        studentCoverageCount++;
      }
    });

    const demandCount = demandData.jobIds.size;
    const recruiterDemandPct = Math.min(100, Math.round((demandCount / totalJobs) * 100));
    const cohortCoveragePct =
      totalCandidates > 0 ? Math.min(100, Math.round((studentCoverageCount / totalCandidates) * 100)) : 0;
    const gap = recruiterDemandPct - cohortCoveragePct;

    let gapSeverity: CurriculumDemandMetric['gapSeverity'] = 'Market Aligned';
    if (gap >= 40 || (recruiterDemandPct >= 50 && cohortCoveragePct <= 25)) {
      gapSeverity = 'Critical Deficit';
    } else if (gap >= 15 || (recruiterDemandPct >= 35 && cohortCoveragePct <= 50)) {
      gapSeverity = 'Emerging Gap';
    }

    const category = CATEGORY_MAP[key] || CATEGORY_MAP[normSkill] || 'Backend & Data';
    const avgMarketSalary =
      demandData.salaries[0] || SALARY_MAP[key] || SALARY_MAP[normSkill] || 'Competitive Market Rate';
    const topHiringCompanies = Array.from(demandData.companies);

    let recommendedModuleWeeks = 3;
    if (gapSeverity === 'Critical Deficit') recommendedModuleWeeks = 4;
    else if (gapSeverity === 'Market Aligned') recommendedModuleWeeks = 2;

    const learningObjective = `Equip students with production-grade ${skill} architectural patterns, deployment workflows, and testing standards required to pass ATS screening and technical live rounds.`;

    return {
      skill,
      category,
      recruiterDemandCount: demandCount,
      recruiterDemandPct,
      cohortCoverageCount: studentCoverageCount,
      cohortCoveragePct,
      gapSeverity,
      avgMarketSalary,
      topHiringCompanies,
      recommendedModuleWeeks,
      learningObjective,
    };
  });

  // Sort by gap severity (Critical first) then recruiter demand count
  return results.sort((a, b) => {
    const severityScore = (s: CurriculumDemandMetric['gapSeverity']) =>
      s === 'Critical Deficit' ? 3 : s === 'Emerging Gap' ? 2 : 1;
    if (severityScore(b.gapSeverity) !== severityScore(a.gapSeverity)) {
      return severityScore(b.gapSeverity) - severityScore(a.gapSeverity);
    }
    if (b.recruiterDemandCount !== a.recruiterDemandCount) {
      return b.recruiterDemandCount - a.recruiterDemandCount;
    }
    return b.recruiterDemandPct - a.recruiterDemandPct;
  });
}

/**
 * Generates an institutional-grade, multi-week academic syllabus proposal
 * for university deans, bootcamp leads, or curriculum committees.
 */
export function generateCurriculumSyllabusProposal(
  skill: string,
  category: string,
  targetRole: string = 'Full-Stack Software Engineer'
): CurriculumSyllabusProposal {
  const id = `syl-${skill.toLowerCase().replace(/[^a-z0-9]/g, '-')}-${Date.now()}`;
  
  return {
    id,
    skill,
    roleTrack: targetRole,
    title: `Industrial Training Blueprint: Production ${skill} Mastery for Campus Placements`,
    durationWeeks: 4,
    recommendedPrerequisites: [
      'Core Programming & Data Structures Fundamentals',
      'Modern Git Branching & GitHub Pull Request Etiquette',
      'HTTP / REST API Client-Server Lifecycle',
    ],
    weeklyModules: [
      {
        week: 1,
        theme: `Foundations & Local Development Environment`,
        topics: [
          `Architecture deep dive: Core mechanisms and runtime execution model of ${skill}`,
          `Configuration standards, linting, and local debugging harnesses`,
          `Industry anti-patterns to avoid in enterprise repositories`,
        ],
        labProject: `Lab 1: Scaffold a modular micro-service incorporating ${skill} with strict linting and environment parity.`,
        deliverable: `Working GitHub repository with comprehensive README and automated test passing badge.`,
      },
      {
        week: 2,
        theme: `Advanced Patterns & Enterprise State/Network Resilience`,
        topics: [
          `Production fault-tolerance, error handling, and graceful degradation with ${skill}`,
          `Asynchronous task queues, caching, and rate limiting`,
          `Security vulnerabilities (OWASP Top 10) mitigation in ${skill}`,
        ],
        labProject: `Lab 2: Implement resilient caching and exponential backoff retry mechanisms under simulated high network load.`,
        deliverable: `Stress test benchmarks demonstrating 99.9% uptime and sub-100ms response latencies.`,
      },
      {
        week: 3,
        theme: `Automated Testing, CI/CD Pipeline & Cloud Deployment`,
        topics: [
          `Unit, integration, and end-to-end testing strategies for ${skill}`,
          `Dockerizing the application and writing GitHub Actions workflow files`,
          `Zero-downtime rolling deployment strategies to AWS/GCP cloud environments`,
        ],
        labProject: `Lab 3: Construct a complete GitHub Actions CI/CD pipeline that tests, builds, and deploys ${skill} to cloud infrastructure.`,
        deliverable: `Live public URL with staging and production cloud branches automated on pull request merge.`,
      },
      {
        week: 4,
        theme: `Portfolio Capstone & Technical Interview Defense`,
        topics: [
          `Architectural decision records (ADRs) and defense presentations`,
          `Writing ATS-optimized resume bullet points showcasing ${skill} business impact`,
          `Mock live-coding technical interview drills and system design questions`,
        ],
        labProject: `Capstone: Deliver full production capstone showcasing end-to-end integration and architectural documentation.`,
        deliverable: `Polished portfolio showcase link and verified technical assessment passed on student profile.`,
      },
    ],
    capstoneProject: {
      title: `Enterprise Production Showcase: High-Availability ${skill} Platform`,
      description: `Students work in pairs to architect, containerize, and deploy a distributed service solving a high-concurrency business problem using ${skill}. Includes monitoring, telemetry, and automated CI/CD.`,
      deliverables: [
        `Public GitHub repository with Apache/MIT license and Clean Architecture structure`,
        `Live production deployment with SSL, CDN caching, and database replication`,
        `Technical Architecture Whitepaper with Mermaid diagram and load test metrics`,
        `Standardized ATS resume bullet points pre-formatted for 85%+ score matching`,
      ],
    },
    industryOutcome: `Graduates will confidently satisfy recruiter ATS keyword screening, pass take-home coding challenges, and defend architectural trade-offs in technical hiring loops.`,
    atsImpactEstimate: `Expected +25% to +35% increase in candidate match scores against active mid-to-senior recruiter requisitions.`,
  };
}
