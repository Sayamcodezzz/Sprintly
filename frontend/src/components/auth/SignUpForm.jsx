import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import AuthLayout from './AuthLayout'
import AuthInput from './AuthInput'
import { apiRequest } from '../../api'

export default function SignUpForm() {
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const navigate = useNavigate()

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    if (!fullName.trim() || !email.trim() || !password || !confirmPassword) {
      setError('All fields are required.')
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.')
      return
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters.')
      return
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    setLoading(true)
    try {
      const data = await apiRequest('/api/auth/register', {
        method: 'POST',
        body: { name: fullName.trim(), email: email.trim(), password },
      })
      if (!data.requiresEmailVerification) {
        throw new Error('The server did not request email verification.')
      }

      navigate('/otp-verification', {
        state: { flow: 'signup', email: email.trim(), name: fullName.trim(), password },
      })
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout
      title="Create Account"
      subtitle="Join Sprintly and start collaborating with your team."
    >
      <form onSubmit={handleSubmit} className="auth-form" noValidate>
        <AuthInput label="Full Name" placeholder="Enter your full name" value={fullName} onChange={(e) => setFullName(e.target.value)} disabled={loading} autoComplete="name" />
        <AuthInput label="Email Address" type="email" placeholder="Enter your email" value={email} onChange={(e) => setEmail(e.target.value)} disabled={loading} autoComplete="email" />
        <AuthInput label="Password" type={showPassword ? 'text' : 'password'} placeholder="Enter your password" value={password} onChange={(e) => setPassword(e.target.value)} disabled={loading} showToggle toggleState={showPassword} onToggleChange={() => setShowPassword((value) => !value)} autoComplete="new-password" />
        <AuthInput label="Confirm Password" type={showPassword ? 'text' : 'password'} placeholder="Confirm your password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} disabled={loading} showToggle toggleState={showPassword} onToggleChange={() => setShowPassword((value) => !value)} autoComplete="new-password" />
        {error && <p className="auth-error auth-form-error" role="alert">{error}</p>}
        <button type="submit" className="auth-button-full" disabled={loading || !fullName.trim() || !email.trim() || !password || !confirmPassword}>
          {loading ? 'Creating account...' : 'Sign Up'}
        </button>
      </form>
      <div className="auth-footer-links">
        <span>Already have an account?</span>
        <Link className="auth-link" to="/sign-in">Sign In</Link>
      </div>
    </AuthLayout>
  )
}
