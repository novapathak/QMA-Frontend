import React, { useState, useCallback, useEffect } from 'react'
import type {
  AuthResponse,
  LoginRequest,
  OAuthCallbackParams,
  RegisterRequest,
  User,
} from '../types'
import { authService } from '../services/authService'
import { AuthContext, type AuthContextType } from './authContext'

const toUser = (response: AuthResponse): User => ({
  username: response.username,
  email: response.email,
  fullName: response.fullName,
  authProvider: response.authProvider,
  authorities: response.authorities,
})

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<AuthContextType['user']>(null)
  const [loading, setLoading] = useState(false)
  const [initialized, setInitialized] = useState(false)

  useEffect(() => {
    const currentUser = authService.getCurrentUser()
    const token = authService.getToken()

    if (currentUser && token) {
      setUser(currentUser)
      setInitialized(true)
      return
    }

    if (currentUser && !token) {
      authService.logout()
    }

    if (token) {
      authService
        .hydrateUserFromApi()
        .then(setUser)
        .catch(() => authService.logout())
        .finally(() => setInitialized(true))
      return
    }

    setInitialized(true)
  }, [])

  const login = useCallback(async (data: LoginRequest) => {
    setLoading(true)
    try {
      const response = await authService.login(data)
      setUser(toUser(response))
    } finally {
      setLoading(false)
    }
  }, [])

  const register = useCallback(async (data: RegisterRequest) => {
    setLoading(true)
    try {
      const response = await authService.register(data)
      setUser(toUser(response))
    } finally {
      setLoading(false)
    }
  }, [])

  const startGoogleLogin = useCallback(() => {
    authService.startGoogleLogin()
  }, [])

  const completeOAuthLogin = useCallback(async (params: OAuthCallbackParams) => {
    setLoading(true)
    try {
      authService.completeOAuthCallback(params)
      const userData = await authService.hydrateUserFromApi()
      setUser(userData)
    } finally {
      setLoading(false)
    }
  }, [])

  const logout = useCallback(() => {
    authService.logout()
    setUser(null)
  }, [])

  const value: AuthContextType = {
    user,
    loading,
    initialized,
    isLoggedIn: !!user,
    login,
    register,
    startGoogleLogin,
    completeOAuthLogin,
    logout,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
