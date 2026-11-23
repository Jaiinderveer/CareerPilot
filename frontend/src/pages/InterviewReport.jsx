import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  HelpCircle,
  RotateCcw,
  Sparkles,
  TrendingUp,
  BookOpen,
  Calendar,
  Clock,
  Building2,
  Loader2,
} from 'lucide-react'
import Card from '../components/ui/Card'
import Badge from '../components/ui/Badge'
import ProgressBar from '../components/ui/ProgressBar'
import { useAuth } from '../context/AuthContext'
import {
  fetchInterview,
  fetchInterviewReport,
  isMockInterviewId,
} from '../services/interviewService'

const MOCK_REPORT = {
  id: 'mock-report-default',
  overall_summary:
    'Demonstrated solid foundational technical knowledge with structured reasoning. Articulated system design and core algorithmic trade-offs effectively, with clear opportunities for deeper edge-case analysis.',
  overall_score: 0.82,
  topic_results: {
    'DBMS': {
      questions_asked: 2,
      average_score: 0.85,
      demonstrated_criteria: ['index_purpose', 'query_performance'],
      missing_criteria: ['btree_structure'],
    },
    'Operating Systems': {
      questions_asked: 1,
      average_score: 0.80,
      demonstrated_criteria: ['process_vs_thread', 'memory_isolation'],
      missing_criteria: [],
    },
    'DSA': {
      questions_asked: 1,
      average_score: 0.80,
      demonstrated_criteria: ['binary_search_complexity', 'precondition_sorted'],
      missing_criteria: [],
    },
  },
  strengths: [
    'Clear and structured conceptual explanations',
    'Good understanding of concurrency and process memory isolation',
    'Accurate algorithmic complexity analysis',
  ],
  weaknesses: [
    'Could elaborate more on underlying storage data structures (e.g. B-Trees)',
    'Practical index maintenance trade-offs under write-heavy loads',
  ],
  recommendations: [
    'Practice explaining B-tree vs. Hash indexing mechanisms',
    'Review database transaction isolation levels and concurrency anomalies',
    'Simulate system design scenarios with high write throughput',
  ],
  generated_at: new Date().toISOString(),
}

