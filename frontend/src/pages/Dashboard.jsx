import { useState } from 'react'
import Sidebar from '../components/dashboard/Sidebar'
import DashboardHeader from '../components/dashboard/DashboardHeader'
import ProjectHeader from '../components/dashboard/ProjectHeader'
import CreateProjectModal from '../components/dashboard/CreateProjectModal'
import StatsGrid from '../components/dashboard/StatsGrid'
import ContributionActivity from '../components/dashboard/ContributionActivity'
import TopContributors from '../components/dashboard/TopContributors'
import RecentCommits from '../components/dashboard/RecentCommits'
import LatestPullRequests from '../components/dashboard/LatestPullRequests'
import {
  currentUser,
  navItems,
  stats,
  contributors,
  recentCommits,
  pullRequests,
  heatmapWeeks,
} from '../data/dashboardData'

export default function Dashboard({
  activeNav = 'projects',
  onNavigate,
  activeWorkspace,
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [showCreateProject, setShowCreateProject] = useState(false)
  const [createdProject, setCreatedProject] = useState(null)
  const [projectNotice, setProjectNotice] = useState('')

  const handleProjectCreated = (newProject) => {
    setCreatedProject(newProject)
    setShowCreateProject(false)
    setProjectNotice('Project created successfully.')
  }

  return (
    <div className="app">
      <div className="app-shell">
        <Sidebar
          items={navItems}
          active={activeNav}
          onNavigate={onNavigate}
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

          {projectNotice && (
            <p className="project-form__success" role="status">{projectNotice}</p>
          )}

          <ProjectHeader
            project={createdProject}
            workspaceName={activeWorkspace?.workspaceName || activeWorkspace?.name}
            canCreateProject={Boolean(activeWorkspace?.id)}
            onCreateProject={() => {
              setProjectNotice('')
              setShowCreateProject(true)
            }}
          />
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

      {showCreateProject && (
        <CreateProjectModal
          workspaceId={activeWorkspace?.id}
          onClose={() => setShowCreateProject(false)}
          onCreated={handleProjectCreated}
        />
      )}
    </div>
  )
}
