import { useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import Sidebar from './Sidebar'
import TopBar from './TopBar'

function getRouteMetadata(pathname) {
  if (pathname === '/dashboard') {
    return { title: 'Dashboard Overview', breadcrumbs: [{ label: 'CareerPilot', to: '/dashboard' }, { label: 'Dashboard' }] }
  }
  if (pathname === '/interview/setup') {
    return { title: 'Mock Interview Setup', breadcrumbs: [{ label: 'CareerPilot', to: '/dashboard' }, { label: 'Mock Interviews', to: '/interview/setup' }, { label: 'Setup' }] }
  }
  if (pathname.startsWith('/interview/') && pathname.endsWith('/report')) {
    return { title: 'Interview Performance Report', breadcrumbs: [{ label: 'CareerPilot', to: '/dashboard' }, { label: 'Mock Interviews', to: '/interview/setup' }, { label: 'Evaluation Report' }] }
  }
  if (pathname === '/roadmaps') {
    return { title: 'Placement Roadmaps', breadcrumbs: [{ label: 'CareerPilot', to: '/dashboard' }, { label: 'Career Tracks' }, { label: 'Roadmaps' }] }
  }
  if (pathname === '/internships') {
    return { title: 'Internships & Opportunities', breadcrumbs: [{ label: 'CareerPilot', to: '/dashboard' }, { label: 'Career Opportunities' }, { label: 'Internships' }] }
  }
  if (pathname === '/recruiters') {
    return { title: 'Company Profiles & Recruiters', breadcrumbs: [{ label: 'CareerPilot', to: '/dashboard' }, { label: 'Directory' }, { label: 'Recruiters' }] }
  }
  if (pathname.startsWith('/recruiters/')) {
    return { title: 'Company Details', breadcrumbs: [{ label: 'CareerPilot', to: '/dashboard' }, { label: 'Recruiters', to: '/recruiters' }, { label: 'Company Overview' }] }
  }
  if (pathname === '/skills') {
    return { title: 'Technical Competency & Skills', breadcrumbs: [{ label: 'CareerPilot', to: '/dashboard' }, { label: 'Assessment' }, { label: 'My Skills' }] }
  }
  if (pathname === '/profile') {
    return { title: 'Candidate Profile', breadcrumbs: [{ label: 'CareerPilot', to: '/dashboard' }, { label: 'Account' }, { label: 'Profile' }] }
  }
  if (pathname === '/account-settings') {
    return { title: 'Account Settings', breadcrumbs: [{ label: 'CareerPilot', to: '/dashboard' }, { label: 'Account' }, { label: 'Settings' }] }
  }
  return { title: 'CareerPilot', breadcrumbs: [{ label: 'CareerPilot', to: '/dashboard' }] }
}

export default function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const location = useLocation()
  const meta = getRouteMetadata(location.pathname)

  return (
    <div className="flex min-h-screen bg-[#070B16]">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar
          title={meta.title}
          breadcrumbs={meta.breadcrumbs}
          onMenuClick={() => setSidebarOpen(true)}
        />
        <main className="flex-1 px-4 py-6 md:px-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
