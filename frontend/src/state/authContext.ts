import { createContext, useContext } from 'react'
import type { Me } from '../lib/api'

export interface AuthState {
  user: Me | null
  /** True while we check a stored session. */
  loading: boolean
  googleEnabled: boolean
  /** Sends the browser to Google; after signing in it comes back to `returnTo`. */
  login: (returnTo?: string) => void
  logout: () => void
}

export const AuthContext = createContext<AuthState | null>(null)

export function useAuth(): AuthState {
  const value = useContext(AuthContext)
  if (!value) throw new Error('useAuth must be used inside AuthProvider')
  return value
}

export const RETURN_TO_KEY = 'atlas.returnTo'
