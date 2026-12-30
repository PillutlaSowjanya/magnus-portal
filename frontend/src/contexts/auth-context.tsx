import * as React from 'react'
import { api } from '@/lib/api'
import type { User } from '@/types/api'

interface AuthContextValue {
  user: User | null
  isLoading: boolean
  canManage: boolean
  isAdmin: boolean
  login: (email: string, password: string) => Promise<void>
  adminLogin: (email: string, password: string) => Promise<void>
  register: (fullName: string, email: string, password: string) => Promise<void>
  logout: () => Promise<void>
  refresh: () => Promise<void>
}

const AuthContext = React.createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = React.useState<User | null>(null)
  const [isLoading, setIsLoading] = React.useState(true)

  const refresh = React.useCallback(async () => {
    try {
      const me = await api.auth.me()
      setUser(me)
    } catch {
      setUser(null)
    } finally {
      setIsLoading(false)
    }
  }, [])

  React.useEffect(() => {
    void refresh()
  }, [refresh])

  const login = React.useCallback(async (email: string, password: string) => {
    const result = await api.auth.login(email, password)
    setUser(result.user)
  }, [])

  const adminLogin = React.useCallback(async (email: string, password: string) => {
    const result = await api.auth.adminLogin(email, password)
    setUser(result.user)
  }, [])

  const register = React.useCallback(async (fullName: string, email: string, password: string) => {
    const result = await api.auth.register(fullName, email, password)
    setUser(result.user)
  }, [])

  const logout = React.useCallback(async () => {
    try {
      await api.auth.logout()
    } finally {
      setUser(null)
    }
  }, [])

  const value = React.useMemo<AuthContextValue>(
    () => ({
      user,
      isLoading,
      canManage: user?.role === 'admin' || user?.role === 'hr',
      isAdmin: user?.role === 'admin',
      login,
      adminLogin,
      register,
      logout,
      refresh,
    }),
    [user, isLoading, login, adminLogin, register, logout, refresh],
  )

  return <AuthContext value={value}>{children}</AuthContext>
}

export function useAuth(): AuthContextValue {
  const ctx = React.useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
