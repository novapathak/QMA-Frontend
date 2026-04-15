import React from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'

interface ProtectedRouteProps {
  children: React.ReactNode
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children }) => {
  const { initialized, isLoggedIn } = useAuth()

  if (!initialized) {
    return null
  }

  if (!isLoggedIn) {
    return <Navigate to="/login" replace />
  }

  return <>{children}</>
}

interface GuestRouteProps {
  children: React.ReactNode
}

export const GuestRoute: React.FC<GuestRouteProps> = ({ children }) => {
  const { initialized, isLoggedIn } = useAuth()

  if (!initialized) {
    return null
  }

  if (isLoggedIn) {
    return <Navigate to="/quantity" replace />
  }

  return <>{children}</>
}
