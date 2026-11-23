import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Map, CheckCircle2, ChevronRight, BookOpen, Sparkles, ArrowRight } from 'lucide-react'
import Card from '../components/ui/Card'
import Badge from '../components/ui/Badge'
import ProgressBar from '../components/ui/ProgressBar'

const PLACEMENT_ROADMAPS = [
  {
    id: 'core-cs',
    title: 'Computer Science Fundamentals',
    category: 'Core CS',
    description: 'Operating Systems, DBMS, Computer Networks, and Object-Oriented Programming — key interview topics for product & service campus placement drives.',
    progress: 75,
    modules: 8,
    completedModules: 6,
    accent: 'primary',
    milestones: [
      'OS: Processes, Threads & Concurrency Models',
      'OS: Virtual Memory & Page Replacement Algorithms',
      'DBMS: Relational Schema Design & Normalization (1NF-BCNF)',
      'DBMS: Indexing Mechanics, B-Trees & Query Optimization',
      'Networks: TCP 3-Way Handshake, DNS & HTTP/HTTPS Stack',
      'OOP: Core Principles, Abstraction vs Encapsulation',
      'System Design Basics: Monoliths vs Microservices (In Progress)',
      'Transaction Concurrency & ACID Properties (Next)',
    ],
  },
  {
    id: 'dsa',
    title: 'Data Structures & Algorithms',
    category: 'Algorithms',
    description: 'Master essential data structures and algorithmic patterns tailored for technical online assessments (OAs) and technical live coding rounds.',
    progress: 60,
    modules: 10,
    completedModules: 6,
    accent: 'secondary',
    milestones: [
      'Arrays & Two-Pointer Patterns',
      'Hash Tables & Prefix Sums',
      'Linked Lists & Fast/Slow Pointers',
      'Binary Search & Monotonic Conditions',
      'Trees: Traversals, BST & Lowest Common Ancestor',
      'Graphs: BFS, DFS & Topological Sort',
      'Dynamic Programming: Knapsack & Subsequences (In Progress)',
      'Tries & Advanced Graph Algorithms',
    ],
  },
  {
    id: 'backend',
    title: 'Full-Stack & Backend Engineering',
    category: 'Development',
    description: 'Design robust REST APIs, handle database migrations, integrate modern authentication (Supabase PKCE / JWT), and structure production web services.',
    progress: 80,
    modules: 6,
    completedModules: 5,
    accent: 'primary',
    milestones: [
      'RESTful API Principles & HTTP Status Code Conventions',
      'Database Modeling & SQL Migrations',
      'Authentication Flows: PKCE, OAuth & JWT Verification',
      'Asynchronous Event Processing & WebSockets',
      'API Security: CORS, Rate Limiting & Input Validation',
      'Containerization & Cloud Deployment (In Progress)',
    ],
  },
  {
    id: 'aptitude',
    title: 'Quantitative & Logical Aptitude',
    category: 'Aptitude',
    description: 'Speed and accuracy drills for campus placement screening rounds: quantitative mathematics, logical deductions, and technical problem solving.',
    progress: 65,
    modules: 6,
    completedModules: 4,
    accent: 'secondary',
    milestones: [
      'Time, Speed, Distance & Work Equations',
      'Permutations, Combinations & Probability',
      'Data Interpretation & Analytical Reasoning',
      'Syllogisms & Logical Sequences',
      'Verbal Ability & Reading Comprehension (In Progress)',
      'Campus Mock Test Simulations',
    ],
  },
]

export default function Roadmaps() {
  const [selectedRoadmap, setSelectedRoadmap] = useState(null)

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-violet-500/20 bg-violet-500/5 px-4 py-3 text-sm leading-6 text-violet-200">
        <strong className="font-medium">Placement Tracks:</strong> Structured preparation roadmaps guiding candidates through core computer science subjects, algorithms, and practical engineering skills.
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {PLACEMENT_ROADMAPS.map((roadmap) => (
          <Card key={roadmap.id} className="flex h-full flex-col p-6">
            <div className="mb-3 flex items-start justify-between gap-3">
              <div>
                <Badge tone={roadmap.accent === 'secondary' ? 'secondary' : 'primary'}>
                  {roadmap.category}
                </Badge>
                <h2 className="mt-3 font-[family-name:var(--font-display)] text-xl font-semibold text-white">
                  {roadmap.title}
                </h2>
              </div>
              <span className="rounded-lg bg-[#0B1020] px-2.5 py-1 text-sm font-semibold text-cyan-300">
                {roadmap.progress}%
              </span>
            </div>

            <p className="mb-4 flex-1 text-sm leading-relaxed text-slate-400">
              {roadmap.description}
            </p>

            <ProgressBar
              value={roadmap.progress}
              label={`${roadmap.completedModules} of ${roadmap.modules} milestones completed`}
            />

            <div className="mt-5 space-y-2 border-t border-slate-800 pt-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Curriculum Highlights:
              </p>
              <ul className="space-y-1.5 text-xs text-slate-300">
                {roadmap.milestones.slice(0, 3).map((m, idx) => (
                  <li key={idx} className="flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                    <span className="truncate">{m}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between">
              <span className="text-xs text-slate-500">{roadmap.modules} milestones</span>
              <Link
                to={`/interview/setup?skill=${encodeURIComponent(roadmap.category || roadmap.title)}`}
                className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600/20 hover:bg-violet-600/30 border border-violet-500/30 px-3 py-1.5 text-xs font-semibold text-violet-300 transition"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Practice this track</span>
              </Link>
            </div>
          </Card>
        ))}
      </div>
    </div>
  )
}
