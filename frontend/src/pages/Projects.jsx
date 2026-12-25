import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Sidebar from '../components/dashboard/Sidebar'
import Avatar from '../components/dashboard/Avatar'
import Icon from '../components/icons/Icon'
import CreateProjectModal from '../components/projects/CreateProjectModal'
import ProjectDetailsModal from '../components/projects/ProjectDetailsModal'
import {
  createProject,
  deleteProject,
  fetchProjectById,
  fetchProjectTasks,
  fetchWorkspaceMembers,
  fetchWorkspaceProjects,
  fetchWorkspaceTasks,
  getLoggedInUserId,
  getSavedUser,
} from '../api/tasks'
import { navItems } from '../data/dashboardData'

function getStoredProjectIds(workspaceId) {
  if (!workspaceId) return []
  try {
    const saved = localStorage.getItem(`sprintly-project-ids-${workspaceId}`)
    const parsed = saved ? JSON.parse(saved) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function saveStoredProjectIds(workspaceId, projectIds) {
  if (!workspaceId) return
  try {
    localStorage.setItem(
      `sprintly-project-ids-${workspaceId}`,
      JSON.stringify([...new Set(projectIds)]),
    )
  } catch {
    // Ignore storage errors
  }
}

function formatDate(dateValue) {
  if (!dateValue) return 'No due date'
  const date = new Date(dateValue)
  if (Number.isNaN(date.getTime())) return 'No due date'
  return date.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
}

function getInitials(name) {
  if (!name) return '?'
  const parts = name.trim().split(/\s+/)
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

function getStatusBadgeClass(status) {
  if (status === 'COMPLETED') return 'proj-badge--completed'
  if (status === 'INACTIVE') return 'proj-badge--inactive'
  return 'proj-badge--active'
}

export default function Projects({ activeWorkspace, onNavigate }) {
  const navigate = useNavigate()
  const searchInputRef = useRef(null)

  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [projects, setProjects] = useState([])
  const [progressByProject, setProgressByProject] = useState({})
  const [workspaceMembers, setWorkspaceMembers] = useState([])

  const [loading, setLoading] = useState(true)
  const [workspaceProjectsError, setWorkspaceProjectsError] = useState('')
  const [generalError, setGeneralError] = useState('')

  const [searchQuery, setSearchQuery] = useState('')
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [visibilityFilter, setVisibilityFilter] = useState('ALL')

  const [createModalOpen, setCreateModalOpen] = useState(false)
  const [selectedProjectId, setSelectedProjectId] = useState(null)
  const [deletingProject, setDeletingProject] = useState(false)

  const [projectIdInput, setProjectIdInput] = useState('')
  const [loadingById, setLoadingById] = useState(false)
  const [toast, setToast] = useState(null)

  const loggedInUserId = getLoggedInUserId() || getSavedUser()?.id
  const savedUser = getSavedUser()
  const workspaceName =
    activeWorkspace?.workspaceName || activeWorkspace?.name || 'Workspace'

  const showToast = useCallback((message, type = 'info') => {
    setToast({ message, type, id: Date.now() })
  }, [])

  useEffect(() => {
    if (!toast) return undefined
    const timer = window.setTimeout(() => setToast(null), 4000)
    return () => window.clearTimeout(timer)
  }, [toast])

  useEffect(() => {
    const handleKeyDown = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        searchInputRef.current?.focus()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  const currentMember = useMemo(() => {
    if (!loggedInUserId) return null
    return workspaceMembers.find((m) => m.user?.id === loggedInUserId) || null
  }, [workspaceMembers, loggedInUserId])

  const headerUser = currentMember?.user || savedUser || {
    name: activeWorkspace?.userName || 'User',
  }

  const computeProgressFromTasks = (tasks) => {
    const total = tasks.length
    const completed = tasks.filter((task) => task.status === 'DONE').length
    const percent = total > 0 ? Math.round((completed / total) * 100) : 0
    return { total, completed, percent }
  }

  const loadProjectExtras = useCallback(async (projectList) => {
    try {
      const result = await fetchWorkspaceTasks(activeWorkspace.id, 'all')
      const tasksByProject = new Map()
      for (const task of result.data || []) {
        const list = tasksByProject.get(task.projectId) || []
        list.push(task)
        tasksByProject.set(task.projectId, list)
      }
      setProgressByProject((previous) => ({
        ...previous,
        ...Object.fromEntries(projectList.map((project) => [
          project.id, computeProgressFromTasks(tasksByProject.get(project.id) || []),
        ])),
      }))
    } catch {
      setProgressByProject((previous) => ({
        ...previous,
        ...Object.fromEntries(projectList.map((project) => [project.id, null])),
      }))
    }
  }, [activeWorkspace?.id])

  const loadProjects = useCallback(async () => {
    if (!activeWorkspace?.id) {
      setLoading(false)
      setGeneralError('Please select a workspace first to view projects.')
      return
    }

    setLoading(true)
    setGeneralError('')
    setWorkspaceProjectsError('')
    setProgressByProject({})

    try {
      const membersRes = await fetchWorkspaceMembers(activeWorkspace.id)
      setWorkspaceMembers(membersRes.data || [])
    } catch (err) {
      setGeneralError(err.message || 'Failed to load workspace members.')
    }

    let loadedProjects = []

    try {
      const projectsRes = await fetchWorkspaceProjects(activeWorkspace.id)
      loadedProjects = projectsRes.data || []
    } catch (err) {
      setWorkspaceProjectsError(err.message || 'Could not load workspace projects from the backend.')
    }

    setProjects(loadedProjects)
    setLoading(false)

    if (loadedProjects.length > 0) {
      loadProjectExtras(loadedProjects)
    } else {
      setProgressByProject({})
    }
  }, [activeWorkspace?.id, loadProjectExtras])

  useEffect(() => {
    loadProjects()
  }, [loadProjects])

  const handleLoadProjectById = async (event) => {
    event.preventDefault()
    const trimmedId = projectIdInput.trim()
    if (!trimmedId) return

    if (projects.some((item) => item.id === trimmedId)) {
      showToast('This project is already loaded.', 'info')
      setProjectIdInput('')
      return
    }

    setLoadingById(true)
    try {
      const [projectRes, tasksRes] = await Promise.all([
        fetchProjectById(trimmedId),
        fetchProjectTasks(trimmedId),
      ])
      const project = projectRes.data
      if (project.workspaceId !== activeWorkspace.id) throw new Error('This project belongs to a different workspace.')
      setProjects((prev) => [project, ...prev])
      setProgressByProject((prev) => ({
        ...prev,
        [project.id]: computeProgressFromTasks(tasksRes.data || []),
      }))
      saveStoredProjectIds(activeWorkspace.id, [
        ...getStoredProjectIds(activeWorkspace.id),
        project.id,
      ])
      setProjectIdInput('')
      showToast(`Loaded "${project.name}".`, 'success')
    } catch (err) {
      showToast(err.message || 'Could not load project ID.', 'error')
    } finally {
      setLoadingById(false)
    }
  }

  const handleCreateProject = async (payload) => {
    const res = await createProject(activeWorkspace.id, payload)
    const created = res.data

    let fullProject = created
    try {
      const detailRes = await fetchProjectById(created.id)
      if (detailRes.data) fullProject = detailRes.data
    } catch {
      // Keep creation response if detail fetch fails
    }

    setProjects((prev) => [fullProject, ...prev])
    setProgressByProject((prev) => ({
      ...prev,
      [fullProject.id]: { total: 0, completed: 0, percent: 0 },
    }))
    saveStoredProjectIds(activeWorkspace.id, [
      ...getStoredProjectIds(activeWorkspace.id),
      fullProject.id,
    ])
    showToast(`Project "${fullProject.name}" created.`, 'success')
  }

  const handleSelectProject = async (project) => {
    setSelectedProjectId(project.id)
    try {
      const detailRes = await fetchProjectById(project.id)
      if (detailRes.data) {
        setProjects((prev) =>
          prev.map((item) => (item.id === project.id ? detailRes.data : item)),
        )
      }
    } catch {
      // Keep existing card data visible if detail refresh fails
    }
  }

  const handleDeleteProject = async (project) => {
    const confirmed = window.confirm(
      `Permanently delete "${project.name}" and all its tasks?`,
    )
    if (!confirmed) return

    setDeletingProject(true)
    try {
      await deleteProject(project.id)
      setProjects((prev) => prev.filter((item) => item.id !== project.id))
      const remainingIds = getStoredProjectIds(activeWorkspace.id).filter(
        (id) => id !== project.id,
      )
      saveStoredProjectIds(activeWorkspace.id, remainingIds)
      setSelectedProjectId(null)
      showToast(`Deleted "${project.name}".`, 'success')
    } catch (err) {
      showToast(err.message || 'Could not delete project.', 'error')
    } finally {
      setDeletingProject(false)
    }
  }

  const filteredProjects = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    return projects.filter((project) => {
      if (statusFilter !== 'ALL' && project.status !== statusFilter) {
        return false
      }
      if (visibilityFilter !== 'ALL' && project.visibility !== visibilityFilter) {
        return false
      }
      if (query) {
        const nameMatch = (project.name || '').toLowerCase().includes(query)
        const descMatch = (project.description || '').toLowerCase().includes(query)
        if (!nameMatch && !descMatch) return false
      }
      return true
    })
  }, [projects, searchQuery, statusFilter, visibilityFilter])

  const selectedProject = useMemo(
    () => projects.find((item) => item.id === selectedProjectId) || null,
    [projects, selectedProjectId],
  )

  const hasActiveFilters = statusFilter !== 'ALL' || visibilityFilter !== 'ALL'

  return (
    <div className="app projects-app">
      <div className="app-shell">
        <Sidebar
          items={navItems}
          active="projects"
          onNavigate={onNavigate}
          open={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          badgeCounts={{ projects: projects.length }}
          workspace={activeWorkspace}
          onSwitchWorkspace={() => navigate('/workspace-selection')}
        />

        {sidebarOpen && (
          <div
            className="sidebar-overlay"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
        )}

        <main className="main proj-main" id="projects">
          {/* Top Bar (matches Dashboard, Team & My Tasks) */}
          <div className="dashboard-header">
            <div className="dashboard-header__left">
              <button
                type="button"
                className="icon-btn dashboard-header__menu"
                onClick={() => setSidebarOpen(true)}
                aria-label="Open navigation"
              >
                <Icon name="menu" size={18} />
              </button>

              <nav className="breadcrumb" aria-label="Breadcrumb">
                <span className="breadcrumb__item">{workspaceName}</span>
                <Icon
                  name="chevron-right"
                  size={13}
                  className="breadcrumb__separator"
                />
                <span className="breadcrumb__current">Projects</span>
              </nav>
            </div>

            <div className="proj-account">
              <Avatar
                initials={getInitials(headerUser?.name || 'U')}
                color="#7669d9"
                size={32}
                label={headerUser?.name || 'User'}
              />
              <span>{headerUser?.name || 'User'}</span>
            </div>
          </div>

          {/* Header Row (follows reference screenshot structure) */}
          <header className="proj-header">
            <div className="proj-header__left">
              <h1 className="proj-header__title">My Projects</h1>
              <p className="proj-header__subtitle">
                Manage projects and track their progress.
              </p>
            </div>

            <div className="proj-header__actions">
              <label className="channel-search proj-search">
                <Icon name="search" size={14} className="channel-search__icon" />
                <input
                  ref={searchInputRef}
                  type="text"
                  className="channel-search__input"
                  placeholder="Search projects…"
                  aria-label="Search projects"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                />
                {searchQuery && (
                  <button
                    type="button"
                    className="proj-search__clear"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                  >
                    <Icon name="x" size={13} />
                  </button>
                )}
              </label>

              <button
                type="button"
                className="btn proj-btn-primary"
                onClick={() => setCreateModalOpen(true)}
              >
                <Icon name="plus" size={15} />
                New Project
              </button>

              <button
                type="button"
                className={`icon-btn proj-filter-btn ${
                  filtersOpen || hasActiveFilters ? 'is-active' : ''
                }`}
                onClick={() => setFiltersOpen((prev) => !prev)}
                aria-label="Toggle project filters"
                aria-expanded={filtersOpen}
                title="Filter projects"
              >
                <Icon name="filter" size={17} />
              </button>
            </div>
          </header>

          {/* Optional Filter Row */}
          {filtersOpen && (
            <div className="proj-filters-bar">
              <div className="select-wrap">
                <select
                  className="select"
                  value={statusFilter}
                  onChange={(event) => setStatusFilter(event.target.value)}
                  aria-label="Filter by status"
                >
                  <option value="ALL">All Statuses</option>
                  <option value="ACTIVE">Active</option>
                  <option value="INACTIVE">Inactive</option>
                  <option value="COMPLETED">Completed</option>
                </select>
                <Icon
                  name="chevron-down"
                  size={13}
                  className="select-wrap__chevron"
                />
              </div>

              <div className="select-wrap">
                <select
                  className="select"
                  value={visibilityFilter}
                  onChange={(event) => setVisibilityFilter(event.target.value)}
                  aria-label="Filter by visibility"
                >
                  <option value="ALL">All Visibility</option>
                  <option value="PUBLIC">Public</option>
                  <option value="PRIVATE">Private</option>
                </select>
                <Icon
                  name="chevron-down"
                  size={13}
                  className="select-wrap__chevron"
                />
              </div>

              {hasActiveFilters && (
                <button
                  type="button"
                  className="proj-clear-filters"
                  onClick={() => {
                    setStatusFilter('ALL')
                    setVisibilityFilter('ALL')
                  }}
                >
                  Clear filters
                </button>
              )}
            </div>
          )}

          {/* Error Banners */}
          {generalError && (
            <div className="proj-banner proj-banner--error" role="alert">
              <Icon name="info" size={16} />
              <span>{generalError}</span>
            </div>
          )}

          {workspaceProjectsError && (
            <div className="proj-banner proj-banner--warn" role="alert">
              <div className="proj-banner__text">
                <strong>Could not auto-load workspace projects:</strong>{' '}
                <span>{workspaceProjectsError}</span>
                <small>
                  Load an existing project by ID below or click + New Project to create one.
                </small>
              </div>
              <form className="proj-load-form" onSubmit={handleLoadProjectById}>
                <input
                  type="text"
                  className="proj-mini-input"
                  placeholder="Paste Project ID..."
                  value={projectIdInput}
                  onChange={(event) => setProjectIdInput(event.target.value)}
                  disabled={loadingById}
                />
                <button
                  type="submit"
                  className="btn proj-btn-secondary"
                  disabled={loadingById || !projectIdInput.trim()}
                >
                  {loadingById ? 'Loading...' : 'Load Project'}
                </button>
              </form>
            </div>
          )}

          {/* Project Cards Grid (matches screenshot card anatomy) */}
          {loading ? (
            <div className="proj-state">
              <span className="proj-spinner" aria-hidden="true" />
              <p>Loading projects...</p>
            </div>
          ) : filteredProjects.length === 0 ? (
            <div className="proj-state">
              <span className="proj-state__icon">
                <Icon name="folder" size={24} />
              </span>
              <h2 className="proj-state__title">{projects.length === 0 ? 'No projects yet' : 'No matching projects'}</h2>
              <p className="proj-state__text">
                {projects.length === 0
                  ? 'Create your first project to start managing tasks.'
                  : 'Try adjusting your search query or filters.'}
              </p>
              {projects.length === 0 ? (
                <button type="button" className="btn proj-btn-primary" onClick={() => setCreateModalOpen(true)}>
                  <Icon name="plus" size={15} /> New Project
                </button>
              ) : (
                <button type="button" className="btn proj-btn-secondary" onClick={() => {
                  setSearchQuery('')
                  setStatusFilter('ALL')
                  setVisibilityFilter('ALL')
                }}>Reset filters</button>
              )}
            </div>
          ) : (
            <section className="proj-grid" aria-label="Projects list">
              {filteredProjects.map((project) => {
                const progress = progressByProject[project.id]
                const knownProgress = progress || (project._count?.tasks === 0 ? { total: 0, completed: 0, percent: 0 } : null)
                const progressLabel = knownProgress
                  ? `${knownProgress.completed} of ${knownProgress.total} tasks complete`
                  : progress === null ? 'Progress unavailable' : 'Loading progress…'
                const memberCount =
                  project._count?.members ?? project.members?.length ?? 0

                return (
                  <article
                    key={project.id}
                    className="proj-card"
                    onClick={() => handleSelectProject(project)}
                    role="button"
                    aria-label={`Open project ${project.name}`}
                    tabIndex={0}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault()
                        handleSelectProject(project)
                      }
                    }}
                  >
                    <div className="proj-card__top">
                      <h2 className="proj-card__title">{project.name}</h2>
                      <span className={`proj-badge ${getStatusBadgeClass(project.status)}`}>
                        <span className="proj-badge__dot" aria-hidden="true" />
                        {project.status === 'COMPLETED' ? 'Completed' : project.status === 'INACTIVE' ? 'Inactive' : 'Active'}
                      </span>
                    </div>

                    <p className="proj-card__desc">
                      {project.description || 'No description added yet.'}
                    </p>

                    <div className="proj-card__meta">
                      <span className="meta-item">
                        <Icon name="users" size={13} />
                        {memberCount} {memberCount === 1 ? 'member' : 'members'}
                      </span>
                      <span className="meta-item">
                        <Icon name="calendar" size={13} />
                        {formatDate(project.dueDate)}
                      </span>
                    </div>

                    <div className="proj-card__progress">
                      <div className="proj-card__progress-label">
                        <span>{progressLabel}</span>
                        <span className="proj-card__percent">{knownProgress ? `${knownProgress.percent}%` : '—'}</span>
                      </div>
                      <div className="proj-progress-track" role="progressbar" aria-label="Task completion"
                        aria-valuemin={0} aria-valuemax={100} aria-valuenow={knownProgress?.percent}>
                        <span className="proj-progress-fill" style={{ width: `${knownProgress?.percent ?? 0}%` }} />
                      </div>
                    </div>

                    <div className="proj-card__footer">
                      <span className="proj-card__visibility">
                        <Icon name={project.visibility === 'PRIVATE' ? 'lock' : 'users'} size={12} />
                        {project.visibility === 'PRIVATE' ? 'Private' : 'Public'}
                      </span>
                      <span className="proj-card__open">View project <Icon name="arrow-right" size={13} /></span>
                    </div>
                  </article>
                )
              })}
            </section>
          )}
        </main>
      </div>

      {/* Create Project Modal */}
      <CreateProjectModal
        isOpen={createModalOpen}
        members={workspaceMembers}
        currentMemberId={currentMember?.id || ''}
        onClose={() => setCreateModalOpen(false)}
        onCreateProject={handleCreateProject}
      />

      {/* Project Details Modal */}
      <ProjectDetailsModal
        project={selectedProject}
        progress={selectedProject ? progressByProject[selectedProject.id] : null}
        deleting={deletingProject}
        onClose={() => setSelectedProjectId(null)}
        onDeleteProject={handleDeleteProject}
        onOpenTasks={() => {
          setSelectedProjectId(null)
          if (selectedProject) navigate(`/my-tasks?project=${encodeURIComponent(selectedProject.id)}`)
        }}
        onOpenDashboard={() => {
          setSelectedProjectId(null)
          navigate('/dashboard')
        }}
      />

      {/* Toast */}
      {toast && (
        <div
          className={`tasks-toast tasks-toast--${toast.type}`}
          role="status"
          aria-live="polite"
        >
          <span>{toast.message}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss message"
          >
            <Icon name="x" size={14} />
          </button>
        </div>
      )}
    </div>
  )
}
