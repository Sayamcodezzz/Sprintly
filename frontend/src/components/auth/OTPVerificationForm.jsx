import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import AuthLayout from './AuthLayout'
import OTPInput from './OTPInput'
import { apiRequest, setAccessToken } from '../../api'

export default function OTPVerificationForm({ onWorkspaceSelected }) {
  const location = useLocation()
  const navigate = useNavigate()
  const registration = location.state
  const [otp, setOtp] = useState('')
  const [countdown, setCountdown] = useState(60)
  const [loading, setLoading] = useState(false)
  const [resending, setResending] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (countdown <= 0) return undefined
    const timer = window.setInterval(() => {
      setCountdown((value) => Math.max(0, value - 1))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [countdown])

  if (!registration?.email) {
    return (
      <AuthLayout title="Verify Your Email" subtitle="We've sent a verification code to your registered email address.">
        <p className="auth-error auth-form-error">Registration details are missing. Please sign up again.</p>
        <Link className="auth-button-full auth-button-link" to="/sign-up">Back to Sign Up</Link>
      </AuthLayout>
    )
  }

  const handleVerify = async (event) => {
    event.preventDefault()
    setError('')
    if (!/^\d{6}$/.test(otp)) {
      setError('Please enter the complete 6-digit code.')
      return
    }
    setLoading(true)
    try {
      const data = await apiRequest('/api/auth/verify-email', {
        method: 'POST',
        body: {
          email: registration.email,
          otp,
          name: registration.name,
          password: registration.password,
        },
      })
      onWorkspaceSelected(null)
      setAccessToken(data.data.accessToken)
      if (data.data.user) {
        sessionStorage.setItem('sprintly-current-user', JSON.stringify(data.data.user))
      }
      navigate('/workspace-onboarding', { replace: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleResend = async () => {
    if (countdown > 0 || resending) return
    setResending(true)
    setError('')
    try {
      await apiRequest('/api/auth/resend-otp', {
        method: 'POST',
        body: { email: registration.email },
      })
      setCountdown(60)
    } catch (err) {
      setError(err.message)
    } finally {
      setResending(false)
    }
  }

  return (
    <AuthLayout title="Verify Your Email" subtitle="We've sent a verification code to your registered email address.">
      <form onSubmit={handleVerify} className="auth-form otp-form">
        <OTPInput value={otp} onChange={setOtp} disabled={loading} />
        {error && <p className="auth-error auth-form-error" role="alert">{error}</p>}
        <button type="submit" className="auth-button-full" disabled={loading || !/^\d{6}$/.test(otp)}>
          {loading ? 'Verifying...' : 'Verify OTP'}
        </button>
        <button type="button" className="resend-button" onClick={handleResend} disabled={countdown > 0 || resending}>
          {resending ? 'Sending...' : countdown > 0 ? `Resend OTP in ${countdown}s` : 'Resend OTP'}
        </button>
      </form>
    </AuthLayout>
  )
}
