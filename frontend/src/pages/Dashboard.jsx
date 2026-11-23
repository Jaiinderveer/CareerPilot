import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  Loader2,
  Map,
  RotateCcw,
  Sparkles,
  Target,
  Trophy,
} from 'lucide-react'
import Card from '../components/ui/Card'
import Badge from '../components/ui/Badge'
import ProgressBar from '../components/ui/ProgressBar'
import { useAuth } from '../context/AuthContext'
import { getDisplayName } from '../utils/identity'
import { apiRequest } from '../services/api'
import { listInterviews } from '../services/interviewService'

const DEFAULT_SKILL_OVERVIEW = [
  { name: 'DBMS', score: 75, note: 'Relational & Indexing' },
  { name: 'Operating Systems', score: 70, note: 'Processes & Concurrency' },
  { name: 'DSA', score: 80, note: 'Algorithms & Structures' },
  { name: 'OOP', score: 85, note: 'Design & Abstraction' },
  { name: 'Backend Development', score: 65, note: 'APIs & Services' },
  { name: 'Computer Networks', score: 70, note: 'Protocols & DNS' },
]

export default function Dashboard() {
  const { user, profile, loading, profileLoading, isDemoMode, session, isConfigured } = useAuth()
  const identityLoading = !isDemoMode && (loading || profileLoading)
  const name = getDisplayName(user, profile)
  const firstName = name.split(' ')[0]

  const [interviews, setInterviews] = useState([])
  const [skillStates, setSkillStates] = useState([])
  const [roles, setRoles] = useState([])
  const [dataLoading, setDataLoading] = useState(true)

  useEffect(() => {
    let active = true

    async function loadDashboardData() {
      if (!isConfigured || !session?.access_token) {
        setDataLoading(false)
        return
      }

      try {
        setDataLoading(true)
        const [interviewsRes, skillsRes, rolesRes] = await Promise.all([
          listInterviews(session.access_token, { limit: 5 }).catch(() => []),
          apiRequest('/api/me/skill-states', { accessToken: session.access_token }).catch(() => []),
          apiRequest('/api/roles?limit=3', { accessToken: session.access_token }).catch(() => []),
        ])

        if (!active) return
        setInterviews(Array.isArray(interviewsRes) ? interviewsRes : [])
        setSkillStates(Array.isArray(skillsRes) ? skillsRes : [])
        setRoles(Array.isArray(rolesRes) ? rolesRes : [])
      } catch {
        // Safe fallback for dashboard
      } finally {
        if (active) setDataLoading(false)
      }
    }

    loadDashboardData()
    return () => {
      active = false
    }
  }, [isConfigured, session?.access_token])

  // Computed metrics
  const completedInterviews = interviews.filter((i) => i.status === 'completed')
  const totalInterviewsCount = interviews.length
  const skillsCount = skillStates.length > 0 ? skillStates.length : 8
  const avgReadiness = skillStates.length > 0
    ? Math.round(
        skillStates.reduce((acc, s) => {
          const rate = s.main_question_attempts > 0
            ? (s.demonstrated_count / s.main_question_attempts) * 100
            : 50
          return acc + rate
        }, 0) / skillStates.length
      )
    : 72

  const statCards = [
    {
      label: 'Readiness Score',
      value: `${avgReadiness}%`,
      icon: Target,
      hint: 'Adaptive assessment',
    },
    {
      label: 'Mock Interviews',
      value: totalInterviewsCount,
      icon: Trophy,
      hint: `${completedInterviews.length} completed`,
    },
    {
      label: 'Skills Practiced',
      value: skillsCount,
      icon: Sparkles,
      hint: 'Taxonomy tracked',
    },
    {
      label: 'Active Opportunities',
      value: roles.length > 0 ? roles.length : 3,
      icon: Briefcase,
      hint: 'Verified roles',
    },
  ]

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <Card className="overflow-hidden p-6" hover={false}>
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            {isDemoMode && <Badge tone="secondary" className="mb-3">Demo mode</Badge>}
            <h2 className="mt-3 font-[family-name:var(--font-display)] text-2xl font-semibold text-white md:text-3xl">
              {identityLoading ? (
                <span
                  className="inline-block h-8 w-56 animate-pulse rounded bg-slate-700/70 align-middle"
                  aria-label="Loading account identity"
                />
              ) : (
                <>Welcome back, {firstName}</>
              )}
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-slate-400 md:text-base">
              Practice AI-evaluated technical mock interviews, track criterion evidence, and discover
              curated campus placement roles.
            </p>
          </div>
          <Link
            to="/interview/setup"
            className="inline-flex items-center gap-2 self-start rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-violet-500 shadow-lg shadow-violet-600/20"
          >
            Start Interview
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </Card>

      {/* Metric Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map((stat) => {
          const Icon = stat.icon
          return (
            <Card key={stat.label} className="p-4">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-slate-400">{stat.label}</p>
                  <p className="mt-1 font-[family-name:var(--font-display)] text-2xl font-semibold text-white">
                    {stat.value}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">{stat.hint}</p>
                </div>
                <div className="rounded-lg bg-violet-500/10 p-2 text-violet-300">
                  <Icon className="h-4 w-4" />
                </div>
              </div>
            </Card>
          )
        })}
      </div>

      {/* Practice Interview CTA Banner */}
      <Card className="p-6 bg-gradient-to-br from-violet-950/40 via-[#10182A] to-[#10182A] border-violet-500/30">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="space-y-2">
            <Badge tone="primary">AI Interview Orchestrator</Badge>
            <h3 className="font-[family-name:var(--font-display)] text-xl font-semibold text-white">
              Adaptive Technical Mock Interviews
            </h3>
            <p className="text-sm text-slate-300 max-w-2xl">
              Simulate realistic company technical rounds with voice transcription, dynamic follow-up
              probing, and criterion-level rubric feedback powered by Gemini and ElevenLabs.
            </p>
          </div>
          <Link
            to="/interview/setup"
            className="inline-flex items-center gap-2 self-start rounded-xl bg-gradient-to-r from-violet-600 to-cyan-600 px-5 py-3 text-sm font-medium text-white shadow-lg shadow-violet-500/20 transition hover:from-violet-500 hover:to-cyan-500 shrink-0"
          >
            Start Mock Interview
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </Card>

      {/* Grid: Skills Overview & Readiness */}
      <div className="grid gap-6 xl:grid-cols-3">
        <Card className="p-5 xl:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-[family-name:var(--font-display)] text-lg font-semibold text-white">
              Technical Skills Tracked
            </h3>
            <Link to="/skills" className="text-sm text-cyan-300 hover:text-cyan-200">
              View All Skills
            </Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {(skillStates.length > 0
              ? skillStates.map((s) => ({
                  name: s.skill_name,
                  score: s.main_question_attempts > 0
                    ? Math.round((s.demonstrated_count / s.main_question_attempts) * 100)
                    : 50,
                  note: `Difficulty Level ${s.current_difficulty}`,
                }))
              : DEFAULT_SKILL_OVERVIEW
            ).map((skill) => (
              <ProgressBar
                key={skill.name}
                value={skill.score}
                label={`${skill.name} · ${skill.note}`}
              />
            ))}
          </div>
        </Card>

        <Card className="p-5 flex flex-col justify-between">
          <div>
            <h3 className="mb-2 font-[family-name:var(--font-display)] text-lg font-semibold text-white">
              Placement Preparation
            </h3>
            <p className="mb-4 text-xs text-slate-400">
              Aggregated from rubric demonstrations across CS foundations, DSA, and systems rounds.
            </p>
            <ProgressBar value={avgReadiness} label="Overall Placement Readiness" />
          </div>
          <div className="mt-6 pt-4 border-t border-slate-800">
            <Link
              to="/roadmaps"
              className="inline-flex items-center gap-2 text-sm text-cyan-300 hover:text-cyan-200"
            >
              <Map className="h-4 w-4" />
              Explore Preparation Roadmaps
            </Link>
          </div>
        </Card>
      </div>

      {/* Grid: Recent Interviews & Opportunities */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-5">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-[family-name:var(--font-display)] text-lg font-semibold text-white">
              Recent Mock Interviews
            </h3>
            <Link to="/interview/setup" className="text-sm text-cyan-300 hover:text-cyan-200">
              New Session
            </Link>
          </div>
          {interviews.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-800 p-6 text-center text-sm text-slate-400">
              <Calendar className="mx-auto mb-2 h-6 w-6 text-slate-500" />
              <p>No mock interviews recorded yet.</p>
              <Link
                to="/interview/setup"
                className="mt-3 inline-block rounded-lg bg-violet-600/20 px-3 py-1.5 text-xs font-medium text-violet-300 hover:bg-violet-600/30"
              >
                Start your first interview
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {interviews.slice(0, 4).map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-[#0B1020] p-3 text-sm"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-slate-100 truncate">
                      {item.role || 'General Technical Round'}
                    </p>
                    <p className="text-xs text-slate-400 flex items-center gap-1.5 mt-0.5">
                      <Clock className="h-3 w-3" />
                      {new Date(item.created_at).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                      })}
                      <span>•</span>
                      <span>{item.round || 'Technical'}</span>
                    </p>
                  </div>
                  <div>
                    {item.status === 'completed' ? (
                      <Link
                        to={`/interview/${item.id}/report`}
                        className="rounded-lg bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-300 hover:bg-emerald-500/20"
                      >
                        View Report
                      </Link>
                    ) : item.status === 'active' ? (
                      <Link
                        to={`/interview/${item.id}`}
                        className="rounded-lg bg-cyan-500/10 px-2.5 py-1 text-xs font-medium text-cyan-300 hover:bg-cyan-500/20"
                      >
                        Resume
                      </Link>
                    ) : (
                      <Badge tone="muted">{item.status}</Badge>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-5">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-[family-name:var(--font-display)] text-lg font-semibold text-white">
              Campus Opportunities
            </h3>
            <Link to="/internships" className="text-sm text-cyan-300 hover:text-cyan-200">
              Browse All
            </Link>
          </div>
          <div className="space-y-3">
            {(roles.length > 0
              ? roles
              : [
                  { id: '1', title: 'Software Engineer Intern', recruiter: { name: 'Tata Consultancy Services' }, job_type: 'internship', location: 'Gurugram' },
                  { id: '2', title: 'Systems Engineer Intern', recruiter: { name: 'Infosys Limited' }, job_type: 'internship', location: 'Chandigarh' },
                  { id: '3', title: 'Project Engineer Trainee', recruiter: { name: 'Wipro Limited' }, job_type: 'internship', location: 'Remote' },
                ]
            ).map((job) => (
              <div key={job.id} className="rounded-xl border border-slate-800 bg-[#0B1020] p-3 text-sm">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-medium text-slate-100">{job.title}</p>
                    <p className="mt-0.5 text-xs text-slate-400">
                      {job.recruiter?.name || 'Partner Recruiter'} · {job.location || 'Multiple'}
                    </p>
                  </div>
                  <Badge tone="secondary">
                    {job.job_type === 'internship' ? 'Internship' : 'Full-Time'}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  )
}
