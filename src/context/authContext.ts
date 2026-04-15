import { createContext } from 'react'
import type { User, LoginRequest, RegisterRequest, OAuthCallbackParams } from '../types'

export interface AuthContextType {
  user: User | null
  loading: boolean
  initialized: boolean
  isLoggedIn: boolean
  login: (data: LoginRequest) => Promise<void>
  register: (data: RegisterRequest) => Promise<void>
  startGoogleLogin: () => void
  completeOAuthLogin: (params: OAuthCallbackParams) => Promise<void>
  logout: () => void
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined)
