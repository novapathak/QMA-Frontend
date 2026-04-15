import React, { useEffect, useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import type { LoginRequest } from '../../types'
import { metadataService } from '../../services/metadataService'
import './Auth.css'

export const Login: React.FC = () => {
  const navigate = useNavigate()
  const { login, startGoogleLogin, loading } = useAuth()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [googleLoginEnabled, setGoogleLoginEnabled] = useState(false)

  useEffect(() => {
    metadataService
      .getMeasurements()
      .then((metadata) => setGoogleLoginEnabled(metadata.googleOAuthEnabled))
      .catch(() => setGoogleLoginEnabled(false))
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (!username.trim() || !password) {
      setError('Please fill in all fields')
      return
    }

    if (password.length < 8) {
      setError('Password must be at least 8 characters')
      return
    }

    try {
      const loginData: LoginRequest = { username: username.trim(), password }
      await login(loginData)
      navigate('/quantity')
    } catch (err: unknown) {
      const message =
        err && typeof err === 'object' && 'response' in err
          ? (err as { response?: { data?: { message?: string } } }).response
              ?.data?.message
          : undefined
      setError(message || 'Invalid username or password')
    }
  }

  return (
    <div className="auth-container">
      <div className="auth-card">
        <div className="auth-card-layout">
          <aside className="auth-left-tag" aria-label="Quantity Measurement illustration">
            <div className="auth-left-tag-card">
              <img
                className="auth-left-tag-icon"
                src="/login-illustration.png"
                alt="Quantity measurement dashboard"
              />
              <div className="auth-left-tag-text">
                <div className="auth-left-tag-title">Quantity Measurement</div>
                <div className="auth-left-tag-sub">Measure, compare, convert</div>
              </div>
            </div>
          </aside>

          <div className="auth-right">
            <div className="auth-header">
              <div className="auth-tabs">
                <button className="auth-tab auth-tab--active" type="button">
                  Login
                </button>
                <button
                  className="auth-tab"
                  type="button"
                  onClick={() => navigate('/register')}
                >
                  Signup
                </button>
              </div>
              <h2>Login</h2>
              <p>Welcome back!</p>
            </div>

            <form onSubmit={handleSubmit} className="auth-form">
              {error && <div className="auth-error">{error}</div>}

              <div className="form-group">
                <label htmlFor="username">Username</label>
                <input
                  id="username"
                  type="text"
                  placeholder="Enter your username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  disabled={loading}
                />
              </div>

              <div className="form-group">
                <label htmlFor="password">Password</label>
                <div className="password-input-wrapper">
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={loading}
                  />
                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowPassword(!showPassword)}
                    disabled={loading}
                  >
                    {showPassword ? '👁️' : '👁️‍🗨️'}
                  </button>
                </div>
              </div>

              <button type="submit" className="auth-button" disabled={loading}>
                {loading ? 'Loading...' : 'Login'}
              </button>

              {googleLoginEnabled && (
                <button
                  type="button"
                  className="auth-button auth-button--secondary"
                  onClick={startGoogleLogin}
                  disabled={loading}
                >
                  {loading ? 'Loading...' : 'Continue with Google'}
                </button>
              )}
            </form>

            <div className="auth-footer">
              <p>
                Don&apos;t have an account?{' '}
                <Link to="/register">Register here</Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
