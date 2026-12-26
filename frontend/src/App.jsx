import { useCallback, useState } from 'react'
import { WorkspaceContext } from './context/WorkspaceContext'
import { logoutSession } from './api'
import { PENDING_INVITE_KEY } from './services/workspace.service'
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import Dashboard from './pages/Dashboard'
import Assistant from './pages/Assistant'
import Workspace from './pages/Workspace'
import MyTasks from './pages/MyTasks'
import Team from './pages/Team'
import Projects from './pages/Projects'
import SignInForm from './components/auth/SignInForm'
import SignUpForm from './components/auth/SignUpForm'
import OTPVerificationForm from './components/auth/OTPVerificationForm'
import ForgotPasswordForm from './components/auth/ForgotPasswordForm'
import WorkspaceOnboardingPage from './components/auth/WorkspaceOnboardingPage'
import WorkspaceSelectionPage from './components/auth/WorkspaceSelectionPage'

const getSavedWorkspace = () => {
  try {
    return JSON.parse(sessionStorage.getItem('sprintly-active-workspace') || 'null')
  } catch {
    return null
  }
}

function AppRoutes() {
  const { pathname } = useLocation()
  const activeNav = ({ '/dashboard': 'home', '/assistant': 'assistant', '/my-tasks': 'tasks', '/projects': 'projects', '/team': 'team', '/workspace': 'workspace' })[pathname] || 'home'
  const [activeWorkspace, setActiveWorkspace] = useState(getSavedWorkspace)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    try { return localStorage.getItem('sprintly-sidebar-collapsed') === 'true' } catch { return false }
  })
  const navigate = useNavigate()

  const toggleSidebar = () => {
    const next = !sidebarCollapsed
    setSidebarCollapsed(next)
    try { localStorage.setItem('sprintly-sidebar-collapsed', String(next)) } catch { /* preferences may be unavailable */ }
  }

  const setWorkspace = useCallback((workspace) => {
    setActiveWorkspace(workspace)
    if (workspace) {
      sessionStorage.setItem('sprintly-active-workspace', JSON.stringify(workspace))
    } else {
      sessionStorage.removeItem('sprintly-active-workspace')
    }
  }, [])

  const switchWorkspace = (workspace) => {
    setWorkspace(workspace)
    // Clear project-specific query parameters when switching tenant.
    navigate(pathname, { replace: true })
  }

  const logout = async () => {
    // The backend revokes the current refresh-token session and clears its cookie.
    await logoutSession()
    sessionStorage.removeItem('sprintly-current-user')
    sessionStorage.removeItem(PENDING_INVITE_KEY)
    setWorkspace(null)
    navigate('/sign-in', { replace: true })
  }

  const handleNavigate = (navId) => {
    if (navId === 'assistant') {
      navigate('/assistant')
    } else if (navId === 'tasks') {
      navigate('/my-tasks')
    } else if (navId === 'team') {
      navigate('/team')
    } else if (navId === 'projects') {
      navigate('/projects')
    } else if (navId === 'home') {
      navigate('/dashboard')
    } else if (navId === 'workspace') {
      navigate('/workspace')
    }
  }

  return (
    <WorkspaceContext.Provider value={{ activeWorkspace, switchWorkspace, setWorkspace, logout, sidebarCollapsed, toggleSidebar }}>
    <Routes>
      <Route path="/" element={<Navigate to="/sign-in" replace />} />
      <Route path="/sign-in" element={<SignInForm onWorkspaceSelected={setWorkspace} />} />
      <Route path="/sign-up" element={<SignUpForm />} />
      <Route path="/otp-verification" element={<OTPVerificationForm onWorkspaceSelected={setWorkspace} />} />
      <Route path="/forgot-password" element={<ForgotPasswordForm />} />
      <Route
        path="/workspace-onboarding"
        element={<WorkspaceOnboardingPage onWorkspaceCreated={setWorkspace} onLogout={logout} />}
      />
      <Route
        path="/workspace-selection"
        element={<WorkspaceSelectionPage onWorkspaceSelected={setWorkspace} onLogout={logout} />}
      />
      <Route
        path="/assistant"
        element={activeWorkspace ? (
          <Assistant key={activeWorkspace.id} activeWorkspace={activeWorkspace} onNavigate={handleNavigate} />
        ) : <Navigate to="/sign-in" replace />}
      />
      <Route
        path="/projects"
        element={
          activeWorkspace ? (
            <Projects key={activeWorkspace.id}
              activeWorkspace={activeWorkspace}
              onNavigate={handleNavigate}
            />
          ) : (
            <Navigate to="/sign-in" replace />
          )
        }
      />
      <Route
        path="/dashboard"
        element={activeWorkspace ? <Dashboard key={activeWorkspace.id} activeNav={activeNav} onNavigate={handleNavigate} activeWorkspace={activeWorkspace} /> : <Navigate to="/sign-in" replace />}
      />
      <Route
        path="/my-tasks"
        element={
          activeWorkspace ? (
            <MyTasks key={activeWorkspace.id}
              activeWorkspace={activeWorkspace}
              onNavigate={handleNavigate}
              onSelectWorkspace={setWorkspace}
            />
          ) : (
            <Navigate to="/sign-in" replace />
          )
        }
      />
      <Route
        path="/team"
        element={
          activeWorkspace ? (
            <Team key={activeWorkspace.id}
              activeWorkspace={activeWorkspace}
              onNavigate={handleNavigate}
            />
          ) : (
            <Navigate to="/sign-in" replace />
          )
        }
      />
      <Route
        path="/workspace"
        element={
          activeWorkspace ? (
            <Workspace key={activeWorkspace.id} onNavigate={handleNavigate} activeWorkspace={activeWorkspace} />
          ) : (
            <Navigate to="/sign-in" replace />
          )
        }
      />
      <Route path="*" element={<Navigate to="/sign-in" replace />} />
    </Routes>
    </WorkspaceContext.Provider>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  )
}