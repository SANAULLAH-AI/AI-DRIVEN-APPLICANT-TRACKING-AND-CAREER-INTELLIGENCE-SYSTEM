import React, { useState } from 'react';
import { Job, SkillGapAnalysis, ParsedResume } from '../../types';
import { 
  Target, 
  CheckCircle2, 
  XCircle, 
  AlertCircle, 
  Sparkles, 
  BookOpen, 
  Clock, 
  Lock, 
  ArrowRight, 
  ShieldCheck, 
  HelpCircle,
  FileText,
  Building2,
  GraduationCap,
  Layers,
  UserCheck,
  Network
} from 'lucide-react';

interface SkillGapViewProps {
  job: Job;
  resume: ParsedResume | null;
  analysis: SkillGapAnalysis | null;
  onApplyClick: () => void;
  hasApplied: boolean;
  onClose?: () => void;
  onOpenRoadmap?: (job: Job) => void;
}

export const SkillGapView: React.FC<SkillGapViewProps> = ({
  job,
  resume,
  analysis,
  onApplyClick,
  hasApplied,
  onClose,
  onOpenRoadmap,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'analysis' | 'detailed_jd'>('analysis');

  if (!analysis) {
    return (
      <div className="p-8 text-center text-slate-400 bg-slate-900 rounded-2xl border border-slate-800">
        <Sparkles className="w-8 h-8 text-cyan-400 mx-auto animate-spin mb-2" />
        <p className="text-sm">Calculating semantic match vector and skill gap breakdown...</p>
      </div>
    );
  }

  const isEligibleToApply = analysis.overallMatchScore >= 80;

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-6 text-slate-800">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <div className="flex items-center space-x-2 mb-1 flex-wrap gap-y-1">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide bg-indigo-50 text-indigo-700 border border-indigo-200">
              {job.employmentType} • {job.locationType}
            </span>
            {job.designation && (
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                Level: {job.designation}
              </span>
            )}
            {job.minEducation && (
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200 flex items-center gap-1">
                <GraduationCap className="w-3 h-3" />
                {job.minEducation}
              </span>
            )}
          </div>
          <h2 className="text-xl font-bold text-slate-900 font-sans">{job.title}</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {job.companyName} • {job.location} • Min {job.minExperienceYears} Yrs Experience
          </p>
        </div>

        {/* Big Match Meter */}
        <div className="flex items-center space-x-4 bg-slate-50 px-5 py-3 rounded-2xl border border-slate-200">
          <div className="text-right">
            <div className="text-xs text-slate-500 font-medium">Overall Match Score</div>
            <div
              className={`text-2xl font-black font-mono ${
                analysis.overallMatchScore >= 80
                  ? 'text-emerald-600'
                  : analysis.overallMatchScore >= 60
                  ? 'text-amber-600'
                  : 'text-rose-600'
              }`}
            >
              {analysis.overallMatchScore}%
            </div>
          </div>
          <div className="w-12 h-12 rounded-full border-4 border-slate-200 flex items-center justify-center bg-white shadow-sm">
            <Target className={`w-6 h-6 ${analysis.overallMatchScore >= 80 ? 'text-emerald-600' : 'text-amber-600'}`} />
          </div>
        </div>
      </div>

      {/* Hybrid Matching Source Transparency Banner */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          {analysis.matchingDataSource === 'profile_verified' ? (
            <UserCheck className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : analysis.matchingDataSource === 'hybrid' ? (
            <Layers className="w-4 h-4 text-indigo-600 shrink-0" />
          ) : (
            <FileText className="w-4 h-4 text-blue-600 shrink-0" />
          )}
          <span className="font-semibold text-slate-700">
            Matching Data Source:
          </span>
          <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
            analysis.matchingDataSource === 'profile_verified'
              ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
              : analysis.matchingDataSource === 'hybrid'
              ? 'bg-indigo-100 text-indigo-800 border border-indigo-300'
              : 'bg-blue-100 text-blue-800 border border-blue-300'
          }`}>
            {analysis.matchingDataSource === 'profile_verified'
              ? 'Profile-Verified (Direct Profile Skills & Experience)'
              : analysis.matchingDataSource === 'hybrid'
              ? 'Combined Resume & Profile Match'
              : 'Resume Document Match'}
          </span>
        </div>
        <div className="text-[11px] text-slate-500">
          No resume required — profile fields directly drive AI matching
        </div>
      </div>

      {/* View Switcher: Skill Gap vs Detailed JD Reading */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
        <button
          type="button"
          onClick={() => setActiveSubTab('analysis')}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
            activeSubTab === 'analysis'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
          }`}
        >
          <Target className="w-3.5 h-3.5" />
          <span>Skill Gap & ATS Breakdown</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab('detailed_jd')}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
            activeSubTab === 'detailed_jd'
              ? 'bg-emerald-600 text-white shadow-sm'
              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span>Read Full Job Description</span>
          <span className="px-1.5 py-0.2 rounded text-[10px] bg-emerald-100 text-emerald-800">Student Guide</span>
        </button>
      </div>

      {/* 80% Threshold Status Callout Banner */}
      <div
        className={`p-4 rounded-xl border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 ${
          isEligibleToApply
            ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
            : 'bg-amber-50 border-amber-200 text-amber-900'
        }`}
      >
        <div className="flex items-start space-x-3">
          {isEligibleToApply ? (
            <ShieldCheck className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
          ) : (
            <Lock className="w-6 h-6 text-amber-600 shrink-0 mt-0.5" />
          )}
          <div>
            <div className="font-bold text-sm">
              {isEligibleToApply
                ? 'Eligible to Apply (Score >= 80%)'
                : 'Application Locked (Requires 80%+ Skill Match)'}
            </div>
            <p className="text-xs opacity-90 mt-0.5">
              {isEligibleToApply
                ? 'Your resume and profile reach the recruiter minimum ATS match score. You can apply directly!'
                : `You currently match ${analysis.overallMatchScore}%. Review the skill gap action plan below to learn missing skills and boost your match.`}
            </p>
          </div>
        </div>

        <div>
          {hasApplied ? (
            <span className="px-4 py-2 bg-emerald-100 text-emerald-800 border border-emerald-300 text-xs font-bold rounded-xl flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              Applied
            </span>
          ) : isEligibleToApply ? (
            <button
              id={`apply-job-now-btn-${job.id}`}
              onClick={onApplyClick}
              className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-sm flex items-center gap-2 transition whitespace-nowrap"
            >
              <span>1-Click Apply</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <span className="px-4 py-2 bg-white text-slate-500 border border-slate-200 text-xs font-semibold rounded-xl flex items-center gap-1.5 whitespace-nowrap">
              <Lock className="w-3.5 h-3.5 text-amber-600" />
              Need {(80 - analysis.overallMatchScore)}% More
            </span>
          )}
        </div>
      </div>

      {activeSubTab === 'detailed_jd' ? (
        /* Detailed Job Description Reading for Students */
        <div className="space-y-4 animate-fade-in">
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-emerald-600" />
                <h3 className="font-bold text-slate-900 text-sm">Official Job Description & Candidate Guide</h3>
              </div>
              <span className="text-[11px] text-slate-500 font-mono">
                Salary: {job.salaryRange}
              </span>
            </div>

            {/* Render Detailed Description with clean markdown formatting */}
            <div className="text-xs text-slate-700 leading-relaxed space-y-3 font-sans whitespace-pre-line bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
              {job.detailedDescription || job.description}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-xs">
              <div className="p-3 bg-white rounded-xl border border-slate-200">
                <div className="font-bold text-slate-800 mb-1">Required Skills:</div>
                <div className="flex flex-wrap gap-1">
                  {job.requiredSkills.map((sk, idx) => (
                    <span key={idx} className="px-2 py-0.5 bg-indigo-50 text-indigo-700 font-semibold rounded text-[11px] border border-indigo-200">
                      {sk}
                    </span>
                  ))}
                </div>
              </div>

              {job.niceToHaveSkills && job.niceToHaveSkills.length > 0 && (
                <div className="p-3 bg-white rounded-xl border border-slate-200">
                  <div className="font-bold text-slate-800 mb-1">Nice-to-Have Skills:</div>
                  <div className="flex flex-wrap gap-1">
                    {job.niceToHaveSkills.map((sk, idx) => (
                      <span key={idx} className="px-2 py-0.5 bg-slate-100 text-slate-600 font-medium rounded text-[11px] border border-slate-200">
                        {sk}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        /* Full Multi-Area Hybrid Skill Gap Breakdown */
        <div className="space-y-6">
          {/* Qualification Cap Alert (when Education / Experience / Core Skill gap caps score below 80%) */}
          {analysis.qualificationCapReason && (
            <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-2.5 text-xs text-rose-900">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold">Qualification Guardrail Applied: </span>
                <span>{analysis.qualificationCapReason}</span>
              </div>
            </div>
          )}

          {/* 5-Dimension Hybrid Scorecard */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              <div className="text-[11px] text-slate-500 font-medium mb-1">Core &amp; JD Skills (35%)</div>
              <div className="text-lg font-bold text-slate-900 font-mono">
                {analysis.dimensionScores?.skillsScore ?? analysis.keywordMatchScore}%
              </div>
              <div className="w-full bg-slate-200 h-1.5 rounded-full mt-2 overflow-hidden">
                <div
                  className="bg-indigo-600 h-full"
                  style={{ width: `${analysis.dimensionScores?.skillsScore ?? analysis.keywordMatchScore}%` }}
                />
              </div>
            </div>

            <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              <div className="text-[11px] text-slate-500 font-medium mb-1">Semantic Fit (25%)</div>
              <div className="text-lg font-bold text-slate-900 font-mono">{analysis.semanticMatchScore}%</div>
              <div className="w-full bg-slate-200 h-1.5 rounded-full mt-2 overflow-hidden">
                <div className="bg-blue-600 h-full" style={{ width: `${analysis.semanticMatchScore}%` }} />
              </div>
            </div>

            <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              <div className="text-[11px] text-slate-500 font-medium mb-1">Experience (20%)</div>
              <div className="text-lg font-bold text-slate-900 font-mono flex items-center gap-1">
                <span>{analysis.experienceMatch.candidateYears}/{analysis.experienceMatch.requiredYears}y</span>
                {analysis.experienceMatch.isMet ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 inline shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-amber-600 inline shrink-0" />
                )}
              </div>
              <div className="w-full bg-slate-200 h-1.5 rounded-full mt-2 overflow-hidden">
                <div
                  className={`h-full ${analysis.experienceMatch.isMet ? 'bg-emerald-500' : 'bg-amber-500'}`}
                  style={{ width: `${analysis.dimensionScores?.experienceScore ?? (analysis.experienceMatch.isMet ? 95 : 55)}%` }}
                />
              </div>
            </div>

            <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              <div className="text-[11px] text-slate-500 font-medium mb-1">Education (15%)</div>
              <div className="text-lg font-bold text-slate-900 font-mono flex items-center gap-1">
                <span>{analysis.dimensionScores?.educationScore ?? 85}%</span>
                {analysis.educationMatch?.isMet !== false ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 inline shrink-0" />
                ) : (
                  <XCircle className="w-4 h-4 text-rose-600 inline shrink-0" />
                )}
              </div>
              <div className="text-[10px] text-slate-500 truncate mt-1">
                {analysis.educationMatch?.candidateHighestDegree || 'Profile Degree'}
              </div>
            </div>

            <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 col-span-2 sm:col-span-1">
              <div className="text-[11px] text-slate-500 font-medium mb-1">Proof &amp; Role Fit</div>
              <div className="text-lg font-bold text-slate-900 font-mono">
                {analysis.dimensionScores?.practicalProofScore ?? 75}%
              </div>
              <div className="text-[10px] text-slate-500 truncate mt-1">
                {analysis.roleAndLocationMatch?.locationStatus || 'Checked'}
              </div>
            </div>
          </div>

          {/* Multi-Area Gap Diagnosis Panel */}
          {analysis.gapSummaryList && analysis.gapSummaryList.length > 0 && (
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Full Profile vs Full Job Gap Diagnosis</span>
                </h3>
                <span className="text-[11px] text-slate-500">
                  Evaluates skills, JD prose, experience, education, projects, certifications &amp; location
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {analysis.gapSummaryList.map((diag, idx) => (
                  <div
                    key={idx}
                    className={`p-3 rounded-xl border bg-white space-y-1.5 ${
                      diag.status === 'Gap'
                        ? 'border-rose-200'
                        : diag.status === 'Partial'
                        ? 'border-amber-200'
                        : 'border-emerald-200'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-900">{diag.title}</span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="font-mono text-[11px] font-bold text-slate-600">{diag.score}%</span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            diag.status === 'Met'
                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                              : diag.status === 'Partial'
                              ? 'bg-amber-100 text-amber-800 border border-amber-200'
                              : 'bg-rose-100 text-rose-800 border border-rose-200'
                          }`}
                        >
                          {diag.status}
                        </span>
                      </div>
                    </div>
                    <p className="text-[11px] text-slate-600 leading-relaxed">{diag.detail}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Required, Description-Extracted & Nice-to-have Skill Matrix */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Required & JD-Extracted Skills Matrix */}
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                <Target className="w-3.5 h-3.5 text-indigo-600" />
                Required &amp; JD-Extracted Skills Analysis
              </h3>

              <div>
                <div className="text-[11px] text-emerald-700 font-bold mb-1.5 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Matched Required Skills ({analysis.matchedRequiredSkills.length}):
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {analysis.matchedRequiredSkills.length === 0 ? (
                    <span className="text-xs text-slate-500 italic">None matched yet</span>
                  ) : (
                    analysis.matchedRequiredSkills.map((sk, i) => (
                      <span
                        key={i}
                        className="px-2.5 py-1 bg-emerald-100 text-emerald-800 border border-emerald-300 rounded-lg text-xs font-semibold flex items-center gap-1"
                      >
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                        {sk}
                      </span>
                    ))
                  )}
                </div>
              </div>

              <div>
                <div className="text-[11px] text-rose-700 font-bold mb-1.5 flex items-center gap-1">
                  <XCircle className="w-3.5 h-3.5" />
                  Missing Required Skills ({analysis.missingRequiredSkills.length}):
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {analysis.missingRequiredSkills.length === 0 ? (
                    <span className="text-xs text-emerald-700 font-bold">All required skills matched!</span>
                  ) : (
                    analysis.missingRequiredSkills.map((sk, i) => (
                      <span
                        key={i}
                        className="px-2.5 py-1 bg-rose-100 text-rose-800 border border-rose-300 rounded-lg text-xs font-semibold flex items-center gap-1"
                      >
                        <XCircle className="w-3 h-3 text-rose-600" />
                        {sk}
                      </span>
                    ))
                  )}
                </div>
              </div>

              {(analysis.extractedJobSkillsFromDescription?.length || 0) > 0 && (
                <div className="pt-2 border-t border-slate-200 space-y-1.5">
                  <div className="text-[11px] text-indigo-800 font-bold">
                    Additional Competencies Detected in Job Description Text:
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(analysis.matchedImplicitSkills || []).map((sk, i) => (
                      <span
                        key={`imp_m_${i}`}
                        className="px-2 py-0.5 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded text-[11px] font-semibold"
                      >
                        ✓ {sk}
                      </span>
                    ))}
                    {(analysis.missingImplicitSkills || []).map((sk, i) => (
                      <span
                        key={`imp_miss_${i}`}
                        className="px-2 py-0.5 bg-amber-50 text-amber-800 border border-amber-200 rounded text-[11px] font-semibold"
                      >
                        Gap: {sk}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Education, Practical Proof & Nice-to-Have Matrix */}
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                <GraduationCap className="w-3.5 h-3.5 text-blue-600" />
                Credentials, Practical Proof &amp; Bonus Skills
              </h3>

              {analysis.educationMatch && (
                <div className="p-2.5 bg-white rounded-xl border border-slate-200 text-[11px] space-y-1">
                  <div className="flex items-center justify-between font-bold text-slate-800">
                    <span>Education Match ({analysis.educationMatch.score}%)</span>
                    <span className={analysis.educationMatch.isMet ? 'text-emerald-700' : 'text-rose-700'}>
                      {analysis.educationMatch.isMet ? 'Requirement Met' : 'Gap Detected'}
                    </span>
                  </div>
                  <div className="text-slate-600">
                    Required: <strong>{analysis.educationMatch.requiredLevel}</strong> • Your Profile:{' '}
                    <strong>{analysis.educationMatch.candidateHighestDegree}</strong>
                    {analysis.educationMatch.candidateField && analysis.educationMatch.candidateField !== 'Not Specified'
                      ? ` (${analysis.educationMatch.candidateField})`
                      : ''}
                  </div>
                </div>
              )}

              {analysis.practicalProofMatch && (
                <div className="p-2.5 bg-white rounded-xl border border-slate-200 text-[11px] space-y-1">
                  <div className="font-bold text-slate-800">
                    Projects &amp; Certifications Proof ({analysis.practicalProofMatch.score}%)
                  </div>
                  <div className="text-slate-600">
                    {analysis.practicalProofMatch.relevantProjects.length > 0
                      ? `Matching Projects: ${analysis.practicalProofMatch.relevantProjects.join(', ')}`
                      : 'No directly matching projects linked yet.'}
                  </div>
                  {analysis.practicalProofMatch.relevantCertifications.length > 0 && (
                    <div className="text-emerald-700 font-semibold">
                      Relevant Certifications: {analysis.practicalProofMatch.relevantCertifications.join(', ')}
                    </div>
                  )}
                </div>
              )}

              <div>
                <div className="text-[11px] text-emerald-700 font-bold mb-1.5 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Matched Bonus Skills ({analysis.matchedNiceSkills.length}):
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {analysis.matchedNiceSkills.length === 0 ? (
                    <span className="text-xs text-slate-500 italic">None matched</span>
                  ) : (
                    analysis.matchedNiceSkills.map((sk, i) => (
                      <span
                        key={i}
                        className="px-2.5 py-1 bg-blue-100 text-blue-800 border border-blue-300 rounded-lg text-xs font-semibold"
                      >
                        {sk}
                      </span>
                    ))
                  )}
                </div>
              </div>

              {analysis.missingNiceSkills.length > 0 && (
                <div>
                  <div className="text-[11px] text-slate-600 font-bold mb-1.5 flex items-center gap-1">
                    <HelpCircle className="w-3.5 h-3.5 text-slate-500" />
                    Optional Skill Extensions ({analysis.missingNiceSkills.length}):
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {analysis.missingNiceSkills.map((sk, i) => (
                      <span
                        key={i}
                        className="px-2.5 py-1 bg-slate-100 text-slate-600 border border-slate-200 rounded-lg text-xs font-semibold"
                      >
                        {sk}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* AI Skill Gap Action Roadmap */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-indigo-600" />
                  <span>Skill &amp; Profile Gap Action Plan</span>
                </h3>
                <p className="text-xs text-slate-500 font-medium mt-0.5">
                  Automated Hybrid Career Bridge Strategy
                </p>
              </div>

              {onOpenRoadmap && (
                <button
                  type="button"
                  id={`skill-gap-launch-roadmap-${job.id}`}
                  onClick={() => onOpenRoadmap(job)}
                  className="px-3.5 py-2 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-sm transition shrink-0"
                >
                  <Network className="w-4 h-4 text-amber-300" />
                  <span>Launch Interactive Career Mindmap</span>
                </button>
              )}
            </div>

            <p className="text-xs text-slate-700 bg-white p-3 rounded-xl border border-slate-200 leading-relaxed font-sans">
              {analysis.aiFeedback}
            </p>

            {analysis.bridgeActionPlan.length > 0 && (
              <div className="space-y-2">
                {analysis.bridgeActionPlan.map((item, idx) => (
                  <div
                    key={idx}
                    className="p-3 bg-white rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center space-x-2">
                        <span className="font-bold text-slate-900">{item.missingSkill}</span>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            item.importance === 'Critical'
                              ? 'bg-rose-100 text-rose-800 border border-rose-300'
                              : item.importance === 'Recommended'
                              ? 'bg-amber-100 text-amber-800 border border-amber-300'
                              : 'bg-blue-100 text-blue-800 border border-blue-300'
                          }`}
                        >
                          {item.importance}
                        </span>
                      </div>
                      <div className="text-slate-600">{item.learningAction}</div>
                    </div>

                    {item.estimatedHours > 0 && (
                      <div className="flex items-center space-x-2 text-slate-600 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200 shrink-0 font-medium">
                        <Clock className="w-3.5 h-3.5 text-indigo-600" />
                        <span>Est. ~{item.estimatedHours} hrs</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

    </div>
  );
};
