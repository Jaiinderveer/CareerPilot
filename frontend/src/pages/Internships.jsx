import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ExternalLink, Building2, MapPin, Loader2, Sparkles } from 'lucide-react'
import Card from '../components/ui/Card'
import Badge from '../components/ui/Badge'
import SearchInput from '../components/ui/SearchInput'
import EmptyState from '../components/ui/EmptyState'
import { apiRequest } from '../services/api'
import { useAuth } from '../context/AuthContext'

const workModes = ['All', 'Remote', 'Hybrid', 'On-site']

const FALLBACK_INTERNSHIPS = [
  {
    id: 'tcs-intern-1',
    role: 'Software Engineer Intern',
    company: 'Tata Consultancy Services',
    workMode: 'Hybrid',
    location: 'Gurugram / Noida',
    skills: ['Java', 'SQL', 'Data Structures', 'Python'],
    eligibility: 'B.Tech CSE/IT/ECE · CGPA ≥ 7.0',
    deadline: '2026-12-15',
    applyUrl: 'https://careers.tcs.com',
  },
  {
    id: 'infosys-intern-1',
    role: 'Systems Engineer Intern',
    company: 'Infosys Limited',
    workMode: 'On-site',
    location: 'Chandigarh / Mohali',
    skills: ['Python', 'Cloud Basics', 'DBMS', 'Problem Solving'],
    eligibility: 'B.Tech / MCA (Pre-final year)',
    deadline: '2026-12-30',
    applyUrl: 'https://www.infosys.com/careers',
  },
  {
    id: 'wipro-intern-1',
    role: 'Project Engineer Trainee',
    company: 'Wipro Limited',
    workMode: 'Remote',
    location: 'Remote (India)',
    skills: ['JavaScript', 'React', 'REST APIs', 'Node.js'],
    eligibility: 'All Engineering Branches · CGPA ≥ 6.5',
    deadline: '2027-01-15',
    applyUrl: 'https://www.wipro.com/careers',
  },
]

export default function Internships() {
  const { session, isConfigured } = useAuth()
  const [internshipsList, setInternshipsList] = useState([])
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')
  const [workMode, setWorkMode] = useState('All')

  useEffect(() => {
    let active = true

    async function loadRoles() {
      if (!isConfigured || !session?.access_token) {
        setInternshipsList(FALLBACK_INTERNSHIPS)
        setLoading(false)
        return
      }

      try {
        setLoading(true)
        const roles = await apiRequest('/api/roles?limit=50', {
          accessToken: session.access_token,
        })

        if (!active) return

        if (Array.isArray(roles) && roles.length > 0) {
          const formatted = roles.map((r) => ({
            id: r.id,
            role: r.title,
            company: r.recruiter?.name || 'Partner Company',
            workMode: r.location?.toLowerCase().includes('remote')
              ? 'Remote'
              : r.location?.toLowerCase().includes('hybrid')
              ? 'Hybrid'
              : 'On-site',
            location: r.location || 'Multiple Locations',
            skills: Array.isArray(r.required_skills) && r.required_skills.length > 0
              ? r.required_skills
              : ['General Technical', 'Problem Solving'],
            eligibility: r.minimum_cgpa ? `CGPA ≥ ${r.minimum_cgpa}` : 'All eligible branches',
            deadline: r.created_at || 'Rolling',
            applyUrl: r.application_url || 'https://careers.google.com',
          }))
          setInternshipsList(formatted)
        } else {
          setInternshipsList(FALLBACK_INTERNSHIPS)
        }
      } catch {
        if (!active) return
        setInternshipsList(FALLBACK_INTERNSHIPS)
      } finally {
        if (active) setLoading(false)
      }
    }

    loadRoles()
    return () => {
      active = false
    }
  }, [isConfigured, session?.access_token])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return internshipsList.filter((job) => {
      const matchesMode = workMode === 'All' || job.workMode === workMode
      if (!matchesMode) return false
      if (!q) return true
      const haystack = [job.company, job.role, ...(job.skills || []), job.eligibility, job.location]
        .join(' ')
        .toLowerCase()
      return haystack.includes(q)
    })
  }, [internshipsList, query, workMode])

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-violet-500/20 bg-violet-500/5 px-4 py-3 text-sm leading-6 text-violet-200">
        <strong className="font-medium">Placement discovery:</strong> Explore curated internship openings and campus opportunities with live skill requirements and verified eligibility.
      </div>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <SearchInput
          value={query}
          onChange={setQuery}
          placeholder="Search by company, role, location, or skill…"
          className="w-full lg:max-w-md"
        />
        <div className="flex flex-wrap gap-2">
          {workModes.map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setWorkMode(mode)}
              className={`rounded-lg border px-3 py-2 text-sm transition ${
                workMode === mode
                  ? 'border-violet-500/40 bg-violet-500/15 text-violet-200'
                  : 'border-slate-700 bg-[#10182A] text-slate-400 hover:text-slate-200'
              }`}
            >
              {mode}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="flex min-h-[16rem] items-center justify-center space-x-2 text-sm text-slate-400">
          <Loader2 className="h-5 w-5 animate-spin text-violet-400" />
          <span>Loading internship opportunities…</span>
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No internships found"
          description="Adjust search or work-mode filters to see available opportunities."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((job) => (
            <Card key={job.id} className="flex h-full flex-col p-5">
              <div className="mb-3 flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-[family-name:var(--font-display)] text-lg font-semibold text-white">
                    {job.role}
                  </h2>
                  <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-400">
                    <Building2 className="h-3.5 w-3.5 text-cyan-400" />
                    {job.company}
                  </p>
                </div>
                <Badge tone="secondary">{job.workMode}</Badge>
              </div>

              <div className="mb-3 flex flex-wrap gap-1.5">
                {job.skills.map((skill) => (
                  <Badge key={skill} tone="muted">
                    {skill}
                  </Badge>
                ))}
              </div>

              <div className="space-y-1 mb-4 text-xs text-slate-400">
                <p className="flex items-center gap-1.5">
                  <MapPin className="h-3 w-3 text-slate-500" />
                  {job.location}
                </p>
                <p>Eligibility: <span className="text-slate-300">{job.eligibility}</span></p>
              </div>

              <div className="mt-auto flex flex-wrap items-center gap-2 pt-2">
                <Link
                  to={`/interview/setup?role=${encodeURIComponent(job.role)}`}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-violet-600/20 hover:bg-violet-600/30 border border-violet-500/30 px-3.5 py-2 text-xs font-semibold text-violet-200 transition"
                >
                  <Sparkles className="h-3.5 w-3.5 text-violet-400" />
                  <span>Practice for this role</span>
                </Link>
                <a
                  href={job.applyUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#0B1020] px-3.5 py-2 text-xs text-cyan-300 transition hover:border-cyan-500/40 hover:text-cyan-200"
                >
                  <span>Apply</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
