import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Eye, EyeOff, Mail, Lock, User, Sparkles, ArrowRight, Check, XCircle, MapPin } from 'lucide-react'
import toast from 'react-hot-toast'
import { authService } from '../services/api'
import { useAuth } from '../contexts/AuthContext'
import { MOROCCAN_CITIES } from '../constants/cities'
import type { User as UserType } from '../types'

const PASSWORD_RULES = [
  { label: '6 caractères minimum', test: (p: string) => p.length >= 6 },
  { label: 'Une majuscule', test: (p: string) => /[A-Z]/.test(p) },
  { label: 'Un chiffre', test: (p: string) => /\d/.test(p) },
]

interface FormErrors {
  name?: string
  email?: string
  city?: string
  password?: string
  confirm?: string
}

export default function Register() {
  const navigate = useNavigate()
  const { login: ctxLogin } = useAuth()
  const [form, setForm] = useState({ name: '', email: '', city: '', password: '', confirm: '' })
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState<FormErrors>({})
  const [step, setStep] = useState(1)
  const [submitError, setSubmitError] = useState('')

  const validate = () => {
    const e: FormErrors = {}
    if (!form.name.trim()) e.name = 'Prénom requis'
    if (!form.email) e.email = 'Email requis'
    else if (!/\S+@\S+\.\S+/.test(form.email)) e.email = 'Email invalide'
    if (!form.city) e.city = 'Choisis ta ville'
    if (!form.password) e.password = 'Mot de passe requis'
    else if (form.password.length < 6) e.password = '6 caractères minimum'
    if (form.password !== form.confirm) e.confirm = 'Les mots de passe ne correspondent pas'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!validate()) return
    setSubmitError('')
    setLoading(true)
    try {
      const res = await authService.register(form.name, form.email, form.password)
      // Sauvegarder la ville choisie dès l'inscription
      if (form.city) {
        try {
          await authService.updateProfile({ targetCities: [form.city], city: form.city })
        } catch { /* non bloquant */ }
      }
      ctxLogin(res.user, res.token)
      setStep(2)
      setTimeout(() => {
        navigate('/onboarding')
      }, 2000)
    } catch (err) {
      const msg = (err as Error).message || "Erreur lors de l'inscription"
      setSubmitError(msg)
    } finally {
      setLoading(false)
    }
  }

  const handleDemoRegister = () => {
    const demoUser: UserType = {
      id: 'demo',
      name: form.name.trim() || 'Demo User',
      email: form.email || 'demo@colocai.fr',
      onboardingDone: false,
    }
    ctxLogin(demoUser, 'demo_token')
    toast.success('Mode démo — exploration sans base de données 🚀')
    navigate('/onboarding')
  }

  if (step === 2) {
    return (
      <div className="min-h-screen relative overflow-hidden flex items-center justify-center bg-[#0D0B1E]">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_rgba(139,92,246,0.3)_0%,_transparent_70%)]" />
        <motion.div
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 200, damping: 15 }}
          className="relative z-10 text-center"
        >
          <div className="w-24 h-24 rounded-full bg-gradient-to-br from-primary-500 to-secondary-500 flex items-center justify-center text-4xl mx-auto mb-6 shadow-2xl shadow-primary-500/40">
            🎉
          </div>
          <h2 className="text-3xl font-bold text-white mb-2">Bienvenue !</h2>
          <p className="text-white/60">Préparation de ton profil...</p>
          <div className="mt-6 flex justify-center">
            <div className="w-8 h-8 border-2 border-primary-400/40 border-t-primary-400 rounded-full animate-spin" />
          </div>
        </motion.div>
      </div>
    )
  }

  return (
    <div className="min-h-screen relative overflow-hidden flex items-center justify-center bg-[#0D0B1E] py-8">
      {/* Background */}
      <div className="absolute inset-0">
        <div className="absolute top-0 right-0 w-full h-full bg-[radial-gradient(ellipse_at_top_right,_rgba(236,72,153,0.2)_0%,_transparent_60%)]" />
        <div className="absolute bottom-0 left-0 w-full h-full bg-[radial-gradient(ellipse_at_bottom_left,_rgba(139,92,246,0.2)_0%,_transparent_60%)]" />
      </div>

      {/* Logo */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="absolute top-6 left-6 flex items-center gap-2"
      >
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary-500 to-secondary-500 flex items-center justify-center text-lg">🏠</div>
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
          <div className="text-center mb-7">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.2, type: 'spring' }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-secondary-500/20 border border-secondary-400/30 text-secondary-300 text-sm font-semibold mb-4"
            >
              <Sparkles size={14} />
              Rejoins 12 000+ colocataires
            </motion.div>
            <h1 className="text-3xl font-bold text-white mb-2">Créer un compte</h1>
            <p className="text-white/60 text-sm">Gratuit, rapide, sans engagement 🚀</p>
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

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Name */}
            <div>
              <label className="block text-sm font-semibold text-white/80 mb-2">Prénom</label>
              <div className="relative">
                <User size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-white/40" />
                <input
                  type="text"
                  value={form.name}
                  onChange={e => {
                    setSubmitError('')
                    setForm(p => ({ ...p, name: e.target.value }))
                  }}
                  placeholder="Ton prénom"
                  className={`w-full pl-11 pr-4 py-3.5 rounded-2xl bg-white/10 border text-white placeholder:text-white/30 font-medium focus:outline-none focus:ring-2 focus:ring-primary-400/50 transition-all ${errors.name ? 'border-red-400/60' : 'border-white/20 focus:border-primary-400/60'}`}
                />
              </div>
              <AnimatePresence>
                {errors.name && (
                  <motion.p initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-1.5 text-xs text-red-400 font-medium">
                    {errors.name}
                  </motion.p>
                )}
              </AnimatePresence>
            </div>

            {/* Email */}
            <div>
              <label className="block text-sm font-semibold text-white/80 mb-2">Email</label>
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
                  className={`w-full pl-11 pr-4 py-3.5 rounded-2xl bg-white/10 border text-white placeholder:text-white/30 font-medium focus:outline-none focus:ring-2 focus:ring-primary-400/50 transition-all ${errors.email ? 'border-red-400/60' : 'border-white/20 focus:border-primary-400/60'}`}
                />
              </div>
              <AnimatePresence>
                {errors.email && (
                  <motion.p initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-1.5 text-xs text-red-400 font-medium">
                    {errors.email}
                  </motion.p>
                )}
              </AnimatePresence>
            </div>

            {/* Ville */}
            <div>
              <label className="block text-sm font-semibold text-white/80 mb-2">Ta ville au Maroc</label>
              <div className="relative">
                <MapPin size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-white/40 pointer-events-none" />
                <select
                  value={form.city}
                  onChange={e => {
                    setSubmitError('')
                    setForm(p => ({ ...p, city: e.target.value }))
                  }}
                  className={`w-full pl-11 pr-4 py-3.5 rounded-2xl bg-white/10 border text-white font-medium focus:outline-none focus:ring-2 focus:ring-primary-400/50 transition-all appearance-none cursor-pointer ${errors.city ? 'border-red-400/60' : 'border-white/20 focus:border-primary-400/60'}`}
                >
                  <option value="" className="text-slate-800 bg-white">Sélectionne ta ville...</option>
                  {MOROCCAN_CITIES.map(city => (
                    <option key={city} value={city} className="text-slate-800 bg-white">{city}</option>
                  ))}
                </select>
              </div>
              <AnimatePresence>
                {errors.city && (
                  <motion.p initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-1.5 text-xs text-red-400 font-medium">
                    {errors.city}
                  </motion.p>
                )}
              </AnimatePresence>
            </div>

            {/* Password */}
            <div>
              <label className="block text-sm font-semibold text-white/80 mb-2">Mot de passe</label>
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
                  className={`w-full pl-11 pr-12 py-3.5 rounded-2xl bg-white/10 border text-white placeholder:text-white/30 font-medium focus:outline-none focus:ring-2 focus:ring-primary-400/50 transition-all ${errors.password ? 'border-red-400/60' : 'border-white/20 focus:border-primary-400/60'}`}
                />
                <button type="button" onClick={() => setShowPassword(p => !p)} className="absolute right-4 top-1/2 -translate-y-1/2 text-white/40 hover:text-white/80 transition-colors">
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {/* Password strength */}
              {form.password && (
                <div className="mt-2 flex gap-2 flex-wrap">
                  {PASSWORD_RULES.map(rule => {
                    const ok = rule.test(form.password)
                    return (
                      <span key={rule.label} className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full transition-colors ${ok ? 'bg-green-500/20 text-green-400' : 'bg-white/10 text-white/40'}`}>
                        {ok && <Check size={10} />}
                        {rule.label}
                      </span>
                    )
                  })}
                </div>
              )}
              <AnimatePresence>
                {errors.password && (
                  <motion.p initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-1.5 text-xs text-red-400 font-medium">
                    {errors.password}
                  </motion.p>
                )}
              </AnimatePresence>
            </div>

            {/* Confirm */}
            <div>
              <label className="block text-sm font-semibold text-white/80 mb-2">Confirmer le mot de passe</label>
              <div className="relative">
                <Lock size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-white/40" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={form.confirm}
                  onChange={e => {
                    setSubmitError('')
                    setForm(p => ({ ...p, confirm: e.target.value }))
                  }}
                  placeholder="••••••••"
                  className={`w-full pl-11 pr-4 py-3.5 rounded-2xl bg-white/10 border text-white placeholder:text-white/30 font-medium focus:outline-none focus:ring-2 focus:ring-primary-400/50 transition-all ${errors.confirm ? 'border-red-400/60' : 'border-white/20 focus:border-primary-400/60'}`}
                />
              </div>
              <AnimatePresence>
                {errors.confirm && (
                  <motion.p initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-1.5 text-xs text-red-400 font-medium">
                    {errors.confirm}
                  </motion.p>
                )}
              </AnimatePresence>
            </div>

            {/* Submit */}
            <motion.button
              type="submit"
              disabled={loading}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="w-full py-4 rounded-2xl font-bold text-white text-base bg-gradient-to-r from-primary-500 to-secondary-500 shadow-lg shadow-primary-500/30 hover:shadow-xl disabled:opacity-60 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2 mt-2"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  Créer mon compte <ArrowRight size={18} />
                </>
              )}
            </motion.button>
          </form>

          <div className="flex items-center gap-3 my-5">
            <div className="flex-1 h-px bg-white/10" />
            <span className="text-white/40 text-xs font-medium">ou</span>
            <div className="flex-1 h-px bg-white/10" />
          </div>

          <motion.button
            type="button"
            onClick={handleDemoRegister}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className="w-full py-3.5 rounded-2xl font-semibold text-white/80 text-sm border border-white/20 hover:bg-white/10 transition-all duration-200 flex items-center justify-center gap-2"
          >
            Essayer sans compte (mode démo)
          </motion.button>

          <p className="text-center mt-5 text-xs text-white/30">
            En t&apos;inscrivant, tu acceptes nos{' '}
            <button className="text-primary-400 hover:underline">CGU</button> et{' '}
            <button className="text-primary-400 hover:underline">Politique de confidentialité</button>
          </p>

          <p className="text-center mt-4 text-sm text-white/50">
            Déjà un compte ?{' '}
            <Link to="/login" className="text-primary-400 hover:text-primary-300 font-semibold transition-colors">
              Se connecter
            </Link>
          </p>
        </div>
      </motion.div>
    </div>
  )
}
