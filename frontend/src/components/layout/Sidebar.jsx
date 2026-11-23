import { NavLink, useLocation } from 'react-router-dom'
import {
  Briefcase,
  Building2,
  LayoutDashboard,
  Map,
  Mic,
  Settings,
  Sparkles,
  User,
  X,
  PlayCircle,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { getDisplayName } from '../../utils/identity'
import Avatar from '../ui/Avatar'

const navGroups = [
  {
    title: 'Core',
    items: [
      { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      {
        to: '/interview/setup',
        label: 'Mock Interviews',
        icon: Mic,
        highlight: true,
        badge: 'Live Voice',
      },
      { to: '/skills', label: 'Skills', icon: Sparkles },
    ],
  },
  {
    title: 'Career',
    items: [
      { to: '/roadmaps', label: 'Roadmaps', icon: Map },
      { to: '/internships', label: 'Internships', icon: Briefcase },
      { to: '/recruiters', label: 'Recruiters', icon: Building2 },
    ],
  },
  {
    title: 'Account',
    items: [
      { to: '/profile', label: 'Profile', icon: User },
      { to: '/account-settings', label: 'Settings', icon: Settings },
    ],
  },
]

function IdentitySkeleton() {
  return (
    <div className="flex min-w-0 items-center gap-3" aria-label="Loading account identity">
      <div className="h-8 w-8 shrink-0 animate-pulse rounded-full bg-slate-700/70" />
      <div className="min-w-0 flex-1 space-y-2">
        <div className="h-3 w-24 animate-pulse rounded bg-slate-700/70" />
        <div className="h-2.5 w-32 animate-pulse rounded bg-slate-800" />
      </div>
    </div>
  )
}

export default function Sidebar({ open, onClose }) {
  const { user, profile, loading, profileLoading, isDemoMode } = useAuth()
  const location = useLocation()
  const identityLoading = !isDemoMode && (loading || profileLoading)
  const name = getDisplayName(user, profile)
  const branch = profile?.branch

  return (
    <>
      {/* Mobile Drawer Backdrop */}
      <div
        className={`fixed inset-0 z-40 bg-black/60 backdrop-blur-sm transition-opacity duration-300 md:hidden ${
          open ? 'opacity-100 pointer-events-auto' : 'pointer-events-none opacity-0'
        }`}
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Sidebar Panel */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-slate-800 bg-[#0B1020] transition-transform duration-300 md:static md:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand Header */}
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-cyan-500 shadow-[0_0_24px_rgba(139,92,246,0.35)]">
              <span className="font-[family-name:var(--font-display)] text-sm font-bold text-white">
                CP
              </span>
            </div>
            <div>
              <p className="font-[family-name:var(--font-display)] text-lg font-semibold tracking-tight text-white">
                CareerPilot
              </p>
              <p className="text-xs text-slate-400">GNDEC · {isDemoMode ? 'Demo UI' : 'Student Portal'}</p>
            </div>
          </div>
          <button
            type="button"
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white md:hidden"
            onClick={onClose}
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Grouped Nav Items */}
        <nav className="flex-1 space-y-6 overflow-y-auto px-3.5 py-5">
          {navGroups.map((group) => (
            <div key={group.title} className="space-y-1.5">
              <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                {group.title}
              </p>
              <div className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon
                  const isSpecial = item.highlight
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onClick={onClose}
                      className={({ isActive }) =>
                        `flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                          isActive
                            ? isSpecial
                              ? 'bg-gradient-to-r from-violet-600/30 to-cyan-500/20 text-white shadow-[inset_0_0_0_1px_rgba(139,92,246,0.45)]'
                              : 'bg-violet-500/15 text-violet-300 shadow-[inset_0_0_0_1px_rgba(139,92,246,0.35)]'
                            : isSpecial
                            ? 'bg-violet-500/10 text-violet-200 border border-violet-500/20 hover:bg-violet-500/20 hover:text-white'
                            : 'text-slate-400 hover:bg-slate-800/70 hover:text-slate-100'
                        }`
                      }
                    >
                      <div className="flex items-center gap-3">
                        <Icon className={`h-4 w-4 ${isSpecial ? 'text-violet-400' : ''}`} />
                        <span>{item.label}</span>
                      </div>
                      {item.badge && (
                        <span className="rounded-full bg-violet-500/20 px-2 py-0.5 text-[10px] font-semibold text-violet-300 border border-violet-500/30">
                          {item.badge}
                        </span>
                      )}
                    </NavLink>
                  )
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* User Identity Footer */}
        <div className="border-t border-slate-800 p-4">
          {identityLoading ? (
            <IdentitySkeleton />
          ) : (
            <div className="flex items-center gap-3">
              <Avatar name={name} size="md" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-white">{name}</p>
                <p className="truncate text-xs text-slate-400">
                  {branch || (isDemoMode ? 'Demo Student' : 'B.Tech Student')}
                </p>
              </div>
            </div>
          )}
        </div>
      </aside>
    </>
  )
}
