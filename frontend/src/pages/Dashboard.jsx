import { useEffect, useState } from 'react'
import Sidebar from '../components/dashboard/Sidebar'
import DashboardHeader from '../components/dashboard/DashboardHeader'
import ProjectHeader from '../components/dashboard/ProjectHeader'
import CreateProjectModal from '../components/projects/CreateProjectModal'
import { createProject } from '../api/tasks'
import StatsGrid from '../components/dashboard/StatsGrid'
import { currentUser, navItems } from '../data/dashboardData'
import { apiRequest } from '../api'

export default function Dashboard({
  activeNav = 'projects',
  onNavigate,
  activeWorkspace,
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [showCreateProject, setShowCreateProject] = useState(false)
  const [createdProject, setCreatedProject] = useState(null)
  const [projectNotice, setProjectNotice] = useState('')
  const [overview, setOverview] = useState(null)
  const [overviewError, setOverviewError] = useState('')
  const workspaceId = activeWorkspace?.id

  useEffect(() => {
    let active = true
    setOverview(null)
    setOverviewError('')
    if (workspaceId) {
      apiRequest(`/api/workspaces/${encodeURIComponent(workspaceId)}/overview`, { authenticated: true })
        .then((response) => { if (active) setOverview(response.data) })
        .catch((error) => { if (active) setOverviewError(error.message) })
    }
    return () => { active = false }
  }, [workspaceId, createdProject?.id])

  const stats = overview ? [
    { id: 'projects', label: 'Total Projects', value: overview.totalProjects, icon: 'folder', accent: 'purple' },
    { id: 'active', label: 'Active Projects', value: overview.activeProjects, icon: 'layout', accent: 'violet' },
    { id: 'completed', label: 'Completed Projects', value: overview.completedProjects, icon: 'check-circle', accent: 'green' },
    { id: 'members', label: 'Workspace Members', value: overview.totalMembers, icon: 'users', accent: 'blue' },
  ] : []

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
          {overviewError && <p role="alert">{overviewError}</p>}
          {workspaceId && !overview && !overviewError && <p role="status">Loading workspace overview…</p>}
          {overview && <StatsGrid stats={stats} />}
        </main>
      </div>

      {showCreateProject && (
        <CreateProjectModal
          isOpen={showCreateProject}
          workspaceId={activeWorkspace?.id}
          onClose={() => setShowCreateProject(false)}
          onCreateProject={async (payload) => {
            const result = await createProject(workspaceId, payload)
            handleProjectCreated(result.data)
          }}
        />
      )}
    </div>
  )
}
