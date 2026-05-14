import React, { createContext, useContext, useState, useCallback, type ReactNode } from 'react'
import type { User, AuthState } from '../types'

// ─── Context Shape ────────────────────────────────────────────────────────────

interface AuthContextValue extends AuthState {
  login: (user: User, token: string) => void
  logout: () => void
  updateUser: (data: Partial<User>) => void
}

// ─── Context Factory ──────────────────────────────────────────────────────────

const AuthContext = createContext<AuthContextValue | null>(null)

// ─── Auth Provider ────────────────────────────────────────────────────────────

function readStoredUser(): User | null {
  try {
    const raw = localStorage.getItem('colocai_user')
    if (!raw || raw === 'undefined' || raw === '') return null
    return JSON.parse(raw) as User
  } catch {
    return null
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(readStoredUser)
  const [token, setToken] = useState<string | null>(
    () => localStorage.getItem('colocai_token'),
  )

  const login = useCallback((newUser: User, newToken: string) => {
    setUser(newUser)
    setToken(newToken)
    localStorage.setItem('colocai_user', JSON.stringify(newUser))
    localStorage.setItem('colocai_token', newToken)
  }, [])

  const logout = useCallback(() => {
    setUser(null)
    setToken(null)
    localStorage.removeItem('colocai_user')
    localStorage.removeItem('colocai_token')
    localStorage.removeItem('colocai_preferences')
  }, [])

  const updateUser = useCallback((data: Partial<User>) => {
    setUser(prev => {
      if (!prev) return prev
      const updated = { ...prev, ...data }
      localStorage.setItem('colocai_user', JSON.stringify(updated))
      return updated
    })
  }, [])

  return (
    <AuthContext.Provider value={{ user, token, login, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  )
}

// ─── useAuth Hook ─────────────────────────────────────────────────────────────

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}

export default AuthContext
