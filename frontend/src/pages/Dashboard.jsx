import { useState } from 'react'
import Sidebar from '../components/dashboard/Sidebar'
import DashboardHeader from '../components/dashboard/DashboardHeader'
import ProjectHeader from '../components/dashboard/ProjectHeader'
import StatsGrid from '../components/dashboard/StatsGrid'
import ContributionActivity from '../components/dashboard/ContributionActivity'
import TopContributors from '../components/dashboard/TopContributors'
import RecentCommits from '../components/dashboard/RecentCommits'
import LatestPullRequests from '../components/dashboard/LatestPullRequests'
import {
  currentUser,
  navItems,
  project,
  stats,
  contributors,
  recentCommits,
  pullRequests,
  heatmapWeeks,
} from '../data/dashboardData'

export default function Dashboard() {
  const [activeNav, setActiveNav] = useState('projects')
  const [sidebarOpen, setSidebarOpen] = useState(false)

  return (
    <div className="app">
      <div className="app-shell">
        <Sidebar
          items={navItems}
          active={activeNav}
          onNavigate={setActiveNav}
          open={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
        />

        {sidebarOpen && (
          <div
            className="sidebar-overlay"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
        )}

        <main className="main" id="dashboard">
          <DashboardHeader
            user={currentUser}
            onMenu={() => setSidebarOpen(true)}
          />

          <ProjectHeader project={project} />
          <StatsGrid stats={stats} />

          <div className="dashboard-grid">
            <ContributionActivity weeks={heatmapWeeks} />
            <TopContributors contributors={contributors} />
          </div>

          <div className="dashboard-grid dashboard-grid--two">
            <RecentCommits commits={recentCommits} />
            <LatestPullRequests pullRequests={pullRequests} />
          </div>
        </main>
      </div>
    </div>
  )
}
