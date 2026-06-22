import { Link, useLocation, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { LayoutDashboard, Flame, MessageCircle, LogOut, User } from 'lucide-react'
import toast from 'react-hot-toast'
import { authService, messageService } from '../services/api'
import { useAuth } from '../contexts/AuthContext'
import { useEffect, useState } from 'react'

const NAV_ITEMS = [
  { path: '/dashboard', icon: LayoutDashboard, label: 'Matches' },
  { path: '/swipe', icon: Flame, label: 'Swipe' },
  { path: '/messages', icon: MessageCircle, label: 'Messages' },
]

export default function Navbar() {
  const location = useLocation()
  const navigate = useNavigate()
  const { user, logout: ctxLogout } = useAuth()
  const [messageCount, setMessageCount] = useState(0)

  useEffect(() => {
    if (user) {
      // Met à jour le compteur à chaque changement de page
      messageService.getConversations()
        .then(res => {
          // On compte les conversations qui ont au moins un message échangé
          const activeConvos = res.conversations.filter(c => c.lastMessage).length
          setMessageCount(activeConvos)
        })
        .catch(() => {})
    }
  }, [location.pathname, user])

  const handleLogout = () => {
    authService.logout()
    ctxLogout()
    toast.success('À bientôt ! 👋')
    navigate('/login')
  }

  const isActive = (path: string) => {
    if (path === '/messages') return location.pathname.startsWith('/messages') || location.pathname.startsWith('/chat')
    return location.pathname === path || location.pathname.startsWith(path + '/')
  }

  return (
    <nav className="navbar">
      <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
        {/* Logo */}
        <Link to="/dashboard" className="flex items-center gap-2.5 group">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary-500 to-secondary-500 flex items-center justify-center text-lg shadow-md group-hover:shadow-primary-300/50 transition-shadow">
            🏠
          </div>
          <div>
            <span className="font-bold text-slate-800 text-lg leading-none">Coloc</span>
            <span className="font-bold text-lg leading-none gradient-text">'AI</span>
          </div>
        </Link>

        {/* Nav links - desktop */}
        <div className="hidden md:flex items-center gap-1">
          {NAV_ITEMS.map(item => {
            const active = isActive(item.path)
            const Icon = item.icon
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`relative flex items-center gap-2 px-4 py-2 rounded-xl font-semibold text-sm transition-all duration-200
                  ${active ? 'text-primary-600' : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'}`}
              >
                {active && (
                  <motion.div
                    layoutId="nav-indicator"
                    className="absolute inset-0 bg-primary-50 rounded-xl"
                  />
                )}
                <span className="relative z-10 flex items-center gap-1.5">
                  <Icon size={17} />
                  {item.label}
                  {item.path === '/messages' && messageCount > 0 && (
                    <span className="w-5 h-5 rounded-full bg-secondary-500 text-white text-[10px] font-black flex items-center justify-center">
                      {messageCount}
                    </span>
                  )}
                </span>
              </Link>
            )
          })}
        </div>

        {/* User menu */}
        <div className="flex items-center gap-2">
          {user?.role === 'admin' && (
            <Link
              to="/admin"
              className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-100 hover:bg-amber-100 hover:border-amber-200 transition-all duration-200 cursor-pointer group"
              title="Panneau d'administration"
            >
              <span className="text-sm font-semibold text-amber-700 group-hover:text-amber-800 transition-colors">Admin</span>
            </Link>
          )}
          <Link
            to="/edit-profile"
            className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-100 hover:bg-primary-50 hover:border-primary-200 transition-all duration-200 cursor-pointer group"
            title="Modifier mon profil"
          >
            {user?.photos?.[0] ? (
              <img
                src={user.photos[0]}
                alt={user.name}
                className="w-7 h-7 rounded-full object-cover border-2 border-primary-200"
              />
            ) : (
              <div className="w-7 h-7 rounded-full bg-gradient-to-br from-primary-400 to-secondary-400 flex items-center justify-center text-white text-xs font-bold">
                {user?.name?.[0]?.toUpperCase() ?? 'U'}
              </div>
            )}
            <span className="text-sm font-semibold text-slate-700 group-hover:text-primary-600 transition-colors">{user?.name ?? 'Utilisateur'}</span>
            <User size={13} className="text-slate-400 group-hover:text-primary-500 transition-colors" />
          </Link>
          <button
            onClick={handleLogout}
            className="p-2.5 rounded-xl text-slate-400 hover:text-red-500 hover:bg-red-50 transition-all duration-200"
            title="Se déconnecter"
          >
            <LogOut size={18} />
          </button>
        </div>
      </div>

      {/* Mobile bottom nav */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-xl border-t border-slate-100 flex safe-bottom">
        {NAV_ITEMS.map(item => {
          const active = isActive(item.path)
          const Icon = item.icon
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`flex-1 flex flex-col items-center py-3 gap-1 text-xs font-semibold transition-colors relative
                ${active ? 'text-primary-600' : 'text-slate-400'}`}
            >
              <span className="relative">
                <Icon size={22} />
                {item.path === '/messages' && messageCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-secondary-500 text-white text-[9px] font-black flex items-center justify-center">
                    {messageCount}
                  </span>
                )}
              </span>
              {item.label}
            </Link>
          )
        })}
        {/* Profil icon mobile */}
        <Link
          to="/edit-profile"
          className={`flex-1 flex flex-col items-center py-3 gap-1 text-xs font-semibold transition-colors
            ${isActive('/edit-profile') ? 'text-primary-600' : 'text-slate-400'}`}
        >
          {user?.photos?.[0] ? (
            <img src={user.photos[0]} alt="profil" className="w-6 h-6 rounded-full object-cover border-2 border-primary-200" />
          ) : (
            <div className="w-6 h-6 rounded-full bg-gradient-to-br from-primary-400 to-secondary-400 flex items-center justify-center text-white text-[10px] font-black">
              {user?.name?.[0]?.toUpperCase() ?? 'U'}
            </div>
          )}
          Profil
        </Link>
        {user?.role === 'admin' && (
          <Link
            to="/admin"
            className={`flex-1 flex flex-col items-center py-3 gap-1 text-xs font-semibold transition-colors
              ${isActive('/admin') ? 'text-amber-600' : 'text-amber-400'}`}
          >
            <span className="text-lg">👑</span>
            Admin
          </Link>
        )}
        <button
          onClick={handleLogout}
          className="flex-1 flex flex-col items-center py-3 gap-1 text-xs font-semibold text-slate-400 hover:text-red-400 transition-colors"
        >
          <LogOut size={22} />
          Quitter
        </button>
      </div>
    </nav>
  )
}
