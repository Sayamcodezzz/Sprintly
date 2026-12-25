import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Sidebar from '../components/dashboard/Sidebar'
import Avatar from '../components/dashboard/Avatar'
import Icon from '../components/icons/Icon'
import TaskBoard from '../components/tasks/TaskBoard'
import TaskDetailsDrawer from '../components/tasks/TaskDetailsDrawer'
import CreateTaskModal from '../components/tasks/CreateTaskModal'
import {
  createProject,
  createTask,
  deleteTask,
  fetchProjectById,
  fetchProjectMembers,
  fetchProjectTasks,
  fetchTaskById,
  fetchWorkspaceMembers,
  fetchWorkspaceProjects,
  getLoggedInUserId,
  getSavedUser,
  updateTask,
} from '../api/tasks'
import { navItems } from '../data/dashboardData'

const DATE_FILTER_OPTIONS = [
  { value: 'all', label: 'All Dates' },
  { value: 'month', label: 'This Month' },
  { value: 'week', label: 'This Week' },
  { value: 'today', label: 'Today' },
  { value: 'overdue', label: 'Overdue' },
]

const STATUS_LABELS = {
  TODO: 'To Do',
  IN_PROGRESS: 'In Progress',
  HOLD: 'On Hold',
  IN_REVIEW: 'In Review',
  DONE: 'Completed',
}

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
    // Ignore storage quota errors
  }
}

function matchesDateFilter(task, filterValue) {
  if (filterValue === 'all') return true
  if (!task.dueDate) return false

  const due = new Date(task.dueDate)
  if (Number.isNaN(due.getTime())) return false

  const now = new Date()
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const dueDay = new Date(due.getFullYear(), due.getMonth(), due.getDate())

  if (filterValue === 'today') {
    return dueDay.getTime() === startOfToday.getTime()
  }

  if (filterValue === 'overdue') {
    return dueDay < startOfToday && task.status !== 'DONE'
  }

  if (filterValue === 'week') {
    const dayOfWeek = startOfToday.getDay()
    const startOfWeek = new Date(startOfToday)
    startOfWeek.setDate(startOfToday.getDate() - dayOfWeek)
    const endOfWeek = new Date(startOfWeek)
    endOfWeek.setDate(startOfWeek.getDate() + 6)
    return dueDay >= startOfWeek && dueDay <= endOfWeek
  }

  if (filterValue === 'month') {
    return (
      due.getFullYear() === now.getFullYear() &&
      due.getMonth() === now.getMonth()
    )
  }

  return true
}

