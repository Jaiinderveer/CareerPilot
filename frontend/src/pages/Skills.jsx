import { useEffect, useState, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { Sparkles, Target, Award, Loader2, CheckCircle2, TrendingUp, BookOpen, ArrowRight } from 'lucide-react'
import Card from '../components/ui/Card'
import Badge from '../components/ui/Badge'
import ProgressBar from '../components/ui/ProgressBar'
import { apiRequest } from '../services/api'
import { useAuth } from '../context/AuthContext'

const DEFAULT_SKILLS = [
  { id: '1', name: 'DBMS', topic_area: 'Core CS', description: 'Database indexing, normalization, transactions, SQL', difficulty: 3, score: 75, attempts: 4 },
  { id: '2', name: 'Operating Systems', topic_area: 'Core CS', description: 'Processes, threads, concurrency, virtual memory', difficulty: 3, score: 70, attempts: 3 },
  { id: '3', name: 'Data Structures and Algorithms', topic_area: 'Core CS', description: 'Arrays, trees, graphs, sorting, searching', difficulty: 2, score: 80, attempts: 5 },
  { id: '4', name: 'Object-Oriented Programming', topic_area: 'Core CS', description: 'Encapsulation, inheritance, polymorphism, design patterns', difficulty: 2, score: 85, attempts: 4 },
  { id: '5', name: 'Backend Development', topic_area: 'Development', description: 'REST APIs, server-side architecture, auth, services', difficulty: 3, score: 65, attempts: 3 },
  { id: '6', name: 'Computer Networks', topic_area: 'Core CS', description: 'TCP/IP stack, DNS resolution, HTTP/HTTPS lifecycle', difficulty: 2, score: 70, attempts: 2 },
  { id: '7', name: 'Problem Solving', topic_area: 'General', description: 'Systematic debugging, incident response, edge cases', difficulty: 3, score: 75, attempts: 3 },
  { id: '8', name: 'Project Understanding', topic_area: 'Engineering', description: 'Architecture trade-offs, system rationale, ownership', difficulty: 3, score: 80, attempts: 2 },
]

export default function Skills() {
  const { session, isConfigured } = useAuth()
  const [skills, setSkills] = useState([])
  const [skillStates, setSkillStates] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true

    async function loadSkillsData() {
      if (!isConfigured || !session?.access_token) {
        setSkills(DEFAULT_SKILLS)
        setLoading(false)
        return
      }

      try {
        setLoading(true)
        const [taxonomy, states] = await Promise.all([
          apiRequest('/api/skills', { accessToken: session.access_token }).catch(() => []),
          apiRequest('/api/me/skill-states', { accessToken: session.access_token }).catch(() => []),
        ])

        if (!active) return

        if (Array.isArray(taxonomy) && taxonomy.length > 0) {
          const stateMap = new Map()
          if (Array.isArray(states)) {
            states.forEach((s) => stateMap.set(s.skill_id, s))
          }

          const combined = taxonomy.map((skill) => {
            const st = stateMap.get(skill.id)
            const attempts = st?.main_question_attempts || 0
            const demonstrated = st?.demonstrated_count || 0
            const score = attempts > 0 ? Math.round((demonstrated / attempts) * 100) : 50
            return {
              id: skill.id,
              name: skill.name,
              topic_area: skill.topic_area,
              description: skill.description,
              difficulty: st?.current_difficulty || 2,
              score,
              attempts,
              demonstrated,
            }
          })
          setSkills(combined)
          setSkillStates(states)
        } else {
          setSkills(DEFAULT_SKILLS)
        }
      } catch {
        if (!active) return
        setSkills(DEFAULT_SKILLS)
      } finally {
        if (active) setLoading(false)
      }
    }

    loadSkillsData()
    return () => {
      active = false
    }
  }, [isConfigured, session?.access_token])

  // Group by topic area
  const groupedCategories = useMemo(() => {
    const map = {}
    skills.forEach((skill) => {
      const area = skill.topic_area || 'Core CS'
      if (!map[area]) map[area] = []
      map[area].push(skill)
    })
    return Object.entries(map).map(([title, items]) => {
      const avgScore = Math.round(
        items.reduce((sum, s) => sum + (s.score || 50), 0) / items.length
      )
      return { title, skills: items, avgScore }
    })
  }, [skills])

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-violet-500/20 bg-violet-500/5 px-4 py-3 text-sm leading-6 text-violet-200">
        <strong className="font-medium">Technical Skill Evidence:</strong> Skills and proficiency levels are tracked through criterion-level evaluations during mock technical interviews.
      </div>

      {loading ? (
        <div className="flex min-h-[16rem] items-center justify-center space-x-2 text-sm text-slate-400">
          <Loader2 className="h-5 w-5 animate-spin text-violet-400" />
          <span>Loading skill taxonomy and progress…</span>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          {groupedCategories.map((category) => (
            <Card key={category.title} className="p-5 flex flex-col justify-between">
              <div>
                <div className="mb-4 flex items-start justify-between gap-3">
                  <div>
                    <h2 className="font-[family-name:var(--font-display)] text-lg font-semibold text-white">
                      {category.title}
                    </h2>
                    <p className="mt-1 text-xs text-slate-400">
                      {category.skills.length} core subject{category.skills.length > 1 ? 's' : ''} assessed
                    </p>
                  </div>
                  <span className="rounded-lg bg-[#0B1020] px-2.5 py-1 text-sm font-semibold text-violet-300">
                    {category.avgScore}% Readiness
                  </span>
                </div>

                <div className="space-y-4">
                  {category.skills.map((skill) => (
                    <div key={skill.id} className="rounded-xl border border-slate-800 bg-[#0B1020] p-3.5 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-medium text-slate-100">{skill.name}</span>
                        <div className="flex items-center gap-1.5">
                          <Badge tone="muted" className="text-[10px]">
                            Lvl {skill.difficulty}
                          </Badge>
                          {skill.attempts > 0 && (
                            <Badge tone="primary" className="text-[10px]">
                              {skill.attempts} attempts
                            </Badge>
                          )}
                        </div>
                      </div>
                      {skill.description && (
                        <p className="text-xs text-slate-400">{skill.description}</p>
                      )}
                      <ProgressBar value={skill.score} label={`${skill.score}% proficiency`} />
                      <div className="flex justify-end pt-1">
                        <Link
                          to={`/interview/setup?skill=${encodeURIComponent(skill.name)}`}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-violet-400 hover:text-violet-300 transition"
                        >
                          <span>Practice this skill</span>
                          <ArrowRight className="h-3 w-3" />
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
