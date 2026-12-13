import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { authApi, session, type Me } from '../lib/api'
import { AuthContext, RETURN_TO_KEY, type AuthState } from './authContext'

export default function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => session.get())
  const [user, setUser] = useState<Me | null>(null)
  const [checkedToken, setCheckedToken] = useState<string | null>(null)
  const [loginPath, setLoginPath] = useState('/oauth2/authorization/google')
  const [googleEnabled, setGoogleEnabled] = useState(false)

  useEffect(() => session.subscribe(setToken), [])

  useEffect(() => {
    authApi
      .config()
      .then((config) => {
        setGoogleEnabled(config.googleEnabled)
        setLoginPath(config.loginPath)
      })
      .catch(() => setGoogleEnabled(false))
  }, [])

  useEffect(() => {
    if (!token) return
    let cancelled = false
    authApi
      .me()
      .then((me) => {
        if (!cancelled) setUser(me)
      })
      .catch(() => {
        if (!cancelled) setUser(null)
      })
      .finally(() => {
        if (!cancelled) setCheckedToken(token)
      })
    return () => {
      cancelled = true
    }
  }, [token])

  const login = useCallback(
    (returnTo?: string) => {
      try {
        sessionStorage.setItem(RETURN_TO_KEY, returnTo ?? window.location.pathname)
      } catch {
        // Without storage we simply land on the trips page after signing in.
      }
      window.location.assign(authApi.loginUrl(loginPath))
    },
    [loginPath],
  )

  const logout = useCallback(() => {
    session.set(null)
    setUser(null)
  }, [])

  const value = useMemo<AuthState>(
    () => ({
      user: token ? user : null,
      loading: Boolean(token) && checkedToken !== token,
      googleEnabled,
      login,
      logout,
    }),
    [token, user, checkedToken, googleEnabled, login, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
