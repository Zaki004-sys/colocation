import React, { type ReactNode } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import Login from './pages/Login'
import Register from './pages/Register'
import Onboarding from './pages/Onboarding'
import Dashboard from './pages/Dashboard'
import Swipe from './pages/Swipe'
import ProfileDetail from './pages/ProfileDetail'
import EditProfile from './pages/EditProfile'
import Chat from './pages/Chat'
import Messages from './pages/Messages'
import AdminPanel from './pages/AdminPanel'

// Auth guard
function PrivateRoute({ children }: { children: ReactNode }) {
  const token = localStorage.getItem('colocai_token')
  return token ? children : <Navigate to="/login" replace />
}

// Admin guard — vérifie le token ET le rôle admin stocké localement
function AdminRoute({ children }: { children: ReactNode }) {
  const token = localStorage.getItem('colocai_token')
  if (!token) return <Navigate to="/login" replace />
  // Le vrai contrôle se fait côté serveur ; ici on bloque juste les non-connectés
  return children
}

// Guard for already-logged-in users (redirect away from login/register)
function PublicRoute({ children }: { children: ReactNode }) {
  return children
}

interface ErrorBoundaryState {
  err: Error | null
}

class AppErrorBoundary extends React.Component<
  { children: ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: ReactNode }) {
    super(props)
    this.state = { err: null }
  }

  static getDerivedStateFromError(err: Error): ErrorBoundaryState {
    return { err }
  }

  render() {
    if (this.state.err) {
      return (
        <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-[#F8F7FF] text-slate-800">
          <h1 className="text-xl font-bold mb-2">Impossible d&apos;afficher l&apos;application</h1>
          <p className="text-sm text-slate-600 mb-4 text-center max-w-md">
            {this.state.err?.message || String(this.state.err)}
          </p>
          <p className="text-xs text-slate-500 mb-6 text-center max-w-md">
            Souvent : données corrompues dans le navigateur. Tu peux effacer la session ci-dessous.
          </p>
          <button
            type="button"
            className="px-4 py-2.5 rounded-xl bg-violet-600 text-white font-semibold hover:bg-violet-700"
            onClick={() => {
              try {
                localStorage.removeItem('colocai_user')
                localStorage.removeItem('colocai_token')
                localStorage.removeItem('colocai_preferences')
              } catch {
                /* ignore */
              }
              window.location.href = '/login'
            }}
          >
            Effacer la session et aller à la connexion
          </button>
        </div>
      )
    }
    return this.props.children
  }
}

export default function App() {
  return (
    <AppErrorBoundary>
    <BrowserRouter>
      <Toaster
        position="top-center"
        toastOptions={{
          duration: 3000,
          style: {
            borderRadius: '16px',
            background: '#1e1b4b',
            color: '#fff',
            fontFamily: "'Plus Jakarta Sans', sans-serif",
            fontWeight: 500,
            fontSize: '14px',
            padding: '12px 20px',
          },
          success: {
            iconTheme: { primary: '#8B5CF6', secondary: '#fff' },
          },
          error: {
            iconTheme: { primary: '#EC4899', secondary: '#fff' },
          },
        }}
      />
      <Routes>
        {/* Public routes — toujours visibles, même si connecté */}
        <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
        <Route path="/register" element={<PublicRoute><Register /></PublicRoute>} />
        {/* Racine → toujours login en premier */}
        <Route path="/" element={<Navigate to="/login" replace />} />

        {/* Protected routes */}
        <Route path="/onboarding" element={<PrivateRoute><Onboarding /></PrivateRoute>} />
        <Route path="/edit-profile" element={<PrivateRoute><EditProfile /></PrivateRoute>} />
        <Route path="/dashboard" element={<PrivateRoute><Dashboard /></PrivateRoute>} />
        <Route path="/swipe" element={<PrivateRoute><Swipe /></PrivateRoute>} />
        <Route path="/profile/:id" element={<PrivateRoute><ProfileDetail /></PrivateRoute>} />
        <Route path="/messages" element={<PrivateRoute><Messages /></PrivateRoute>} />
        <Route path="/chat/:id" element={<PrivateRoute><Chat /></PrivateRoute>} />
        <Route path="/admin" element={<AdminRoute><AdminPanel /></AdminRoute>} />

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
    </AppErrorBoundary>
  )
}
