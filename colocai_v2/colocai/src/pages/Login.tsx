import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Eye, EyeOff, Mail, Lock, Sparkles, ArrowRight, XCircle } from 'lucide-react'
import toast from 'react-hot-toast'
import { authService, matchService } from '../services/api'
import { useAuth } from '../contexts/AuthContext'
import type { User } from '../types'

const PARTICLES = Array.from({ length: 12 }, (_, i) => ({
  id: i,
  size: Math.random() * 8 + 4,
  left: Math.random() * 100,
  delay: Math.random() * 8,
  duration: Math.random() * 6 + 8,
}))

interface FormErrors {
  email?: string
  password?: string
}

export default function Login() {
  const navigate = useNavigate()
  const { login: ctxLogin } = useAuth()
  const [form, setForm] = useState({ email: '', password: '' })
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState<FormErrors>({})
  const [submitError, setSubmitError] = useState('')

  const validate = () => {
    const e: FormErrors = {}
    if (!form.email) e.email = 'Email requis'
    else if (!/\S+@\S+\.\S+/.test(form.email)) e.email = 'Email invalide'
    if (!form.password) e.password = 'Mot de passe requis'
    else if (form.password.length < 6) e.password = '6 caractères minimum'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!validate()) return
    setSubmitError('')
    setLoading(true)
    try {
      const res = await authService.login(form.email, form.password)
      ctxLogin(res.user, res.token)
      
      // Restaurer les préférences sauvegardées depuis le serveur
      if (res.user.onboardingDone) {
        try {
          const prefs = await matchService.getPreferences()
          if (Object.keys(prefs).length > 0) {
            localStorage.setItem('colocai_preferences', JSON.stringify(prefs))
          }
        } catch { /* silent */ }
      }
      
      toast.success('Connexion réussie ! 🎉')
      if (!res.user.onboardingDone) {
        navigate('/onboarding')
      } else {
        navigate('/dashboard')
      }
    } catch (err) {
      const msg = (err as Error).message || 'Identifiants incorrects'
      setSubmitError(msg)
    } finally {
      setLoading(false)
    }
  }

  // Demo login (offline mode)
  const handleDemoLogin = () => {
    const demoUser: User = { id: 'demo', name: 'Demo User', email: 'demo@colocai.fr', onboardingDone: false }
    ctxLogin(demoUser, 'demo_token')
    toast.success('Mode démo activé ! 🚀')
    navigate('/onboarding')
  }

  return (
    <div className="min-h-screen relative overflow-hidden flex items-center justify-center bg-[#0D0B1E]">
      {/* Animated background */}
      <div className="absolute inset-0">
        <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(ellipse_at_top_left,_rgba(139,92,246,0.25)_0%,_transparent_60%)]" />
        <div className="absolute bottom-0 right-0 w-full h-full bg-[radial-gradient(ellipse_at_bottom_right,_rgba(236,72,153,0.2)_0%,_transparent_60%)]" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-primary-600/10 rounded-full blur-[100px]" />
      </div>

      {/* Floating particles */}
      {PARTICLES.map(p => (
        <div
          key={p.id}
          className="particle bg-gradient-to-br from-primary-400 to-secondary-400 opacity-40"
          style={{
            width: p.size,
            height: p.size,
            left: `${p.left}%`,
            animationDelay: `${p.delay}s`,
            animationDuration: `${p.duration}s`,
          }}
        />
      ))}

      {/* Logo top left */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="absolute top-6 left-6 flex items-center gap-2"
      >
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary-500 to-secondary-500 flex items-center justify-center text-lg shadow-lg">
          🏠
        </div>
        <span className="text-white font-bold text-xl">Coloc<span className="gradient-text">'AI</span></span>
      </motion.div>

      {/* Card */}
      <motion.div
        initial={{ opacity: 0, y: 40, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 w-full max-w-md mx-4"
      >
        <div className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-3xl p-8 shadow-2xl">
          {/* Header */}
          <div className="text-center mb-8">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary-500/20 border border-primary-400/30 text-primary-300 text-sm font-semibold mb-4"
            >
              <Sparkles size={14} />
              Bienvenue sur Coloc'AI
            </motion.div>
            <h1 className="text-3xl font-bold text-white mb-2">
              Connexion
            </h1>
            <p className="text-white/60 text-sm">
              Ton colocataire parfait t&apos;attend 🏡
            </p>
          </div>

          <AnimatePresence>
            {submitError && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="mb-4 flex gap-3 rounded-2xl border border-red-400/40 bg-red-500/10 px-4 py-3 text-sm text-red-200"
                role="alert"
              >
                <XCircle className="shrink-0 mt-0.5" size={18} aria-hidden />
                <p className="leading-snug">{submitError}</p>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Email */}
            <div>
              <label className="block text-sm font-semibold text-white/80 mb-2">
                Email
              </label>
              <div className="relative">
                <Mail size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-white/40" />
                <input
                  type="email"
                  value={form.email}
                  onChange={e => {
                    setSubmitError('')
                    setForm(p => ({ ...p, email: e.target.value }))
                  }}
                  placeholder="toi@email.com"
                  className={`w-full pl-11 pr-4 py-3.5 rounded-2xl bg-white/10 border
                    text-white placeholder:text-white/30 font-medium
                    focus:outline-none focus:ring-2 focus:ring-primary-400/50 transition-all
                    ${errors.email ? 'border-red-400/60' : 'border-white/20 focus:border-primary-400/60'}`}
                />
              </div>
              <AnimatePresence>
                {errors.email && (
                  <motion.p
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="mt-1.5 text-xs text-red-400 font-medium"
                  >
                    {errors.email}
                  </motion.p>
                )}
              </AnimatePresence>
            </div>

            {/* Password */}
            <div>
              <label className="block text-sm font-semibold text-white/80 mb-2">
                Mot de passe
              </label>
              <div className="relative">
                <Lock size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-white/40" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={form.password}
                  onChange={e => {
                    setSubmitError('')
                    setForm(p => ({ ...p, password: e.target.value }))
                  }}
                  placeholder="••••••••"
                  className={`w-full pl-11 pr-12 py-3.5 rounded-2xl bg-white/10 border
                    text-white placeholder:text-white/30 font-medium
                    focus:outline-none focus:ring-2 focus:ring-primary-400/50 transition-all
                    ${errors.password ? 'border-red-400/60' : 'border-white/20 focus:border-primary-400/60'}`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(p => !p)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-white/40 hover:text-white/80 transition-colors"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              <AnimatePresence>
                {errors.password && (
                  <motion.p
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="mt-1.5 text-xs text-red-400 font-medium"
                  >
                    {errors.password}
                  </motion.p>
                )}
              </AnimatePresence>
            </div>

            {/* Forgot password */}
            <div className="text-right">
              <button type="button" className="text-sm text-primary-400 hover:text-primary-300 font-medium transition-colors">
                Mot de passe oublié ?
              </button>
            </div>

            {/* Submit */}
            <motion.button
              type="submit"
              disabled={loading}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="w-full py-4 rounded-2xl font-bold text-white text-base
                bg-gradient-to-r from-primary-500 to-secondary-500
                shadow-lg shadow-primary-500/30
                hover:shadow-xl hover:shadow-primary-500/40
                disabled:opacity-60 disabled:cursor-not-allowed
                transition-all duration-200 flex items-center justify-center gap-2"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  Se connecter
                  <ArrowRight size={18} />
                </>
              )}
            </motion.button>
          </form>

          {/* Divider */}
          <div className="flex items-center gap-3 my-5">
            <div className="flex-1 h-px bg-white/10" />
            <span className="text-white/40 text-xs font-medium">ou</span>
            <div className="flex-1 h-px bg-white/10" />
          </div>

          {/* Demo button */}
          <motion.button
            onClick={handleDemoLogin}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className="w-full py-3.5 rounded-2xl font-semibold text-white/80 text-sm
              border border-white/20 hover:bg-white/10
              transition-all duration-200 flex items-center justify-center gap-2"
          >
            🚀 Essayer en mode démo
          </motion.button>

          {/* Register link */}
          <p className="text-center mt-6 text-sm text-white/50">
            Pas encore de compte ?{' '}
            <Link to="/register" className="text-primary-400 hover:text-primary-300 font-semibold transition-colors">
              S&apos;inscrire gratuitement
            </Link>
          </p>
        </div>
      </motion.div>

      {/* Bottom tagline */}
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.8 }}
        className="absolute bottom-6 text-white/30 text-xs font-medium"
      >
        🔒 Tes données sont protégées et jamais partagées
      </motion.p>
    </div>
  )
}
