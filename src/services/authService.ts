import httpClient from '../utils/http'
import type {
  LoginRequest,
  RegisterRequest,
  AuthResponse,
  OAuthCallbackParams,
  User,
} from '../types'

const TOKEN_KEY = 'qm_token'
const USER_KEY = 'qm_user'
const OAUTH2_URL =
  import.meta.env.VITE_OAUTH2_AUTHORIZATION_URL || '/api/v1/auth/google'

const toUser = (response: AuthResponse): User => ({
  username: response.username,
  email: response.email,
  fullName: response.fullName,
  authProvider: response.authProvider,
  authorities: response.authorities,
})

export const authService = {
  register: async (data: RegisterRequest): Promise<AuthResponse> => {
    const response = await httpClient.post<AuthResponse>('/auth/register', data)
    authService.saveSession(response.data)
    return response.data
  },

  login: async (data: LoginRequest): Promise<AuthResponse> => {
    const response = await httpClient.post<AuthResponse>('/auth/login', data)
    authService.saveSession(response.data)
    return response.data
  },

  startGoogleLogin: (): void => {
    window.location.href = OAUTH2_URL
  },

  logout: (): void => {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(USER_KEY)
  },

  getToken: (): string | null => {
    return localStorage.getItem(TOKEN_KEY)
  },

  isLoggedIn: (): boolean => {
    return !!authService.getToken()
  },

  getCurrentUser: (): User | null => {
    const raw = localStorage.getItem(USER_KEY)
    if (!raw) {
      return null
    }

    try {
      return JSON.parse(raw) as User
    } catch {
      localStorage.removeItem(USER_KEY)
      return null
    }
  },

  saveSession: (res: AuthResponse): void => {
    if (res.accessToken) {
      localStorage.setItem(TOKEN_KEY, res.accessToken)
    }
    localStorage.setItem(USER_KEY, JSON.stringify(toUser(res)))
  },

  completeOAuthCallback: (params: OAuthCallbackParams): void => {
    if (params.error) {
      throw new Error(params.error || 'Google authentication failed')
    }

    if (!params.token) {
      throw new Error('Missing OAuth access token')
    }

    localStorage.setItem(TOKEN_KEY, params.token)
  },

  hydrateUserFromApi: async (): Promise<User> => {
    const response = await httpClient.get<AuthResponse>('/auth/me')
    const user = toUser(response.data)
    localStorage.setItem(USER_KEY, JSON.stringify(user))
    return user
  },
}
