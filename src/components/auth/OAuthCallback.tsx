import React, { useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'

export const OAuthCallback: React.FC = () => {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { completeOAuthLogin } = useAuth()

  useEffect(() => {
    const processCallback = async () => {
      try {
        await completeOAuthLogin({
          token: searchParams.get('token') || undefined,
          email: searchParams.get('email') || undefined,
          username: searchParams.get('username') || undefined,
          provider: searchParams.get('provider') || undefined,
          error: searchParams.get('error') || undefined,
        })
        navigate('/quantity', { replace: true })
      } catch {
        navigate('/login', { replace: true })
      }
    }

    processCallback()
  }, [searchParams, completeOAuthLogin, navigate])

  return (
    <div className="oauth-callback">
      <h2>Processing login…</h2>
    </div>
  )
}
