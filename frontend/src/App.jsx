import { useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import Dashboard from './pages/Dashboard'
import Workspace from './pages/Workspace'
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

export default function App() {
  const [activeNav, setActiveNav] = useState('projects')
  const [activeWorkspace, setActiveWorkspace] = useState(getSavedWorkspace)

  const setWorkspace = (workspace) => {
    setActiveWorkspace(workspace)
    if (workspace) {
      sessionStorage.setItem('sprintly-active-workspace', JSON.stringify(workspace))
    } else {
      sessionStorage.removeItem('sprintly-active-workspace')
    }
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/sign-in" replace />} />
        <Route path="/sign-in" element={<SignInForm />} />
        <Route path="/sign-up" element={<SignUpForm />} />
        <Route path="/otp-verification" element={<OTPVerificationForm />} />
        <Route path="/forgot-password" element={<ForgotPasswordForm />} />
        <Route
          path="/workspace-onboarding"
          element={<WorkspaceOnboardingPage onWorkspaceCreated={setWorkspace} />}
        />
        <Route
          path="/workspace-selection"
          element={
            <WorkspaceSelectionPage
              activeWorkspace={activeWorkspace}
              onSelectWorkspace={setWorkspace}
            />
          }
        />
        <Route
          path="/dashboard"
          element={
            <Dashboard
              activeNav={activeNav}
              onNavigate={setActiveNav}
              activeWorkspace={activeWorkspace}
            />
          }
        />
        <Route
          path="/workspace"
          element={
            activeWorkspace
              ? <Workspace onNavigate={setActiveNav} activeWorkspace={activeWorkspace} />
              : <Navigate to="/workspace-selection" replace />
          }
        />
        <Route path="*" element={<Navigate to="/sign-in" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