function formatShortDate(dateValue) {
  if (!dateValue) return 'No due date'
  const date = new Date(dateValue)
  if (Number.isNaN(date.getTime())) return 'No due date'
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

function getInitials(name) {
  if (!name) return '?'
  const parts = name.trim().split(/\s+/)
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

function buildCalendarDays(referenceDate) {
  const year = referenceDate.getFullYear()
  const month = referenceDate.getMonth()
  const firstDay = new Date(year, month, 1)
  const lastDay = new Date(year, month + 1, 0)
  const startWeekday = firstDay.getDay()

  const cells = []
  for (let i = 0; i < startWeekday; i += 1) {
    cells.push(null)
  }
  for (let day = 1; day <= lastDay.getDate(); day += 1) {
    cells.push(new Date(year, month, day))
  }
  return cells
}

export default function MyTasks({ activeWorkspace, onNavigate }) {
  const searchInputRef = useRef(null)

  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [viewMode, setViewMode] = useState('board')
  const [dateFilter, setDateFilter] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [onlyMyTasks, setOnlyMyTasks] = useState(true)

  const [projects, setProjects] = useState([])
  const [tasks, setTasks] = useState([])
  const [workspaceMembers, setWorkspaceMembers] = useState([])
  const [projectMembersById, setProjectMembersById] = useState({})

  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [workspaceProjectsError, setWorkspaceProjectsError] = useState('')

  const [selectedTaskId, setSelectedTaskId] = useState(null)
  const [drawerSaving, setDrawerSaving] = useState(false)
  const [drawerError, setDrawerError] = useState('')

  const [createModalOpen, setCreateModalOpen] = useState(false)
  const [createModalStatus, setCreateModalStatus] = useState('IN_PROGRESS')

  const [projectIdInput, setProjectIdInput] = useState('')
  const [addingProjectId, setAddingProjectId] = useState(false)
  const [showCreateProject, setShowCreateProject] = useState(false)
  const [newProjectName, setNewProjectName] = useState('')
  const [creatingProject, setCreatingProject] = useState(false)

  const [toast, setToast] = useState(null)
  const [calendarMonth, setCalendarMonth] = useState(() => new Date())

  const showToast = useCallback((message, type = 'info') => {
    setToast({ message, type, id: Date.now() })
  }, [])

  useEffect(() => {
    if (!toast) return undefined
    const timer = window.setTimeout(() => setToast(null), 4500)
    return () => window.clearTimeout(timer)
  }, [toast])

  // Keyboard shortcut Cmd/Ctrl + K to focus top search bar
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

  const loggedInUserId = getLoggedInUserId()
  const savedUser = getSavedUser()

  const currentMember = useMemo(() => {
    if (!loggedInUserId) return null
    return (
      workspaceMembers.find((member) => member.user?.id === loggedInUserId) ||
      null
    )
  }, [workspaceMembers, loggedInUserId])

  const displayUser = useMemo(() => {
    if (currentMember?.user) return currentMember.user
    if (savedUser) return savedUser
    return {
      name: activeWorkspace?.userName || 'Sprintly User',
      email: '',
    }
  }, [currentMember, savedUser, activeWorkspace])

  const loadSingleProjectAndTasks = useCallback(async (projectId) => {
    const [projectRes, tasksRes] = await Promise.all([
      fetchProjectById(projectId),
      fetchProjectTasks(projectId),
    ])
    const project = projectRes.data
    const projectTasks = (tasksRes.data || []).map((task) => ({
      ...task,
      projectName: project.name,
    }))
    return { project, projectTasks }
  }, [])

  const loadAllData = useCallback(async () => {
    if (!activeWorkspace?.id) {
      setLoading(false)
      setLoadError('Please select a workspace first to view your tasks.')
      return
    }

    setLoading(true)
    setLoadError('')
    setWorkspaceProjectsError('')

    try {
      // Load workspace members first (used for assignee dropdowns & user match)
      const membersRes = await fetchWorkspaceMembers(activeWorkspace.id)
      setWorkspaceMembers(membersRes.data || [])
    } catch (err) {
      setLoadError(err.message || 'Failed to load workspace members.')
    }

    let loadedProjects = []
    let loadedTasks = []

    try {
      const projectsRes = await fetchWorkspaceProjects(activeWorkspace.id)
      loadedProjects = projectsRes.data || []

      const taskResults = await Promise.allSettled(
        loadedProjects.map(async (project) => {
          const res = await fetchProjectTasks(project.id)
          return (res.data || []).map((task) => ({
            ...task,
            projectName: project.name,
          }))
        }),
      )

      taskResults.forEach((result) => {
        if (result.status === 'fulfilled') {
          loadedTasks.push(...result.value)
        }
      })
    } catch (err) {
      // The existing backend GET /api/workspaces/:workspaceId/projects currently
      // throws an error due to backend typos. Surface the real error and fall
      // back to loading any real project IDs the user has added for this workspace.
      setWorkspaceProjectsError(
        err.message || 'Could not load workspace projects from the backend.',
      )

      const savedIds = getStoredProjectIds(activeWorkspace.id)
      if (savedIds.length > 0) {
        const results = await Promise.allSettled(
          savedIds.map((id) => loadSingleProjectAndTasks(id)),
        )
        results.forEach((result) => {
          if (result.status === 'fulfilled') {
            loadedProjects.push(result.value.project)
            loadedTasks.push(...result.value.projectTasks)
          }
        })
      }
    }

    setProjects(loadedProjects)
    setTasks(loadedTasks)
    setLoading(false)
  }, [activeWorkspace?.id, loadSingleProjectAndTasks])

  useEffect(() => {
    loadAllData()
  }, [loadAllData])

  const handleLoadProjectById = async (event) => {
    event.preventDefault()
    const trimmedId = projectIdInput.trim()
    if (!trimmedId) return

    if (projects.some((project) => project.id === trimmedId)) {
      showToast('This project is already loaded.', 'info')
      setProjectIdInput('')
      return
    }

    setAddingProjectId(true)
    try {
      const { project, projectTasks } = await loadSingleProjectAndTasks(trimmedId)
      setProjects((prev) => [...prev, project])
      setTasks((prev) => [
        ...prev.filter((task) => task.projectId !== project.id),
        ...projectTasks,
      ])

      const updatedIds = [...getStoredProjectIds(activeWorkspace.id), project.id]
      saveStoredProjectIds(activeWorkspace.id, updatedIds)
      setProjectIdInput('')
      showToast(`Loaded project "${project.name}" (${projectTasks.length} tasks).`, 'success')
    } catch (err) {
      showToast(err.message || 'Could not load that project ID.', 'error')
    } finally {
      setAddingProjectId(false)
    }
  }

  const handleCreateProject = async (event) => {
    event.preventDefault()
    const trimmedName = newProjectName.trim()
    if (trimmedName.length < 2) {
      showToast('Project name must be at least 2 characters.', 'error')
      return
    }

    setCreatingProject(true)
    try {
      const res = await createProject(activeWorkspace.id, {
        name: trimmedName,
        visibility: 'PUBLIC',
      })
      const created = res.data
      setProjects((prev) => [created, ...prev])
      saveStoredProjectIds(activeWorkspace.id, [
        ...getStoredProjectIds(activeWorkspace.id),
        created.id,
      ])
      setNewProjectName('')
      setShowCreateProject(false)
      showToast(`Project "${created.name}" created.`, 'success')
    } catch (err) {
      showToast(err.message || 'Failed to create project.', 'error')
    } finally {
      setCreatingProject(false)
    }
  }

  const selectedTask = useMemo(
    () => tasks.find((task) => task.id === selectedTaskId) || null,
    [tasks, selectedTaskId],
  )

  const handleSelectTask = async (task) => {
    setSelectedTaskId(task.id)
    setDrawerError('')

    try {
      const [taskRes, membersRes] = await Promise.all([
        fetchTaskById(task.projectId, task.id),
        fetchProjectMembers(task.projectId),
      ])

      if (taskRes.data) {
        setTasks((prev) =>
          prev.map((item) =>
            item.id === task.id
              ? { ...item, ...taskRes.data, projectName: item.projectName }
              : item,
          ),
        )
      }

      if (membersRes.data) {
        setProjectMembersById((prev) => ({
          ...prev,
          [task.projectId]: membersRes.data,
        }))
      }
    } catch (err) {
      setDrawerError(err.message || 'Could not refresh task details.')
    }
  }

  const handleMoveTask = async (taskId, targetStatus) => {
    const taskToMove = tasks.find((task) => task.id === taskId)
    if (!taskToMove) return
    if (taskToMove.status === targetStatus) return

    const previousTask = taskToMove

    // Optimistic update: move immediately and update column counts
    setTasks((prev) =>
      prev.map((task) =>
        task.id === taskId ? { ...task, status: targetStatus } : task,
      ),
    )

    try {
      const res = await updateTask(taskToMove.projectId, taskId, {
        status: targetStatus,
      })
      if (res.data) {
        setTasks((prev) =>
          prev.map((task) =>
            task.id === taskId
              ? {
                  ...task,
                  ...res.data,
                  assignedTo: task.assignedTo,
                  createdBy: task.createdBy,
                  projectName: task.projectName,
                }
              : task,
          ),
        )
      }
      showToast(`Moved to ${STATUS_LABELS[targetStatus] || targetStatus}.`, 'success')
    } catch (err) {
      // Revert back to the previous column on API error
      setTasks((prev) =>
        prev.map((task) => (task.id === taskId ? previousTask : task)),
      )
      showToast(
        `Could not move task: ${err.message || 'API error'}. Moved back to ${
          STATUS_LABELS[previousTask.status] || previousTask.status
        }.`,
        'error',
      )
    }
  }

  const handleUpdateTask = async (task, updates) => {
    setDrawerSaving(true)
    setDrawerError('')
    const previousTask = task

    // Update UI optimistically
    setTasks((prev) =>
      prev.map((item) => {
        if (item.id !== task.id) return item
        const nextTask = { ...item, ...updates }
        if (updates.assignedToMemberId) {
          const matchedMember = workspaceMembers.find(
            (member) => member.id === updates.assignedToMemberId,
          )
          if (matchedMember) {
            nextTask.assignedTo = {
              id: matchedMember.id,
              user: matchedMember.user,
            }
          }
        }
        return nextTask
      }),
    )

    try {
      const res = await updateTask(task.projectId, task.id, updates)
      if (res.data) {
        setTasks((prev) =>
          prev.map((item) =>
            item.id === task.id
              ? {
                  ...item,
                  ...res.data,
                  assignedTo:
                    updates.assignedToMemberId && item.assignedTo
                      ? item.assignedTo
                      : previousTask.assignedTo,
                  createdBy: previousTask.createdBy,
                  projectName: previousTask.projectName,
                }
              : item,
          ),
        )
      }
      showToast('Task updated.', 'success')
    } catch (err) {
      setTasks((prev) =>
        prev.map((item) => (item.id === task.id ? previousTask : item)),
      )
      setDrawerError(err.message || 'Failed to update task.')
      showToast(err.message || 'Failed to update task.', 'error')
    } finally {
      setDrawerSaving(false)
    }
  }

  const handleDeleteTask = async (task) => {
    const confirmed = window.confirm(`Delete "${task.title}"? This cannot be undone.`)
    if (!confirmed) return

    try {
      await deleteTask(task.projectId, task.id)
      setTasks((prev) => prev.filter((item) => item.id !== task.id))
      if (selectedTaskId === task.id) {
        setSelectedTaskId(null)
      }
      showToast('Task deleted.', 'success')
    } catch (err) {
      showToast(err.message || 'Failed to delete task.', 'error')
    }
  }

  const handleOpenCreateModal = (columnStatus) => {
    setCreateModalStatus(columnStatus)
    setCreateModalOpen(true)
  }

  const handleCreateTask = async ({
    projectId,
    targetStatus,
    title,
    description,
    priority,
    assignedToMemberId,
    dueDate,
  }) => {
    const res = await createTask(projectId, {
      title,
      description,
      priority,
      assignedToMemberId,
      dueDate: dueDate || null,
    })

    const createdTask = res.data
    const project = projects.find((item) => item.id === projectId)
    const assigneeMember =
      workspaceMembers.find((member) => member.id === createdTask.assignedToMemberId) ||
      currentMember

    let finalTask = {
      ...createdTask,
      projectName: project?.name || 'Project',
      assignedTo: assigneeMember
        ? { id: assigneeMember.id, user: assigneeMember.user }
        : null,
      createdBy: currentMember
        ? { id: currentMember.id, user: currentMember.user }
        : null,
    }

    // Backend POST always creates tasks with status TODO.
    // If the user clicked "+" on a different column, immediately PATCH the status.
    if (targetStatus && targetStatus !== 'TODO') {
      try {
        const patchRes = await updateTask(projectId, createdTask.id, {
          status: targetStatus,
        })
        if (patchRes.data) {
          finalTask = { ...finalTask, ...patchRes.data }
        }
      } catch (err) {
        showToast(
          `Task created as To Do, but could not set status to ${
            STATUS_LABELS[targetStatus] || targetStatus
          }: ${err.message}`,
          'error',
        )
      }
    }

    setTasks((prev) => [finalTask, ...prev])
    showToast('Task created successfully.', 'success')
  }

  const filteredTasks = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()

    return tasks.filter((task) => {
      if (onlyMyTasks && currentMember) {
        const isAssigned = task.assignedToMemberId === currentMember.id
        const isCreated = task.createdByMemberId === currentMember.id
        if (!isAssigned && !isCreated) return false
      }

      if (!matchesDateFilter(task, dateFilter)) return false

      if (query) {
        const titleMatch = (task.title || '').toLowerCase().includes(query)
        const descMatch = (task.description || '').toLowerCase().includes(query)
        const projectMatch = (task.projectName || '').toLowerCase().includes(query)
        if (!titleMatch && !descMatch && !projectMatch) return false
      }

      return true
    })
  }, [tasks, onlyMyTasks, currentMember, dateFilter, searchQuery])

  const drawerMembers = useMemo(() => {
    if (!selectedTask) return workspaceMembers
    const projectMembers = projectMembersById[selectedTask.projectId]
    if (projectMembers && projectMembers.length > 0) return projectMembers
    return workspaceMembers
  }, [selectedTask, projectMembersById, workspaceMembers])

  const calendarDays = useMemo(() => buildCalendarDays(calendarMonth), [calendarMonth])
  const workspaceName =
    activeWorkspace?.workspaceName || activeWorkspace?.name || 'Workspace'

  return (
    <div className="app">
      <div className="app-shell">
        <Sidebar
          items={navItems}
          active="tasks"
          onNavigate={onNavigate}
          open={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          badgeCounts={{ tasks: filteredTasks.length }}
        />

        {sidebarOpen && (
          <div
            className="sidebar-overlay"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
        )}

        <main className="main tasks-main" id="my-tasks">
          {/* Top Bar (matches DashboardHeader & Team) */}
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
                <span className="breadcrumb__current">My Tasks</span>
              </nav>
            </div>

            <Avatar
              initials={getInitials(displayUser?.name || 'U')}
              color="#8b5cf6"
              size={30}
              label={displayUser?.name || 'User'}
              className="dashboard-header__avatar"
            />
          </div>

          {/* Page Header Card (matches ProjectHeader & Team header) */}
          <section className="project-header tasks-header" aria-labelledby="tasks-title">
            <div className="project-header__main">
              <span className="tasks-header__badge" aria-hidden="true">
                <Icon name="tasks" size={24} />
              </span>

              <div className="project-header__info">
                <div className="project-title-row">
                  <h1 id="tasks-title" className="project-title">
                    My Tasks
                  </h1>
                  <span className="live-badge">
                    <span className="live-badge__dot" aria-hidden="true" />
                    {filteredTasks.length} tasks
                  </span>
                </div>

                <p className="project-desc">
                  {onlyMyTasks
                    ? 'All your assigned and created tasks across projects'
                    : 'Showing all tasks in loaded workspace projects'}
                </p>
              </div>
            </div>

            <div className="project-header__actions">
              <button
                type="button"
                className="btn btn--sync"
                onClick={loadAllData}
                disabled={loading}
              >
                <Icon name="sync" size={15} />
                {loading ? 'Refreshing...' : 'Refresh'}
              </button>
              <button
                type="button"
                className="btn tasks-btn-primary"
                onClick={() => handleOpenCreateModal('IN_PROGRESS')}
              >
                <Icon name="plus" size={15} />
                New Task
              </button>
            </div>
          </section>

          {/* Search & Controls Toolbar */}
          <section className="tasks-controls" aria-label="Task search and filters">
            <label className="channel-search tasks-search">
              <Icon name="search" size={14} className="channel-search__icon" />
              <input
                ref={searchInputRef}
                type="text"
                className="channel-search__input"
                placeholder="Search tasks or projects..."
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
              />
              {searchQuery ? (
                <button
                  type="button"
                  className="tasks-search__clear"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                >
                  <Icon name="x" size={13} />
                </button>
              ) : (
                <kbd className="channel-search__kbd">⌘ K</kbd>
              )}
            </label>

            <div className="tasks-toolbar">
              <button
                type="button"
                className={`tasks-filter-icon-btn ${onlyMyTasks ? 'is-active' : ''}`}
                onClick={() => setOnlyMyTasks((value) => !value)}
                title={
                  onlyMyTasks
                    ? 'Showing only your tasks (click to show all project tasks)'
                    : 'Showing all project tasks (click to show only yours)'
                }
                aria-label="Toggle mine vs all tasks"
              >
                <Icon name="grid" size={15} />
              </button>

              <div className="tasks-view-switcher" role="tablist" aria-label="Task view mode">
                <button
                  type="button"
                  role="tab"
                  aria-selected={viewMode === 'board'}
                  className={`tasks-view-btn ${viewMode === 'board' ? 'is-active' : ''}`}
                  onClick={() => setViewMode('board')}
                >
                  <Icon name="board" size={14} />
                  Board
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={viewMode === 'list'}
                  className={`tasks-view-btn ${viewMode === 'list' ? 'is-active' : ''}`}
                  onClick={() => setViewMode('list')}
                >
                  <Icon name="list" size={14} />
                  List
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={viewMode === 'calendar'}
                  className={`tasks-view-btn ${viewMode === 'calendar' ? 'is-active' : ''}`}
                  onClick={() => setViewMode('calendar')}
                >
                  <Icon name="calendar" size={14} />
                  Calendar
                </button>
              </div>

              <div className="select-wrap tasks-date-select">
                <select
                  className="select tasks-select"
                  value={dateFilter}
                  onChange={(event) => setDateFilter(event.target.value)}
                  aria-label="Filter by date"
                >
                  {DATE_FILTER_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                <Icon
                  name="chevron-down"
                  size={13}
                  className="select-wrap__chevron"
                />
              </div>
            </div>
          </section>

          {/* Real backend error banners (when existing workspace projects API fails) */}
          {loadError && (
            <div className="tasks-banner tasks-banner--error" role="alert">
              <Icon name="info" size={16} />
              <span>{loadError}</span>
            </div>
          )}

          {workspaceProjectsError && (
            <div className="tasks-banner tasks-banner--warn" role="alert">
              <div className="tasks-banner__text">
                <strong>Could not auto-load workspace projects:</strong>{' '}
                <span>{workspaceProjectsError}</span>
                <small>
                  Load an existing project by ID or create a new project using the working APIs below.
                </small>
              </div>

              <div className="tasks-banner__actions">
                <form className="tasks-load-project-form" onSubmit={handleLoadProjectById}>
                  <input
                    type="text"
                    className="tasks-mini-input"
                    placeholder="Paste Project ID..."
                    value={projectIdInput}
                    onChange={(event) => setProjectIdInput(event.target.value)}
                    disabled={addingProjectId}
                  />
                  <button
                    type="submit"
                    className="tasks-btn tasks-btn--secondary"
                    disabled={addingProjectId || !projectIdInput.trim()}
                  >
                    {addingProjectId ? 'Loading...' : 'Load Project'}
                  </button>
                </form>

                <button
                  type="button"
                  className="tasks-btn tasks-btn--primary"
                  onClick={() => setShowCreateProject((prev) => !prev)}
                >
                  <Icon name="plus" size={14} />
                  New Project
                </button>
              </div>

              {showCreateProject && (
                <form className="tasks-create-project-row" onSubmit={handleCreateProject}>
                  <input
                    type="text"
                    className="tasks-mini-input"
                    placeholder="New project name (e.g. Sprintly Core)"
                    value={newProjectName}
                    onChange={(event) => setNewProjectName(event.target.value)}
                    disabled={creatingProject}
                    autoFocus
                  />
                  <button
                    type="submit"
                    className="tasks-btn tasks-btn--primary"
                    disabled={creatingProject || newProjectName.trim().length < 2}
                  >
                    {creatingProject ? 'Creating...' : 'Create'}
                  </button>
                  <button
                    type="button"
                    className="tasks-btn tasks-btn--ghost"
                    onClick={() => setShowCreateProject(false)}
                  >
                    Cancel
                  </button>
                </form>
              )}
            </div>
          )}

          {/* Content Area */}
          {loading ? (
            <div className="tasks-loading">
              <div className="tasks-spinner" />
              <p>Loading your tasks from Sprintly...</p>
            </div>
          ) : viewMode === 'board' ? (
            <>
              <TaskBoard
                tasks={filteredTasks}
                selectedTaskId={selectedTaskId}
                onSelectTask={handleSelectTask}
                onDeleteTask={handleDeleteTask}
                onMoveTask={handleMoveTask}
                onAddTask={handleOpenCreateModal}
              />

              <div className="tasks-board-footer">
                <button
                  type="button"
                  className="tasks-view-all-link"
                  onClick={() => setViewMode('list')}
                >
                  View all tasks →
                </button>
              </div>
            </>
          ) : viewMode === 'list' ? (
            <section className="tasks-list-view">
              <table className="tasks-table">
                <thead>
                  <tr>
                    <th>Task</th>
                    <th>Project</th>
                    <th>Status</th>
                    <th>Priority</th>
                    <th>Assignee</th>
                    <th>Due Date</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTasks.map((task) => {
                    const assigneeName = task.assignedTo?.user?.name || 'Unassigned'
                    return (
                      <tr
                        key={task.id}
                        className={selectedTaskId === task.id ? 'is-selected' : ''}
                        onClick={() => handleSelectTask(task)}
                      >
                        <td className="tasks-table__title">{task.title}</td>
                        <td>
                          <span className="task-card__project">
                            <span className="task-card__project-icon">
                              {(task.projectName || 'P').charAt(0).toUpperCase()}
                            </span>
                            {task.projectName || 'Project'}
                          </span>
                        </td>
                        <td>
                          <span className="tasks-status-pill">
                            {STATUS_LABELS[task.status] || task.status}
                          </span>
                        </td>
                        <td>
                          <span
                            className={`task-priority task-priority--${(
                              task.priority || 'MEDIUM'
                            ).toLowerCase()}`}
                          >
                            {task.priority || 'MEDIUM'}
                          </span>
                        </td>
                        <td>
                          <div className="tasks-table__assignee">
                            <span className="task-card__avatar">
                              {getInitials(assigneeName)}
                            </span>
                            <span>{assigneeName}</span>
                          </div>
                        </td>
                        <td className="tasks-table__date">
                          {formatShortDate(task.dueDate)}
                        </td>
                      </tr>
                    )
                  })}
                  {filteredTasks.length === 0 && (
                    <tr>
                      <td colSpan={6} className="tasks-table__empty">
                        No tasks match the current filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </section>
          ) : (
            <section className="tasks-calendar-view">
              <div className="tasks-calendar__header">
                <button
                  type="button"
                  className="tasks-btn tasks-btn--ghost"
                  onClick={() =>
                    setCalendarMonth(
                      (current) =>
                        new Date(current.getFullYear(), current.getMonth() - 1, 1),
                    )
                  }
                >
                  ← Prev
                </button>
                <h2 className="tasks-calendar__month">
                  {calendarMonth.toLocaleDateString('en-US', {
                    month: 'long',
                    year: 'numeric',
                  })}
                </h2>
                <button
                  type="button"
                  className="tasks-btn tasks-btn--ghost"
                  onClick={() =>
                    setCalendarMonth(
                      (current) =>
                        new Date(current.getFullYear(), current.getMonth() + 1, 1),
                    )
                  }
                >
                  Next →
                </button>
              </div>

              <div className="tasks-calendar__weekdays">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
                  <div key={day}>{day}</div>
                ))}
              </div>

              <div className="tasks-calendar__grid">
                {calendarDays.map((dayDate, index) => {
                  if (!dayDate) {
                    return <div key={`empty-${index}`} className="tasks-cal-cell is-empty" />
                  }

                  const dayTasks = filteredTasks.filter((task) => {
                    if (!task.dueDate) return false
                    const d = new Date(task.dueDate)
                    return (
                      d.getFullYear() === dayDate.getFullYear() &&
                      d.getMonth() === dayDate.getMonth() &&
                      d.getDate() === dayDate.getDate()
                    )
                  })

                  const today = new Date()
                  const isToday =
                    dayDate.getDate() === today.getDate() &&
                    dayDate.getMonth() === today.getMonth() &&
                    dayDate.getFullYear() === today.getFullYear()

                  return (
                    <div
                      key={dayDate.toISOString()}
                      className={`tasks-cal-cell ${isToday ? 'is-today' : ''}`}
                    >
                      <span className="tasks-cal-cell__num">{dayDate.getDate()}</span>
                      <div className="tasks-cal-cell__items">
                        {dayTasks.map((task) => (
                          <button
                            key={task.id}
                            type="button"
                            className={`tasks-cal-task tasks-cal-task--${(
                              task.priority || 'MEDIUM'
                            ).toLowerCase()}`}
                            onClick={() => handleSelectTask(task)}
                          >
                            {task.title}
                          </button>
                        ))}
                      </div>
                    </div>
                  )
                })}
              </div>
            </section>
          )}
        </main>
      </div>

      {/* Right-Side Task Details Drawer */}
      <TaskDetailsDrawer
        task={selectedTask}
        members={drawerMembers}
        currentUser={displayUser}
        saving={drawerSaving}
        error={drawerError}
        onClose={() => {
          setSelectedTaskId(null)
          setDrawerError('')
        }}
        onUpdateTask={handleUpdateTask}
        onDeleteTask={handleDeleteTask}
      />

      {/* Create Task Modal */}
      <CreateTaskModal
        isOpen={createModalOpen}
        initialStatus={createModalStatus}
        projects={projects}
        members={workspaceMembers}
        currentMemberId={currentMember?.id || ''}
        onClose={() => setCreateModalOpen(false)}
        onCreateTask={handleCreateTask}
      />

      {/* Toast Notification */}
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