export default function InterviewReport() {
  const { interviewId } = useParams()
  const { session, isDemoMode } = useAuth()
  const [report, setReport] = useState(null)
  const [interview, setInterview] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    let active = true

    async function loadReport() {
      if (!interviewId) return

      if (isDemoMode || isMockInterviewId(interviewId)) {
        setReport({ ...MOCK_REPORT, interview_id: interviewId })
        setInterview({
          id: interviewId,
          role: 'Full-Stack Developer Intern',
          round: 'Technical Round 1',
          duration_minutes: 30,
          status: 'completed',
          company: { name: 'Acme Software Labs' },
          started_at: new Date(Date.now() - 30 * 60000).toISOString(),
          ended_at: new Date().toISOString(),
        })
        setLoading(false)
        return
      }

      try {
        setLoading(true)
        setError(null)

        const [interviewData, reportData] = await Promise.all([
          fetchInterview(session?.access_token, interviewId).catch(() => null),
          fetchInterviewReport(session?.access_token, interviewId),
        ])

        if (!active) return
        setInterview(interviewData)
        setReport(reportData)
      } catch (err) {
        if (!active) return
        setError(err.message || 'Unable to load interview report.')
      } finally {
        if (active) setLoading(false)
      }
    }

    loadReport()
    return () => {
      active = false
    }
  }, [interviewId, session?.access_token, isDemoMode])

  if (loading) {
    return (
      <div className="flex min-h-[24rem] flex-col items-center justify-center space-y-4 text-slate-400">
        <Loader2 className="h-8 w-8 animate-spin text-violet-400" />
        <p className="text-sm">Generating and loading your interview performance report…</p>
      </div>
    )
  }

  if (error || !report) {
    return (
      <div className="mx-auto max-w-2xl space-y-6 text-center">
        <Card className="p-8">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-500/10 text-red-400">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <h2 className="text-xl font-bold text-white">Report Not Available</h2>
          <p className="mt-2 text-sm text-slate-400">
            {error || 'The report for this interview could not be loaded.'}
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link
              to="/dashboard"
              className="rounded-xl border border-slate-700 bg-[#0B1020] px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:bg-slate-800"
            >
              Back to Dashboard
            </Link>
            <Link
              to="/interview/setup"
              className="rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-violet-500"
            >
              Start New Interview
            </Link>
          </div>
        </Card>
      </div>
    )
  }

  const scorePercentage = report.overall_score != null ? Math.round(report.overall_score * 100) : null
  const companyName = interview?.company?.name || 'Technical Interview'
  const roleName = interview?.role || 'Software Engineering'
  const roundName = interview?.round || 'Technical'

  return (
    <div className="mx-auto max-w-5xl space-y-8 pb-12">
      {/* Header & Meta */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-slate-200"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Dashboard
            </Link>
          </div>
          <h1 className="mt-2 font-[family-name:var(--font-display)] text-2xl font-bold text-white md:text-3xl">
            Interview Evaluation Report
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            {companyName} · {roleName} ({roundName})
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            to="/interview/setup"
            className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-medium text-white shadow-lg shadow-violet-500/20 transition hover:bg-violet-500"
          >
            <RotateCcw className="h-4 w-4" />
            Practice Again
          </Link>
        </div>
      </div>

      {/* Meta Bar */}
      <div className="flex flex-wrap items-center gap-4 rounded-xl border border-slate-800 bg-[#0B1020] px-4 py-3 text-xs text-slate-400 sm:text-sm">
        <span className="inline-flex items-center gap-1.5">
          <Building2 className="h-4 w-4 text-cyan-400" />
          {companyName}
        </span>
        <span className="text-slate-700">•</span>
        <span className="inline-flex items-center gap-1.5">
          <Clock className="h-4 w-4 text-cyan-400" />
          {interview?.duration_minutes ? `${interview.duration_minutes} min target` : 'Standard'}
        </span>
        <span className="text-slate-700">•</span>
        <span className="inline-flex items-center gap-1.5">
          <Calendar className="h-4 w-4 text-cyan-400" />
          {new Date(report.generated_at).toLocaleDateString('en-IN', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
          })}
        </span>
        <span className="text-slate-700">•</span>
        <Badge tone="success">Completed</Badge>
      </div>

      {/* Overall Score & Summary */}
      <Card className="p-6 md:p-8 bg-gradient-to-br from-violet-950/30 via-[#10182A] to-[#10182A] border-violet-500/20">
        <div className="grid gap-6 md:grid-cols-12 md:items-center">
          <div className="flex flex-col items-center justify-center text-center md:col-span-4 md:border-r md:border-slate-800 md:pr-6">
            <div className="relative mb-3 flex h-28 w-28 items-center justify-center rounded-full border-4 border-violet-500/30 bg-violet-500/10">
              <Award className="absolute -top-2 -right-1 h-6 w-6 text-amber-400" />
              <div className="text-center">
                <span className="font-[family-name:var(--font-display)] text-3xl font-bold text-white">
                  {scorePercentage !== null ? `${scorePercentage}%` : 'N/A'}
                </span>
                <span className="block text-[11px] font-medium tracking-wide uppercase text-slate-400">
                  Readiness
                </span>
              </div>
            </div>
            <p className="text-xs text-slate-400">Criterion-weighted rubric assessment</p>
          </div>

          <div className="space-y-3 md:col-span-8">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-violet-400" />
              <h2 className="font-[family-name:var(--font-display)] text-lg font-semibold text-white">
                Executive Assessment
              </h2>
            </div>
            <p className="text-sm leading-relaxed text-slate-300 md:text-base">
              {report.overall_summary}
            </p>
          </div>
        </div>
      </Card>

      {/* Topic-Level Breakdown */}
      {report.topic_results && Object.keys(report.topic_results).length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-[family-name:var(--font-display)] text-xl font-semibold text-white">
              Performance by Topic
            </h2>
            <span className="text-xs text-slate-400">Evaluated against structured rubrics</span>
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {Object.entries(report.topic_results).map(([topic, res]) => {
              const avgScore = res.average_score != null ? Math.round(res.average_score * 100) : null
              return (
                <Card key={topic} className="p-5 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-[family-name:var(--font-display)] text-base font-semibold text-white">
                        {topic}
                      </h3>
                      <span className="rounded-lg bg-[#0B1020] px-2 py-0.5 text-xs font-semibold text-cyan-300">
                        {avgScore !== null ? `${avgScore}%` : 'Assessed'}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-400">
                      {res.questions_asked} question{res.questions_asked > 1 ? 's' : ''} asked
                    </p>

                    <div className="mt-4 space-y-2">
                      {res.demonstrated_criteria?.length > 0 && (
                        <div>
                          <p className="text-[11px] font-medium uppercase tracking-wider text-emerald-400">
                            Demonstrated
                          </p>
                          <div className="mt-1 flex flex-wrap gap-1">
                            {res.demonstrated_criteria.map((crit) => (
                              <Badge key={crit} tone="success" className="text-[11px]">
                                {crit.replace(/_/g, ' ')}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      )}

                      {res.missing_criteria?.length > 0 && (
                        <div className="pt-2">
                          <p className="text-[11px] font-medium uppercase tracking-wider text-amber-400">
                            Areas to clarify
                          </p>
                          <div className="mt-1 flex flex-wrap gap-1">
                            {res.missing_criteria.map((crit) => (
                              <Badge key={crit} tone="warning" className="text-[11px]">
                                {crit.replace(/_/g, ' ')}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {avgScore !== null && (
                    <div className="mt-5 pt-3 border-t border-slate-800">
                      <ProgressBar value={avgScore} />
                    </div>
                  )}
                </Card>
              )
            })}
          </div>
        </div>
      )}

      {/* Strengths & Weaknesses */}
      <div className="grid gap-6 md:grid-cols-2">
        <Card className="p-6">
          <div className="mb-4 flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-emerald-400" />
            <h2 className="font-[family-name:var(--font-display)] text-lg font-semibold text-white">
              Demonstrated Strengths
            </h2>
          </div>
          <ul className="space-y-3">
            {report.strengths?.map((strength, index) => (
              <li key={index} className="flex items-start gap-2.5 text-sm text-slate-300">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
                <span>{strength}</span>
              </li>
            ))}
          </ul>
        </Card>

        <Card className="p-6">
          <div className="mb-4 flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-amber-400" />
            <h2 className="font-[family-name:var(--font-display)] text-lg font-semibold text-white">
              Areas for Improvement
            </h2>
          </div>
          <ul className="space-y-3">
            {report.weaknesses?.map((weakness, index) => (
              <li key={index} className="flex items-start gap-2.5 text-sm text-slate-300">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400" />
                <span>{weakness}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      {/* Recommendations */}
      {report.recommendations?.length > 0 && (
        <Card className="p-6">
          <div className="mb-4 flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-cyan-400" />
            <h2 className="font-[family-name:var(--font-display)] text-lg font-semibold text-white">
              Targeted Practice Recommendations
            </h2>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
            {report.recommendations.map((rec, index) => (
              <div
                key={index}
                className="rounded-xl border border-slate-800 bg-[#0B1020] p-4 text-sm text-slate-300"
              >
                <span className="mb-1 block font-mono text-xs font-semibold text-cyan-400">
                  0{index + 1}
                </span>
                {rec}
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Action Footer */}
      {(() => {
        const topicEntries = Object.entries(report.topic_results || {})
        const lowestTopic = topicEntries.length > 0
          ? [...topicEntries].sort((a, b) => (a[1].average_score || 0) - (b[1].average_score || 0))[0]
          : null
        const weakestSkill = lowestTopic ? lowestTopic[0] : (report.weaknesses?.[0] ? 'Technical Fundamentals' : null)

        return (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-end">
            {weakestSkill && (
              <Link
                to={`/interview/setup?skill=${encodeURIComponent(weakestSkill)}`}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-5 py-2.5 text-center text-sm font-semibold text-amber-200 transition hover:bg-amber-500/20"
              >
                <Sparkles className="h-4 w-4 text-amber-400" />
                <span>Practice Weakest Skill ({weakestSkill})</span>
              </Link>
            )}
            <Link
              to="/dashboard"
              className="rounded-xl border border-slate-700 bg-[#0B1020] px-5 py-2.5 text-center text-sm font-medium text-slate-200 transition hover:bg-slate-800"
            >
              Back to Dashboard
            </Link>
            <Link
              to="/interview/setup"
              className="rounded-xl bg-violet-600 px-5 py-2.5 text-center text-sm font-medium text-white shadow-lg shadow-violet-500/20 transition hover:bg-violet-500"
            >
              Start Another Mock Interview
            </Link>
          </div>
        )
      })()}
    </div>
  )
}
