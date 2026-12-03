import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { api, ApiError, type User } from './api'

type Auth = {
  user: User | null; loading: boolean; error: string | null
  refresh: () => Promise<void>; authenticate: (mode: 'login' | 'register', email: string, password: string) => Promise<void>
  logout: () => Promise<void>
}
const AuthContext = createContext<Auth | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const refresh = useCallback(async () => {
    setLoading(true); setError(null)
    try { setUser((await api<{ user: User }>('/me')).user) }
    catch (error) {
      if (error instanceof ApiError && error.status === 401) setUser(null)
      else setError(error instanceof Error ? error.message : 'Не удалось проверить сессию.')
    } finally { setLoading(false) }
  }, [])
  useEffect(() => { void refresh() }, [refresh])
  const authenticate: Auth['authenticate'] = async (mode, email, password) => {
    const result = await api<{ user: User }>(`/auth/${mode}`, { email, password })
    setUser(result.user); setError(null)
  }
  const logout = async () => {
    await api('/auth/logout', {})
    if (user) {
      try {
        for (const key of Object.keys(localStorage)) if (key.startsWith(`cq-answer:${user.id}:`)) localStorage.removeItem(key)
      } catch { /* Браузер может запретить локальное хранилище. */ }
    }
    setUser(null); setError(null)
  }
  return <AuthContext.Provider value={{ user, loading, error, refresh, authenticate, logout }}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const auth = useContext(AuthContext)
  if (!auth) throw new Error('AuthProvider отсутствует.')
  return auth
}
