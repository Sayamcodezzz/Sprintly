import { useState } from 'react'
import { Link } from 'react-router-dom'
import AuthLayout from './AuthLayout'
import AuthInput from './AuthInput'

export default function ForgotPasswordForm() {
  const [email, setEmail] = useState('')
  const [submitted, setSubmitted] = useState(false)

  const handleSubmit = (event) => {
    event.preventDefault()
    setSubmitted(true)
  }

  return (
    <AuthLayout title="Forgot Password" subtitle="Enter your email address to reset your password.">
      <form onSubmit={handleSubmit} className="auth-form">
        <AuthInput
          label="Email Address"
          type="email"
          placeholder="Enter your email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          disabled={submitted}
          autoComplete="email"
        />
        {submitted && (
          <p className="auth-error auth-form-error" role="status">
            Password reset is not available yet because no password-reset API exists.
          </p>
        )}
        <button type="submit" className="auth-button-full" disabled={!email.trim() || submitted}>
          Request Reset
        </button>
      </form>
      <div className="auth-footer-links">
        <Link className="auth-link" to="/sign-in">Back to Sign In</Link>
      </div>
    </AuthLayout>
  )
}
