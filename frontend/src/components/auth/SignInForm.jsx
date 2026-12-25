import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import AuthLayout from './AuthLayout'
import AuthInput from './AuthInput'
import { apiRequest, setAccessToken } from '../../api'
import { PENDING_INVITE_KEY } from '../../services/workspace.service'

export default function SignInForm({ onWorkspaceSelected }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const navigate = useNavigate()

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    if (!email.trim() || !password) {
      setError('Email and password are required.')
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.')
      return
    }

    setLoading(true)
    try {
      const data = await apiRequest('/api/auth/login', {
        method: 'POST',
        body: { email: email.trim(), password },
      })
      onWorkspaceSelected(null)
      setAccessToken(data.data.accessToken)
      if (data.data.user) {
        sessionStorage.setItem('sprintly-current-user', JSON.stringify(data.data.user))
      } else {
        sessionStorage.removeItem('sprintly-current-user')
      }
      const response = await apiRequest('/api/workspaces', { authenticated: true })
      const workspaces = response.data
      if (!Array.isArray(workspaces)) throw new Error('Unable to load workspace memberships.')
      if (sessionStorage.getItem(PENDING_INVITE_KEY) || workspaces.length === 0) {
        // Invitations and incomplete registration are the only onboarding cases.
        navigate('/workspace-onboarding', { replace: true })
      } else {
        onWorkspaceSelected(workspaces[0])
        navigate('/workspace', { replace: true })
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout
      title="Sign In"
      subtitle="Enter your email/employee ID and password to sign in!"
    >
      <form onSubmit={handleSubmit} className="auth-form" noValidate>
        <AuthInput
          label="Email or Employee ID"
          type="email"
          placeholder="Enter your email or employee ID"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          disabled={loading}
          autoComplete="email"
        />
        <AuthInput
          label="Password"
          type={showPassword ? 'text' : 'password'}
          placeholder="Enter your password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          disabled={loading}
          showToggle
          toggleState={showPassword}
          onToggleChange={() => setShowPassword((visible) => !visible)}
          autoComplete="current-password"
        />
        {error && <p className="auth-error auth-form-error" role="alert">{error}</p>}
        <button
          type="submit"
          className="auth-button-full"
          disabled={loading || !email.trim() || !password}
        >
          {loading ? 'Signing in...' : 'Continue'}
        </button>
      </form>
      <div className="auth-footer-links">
        <Link className="auth-link" to="/forgot-password">Forgot password?</Link>
        <span>Don't have an account?</span>
        <Link className="auth-link" to="/sign-up">Sign Up</Link>
      </div>
    </AuthLayout>
  )
}
