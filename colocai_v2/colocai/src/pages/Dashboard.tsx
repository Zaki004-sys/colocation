import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Flame, MessageCircle, Heart, Star, Search, MapPin, Briefcase } from 'lucide-react'
import toast from 'react-hot-toast'
import Navbar from '../components/Navbar'
import { MOCK_PROFILES } from '../services/mockData'
import { matchService, isDemoToken } from '../services/api'
import { useAuth } from '../contexts/AuthContext'
import type { Profile } from '../types'

const SCORE_COLOR = (score: number) => {
  if (score >= 90) return 'from-emerald-500 to-green-400'
  if (score >= 75) return 'from-primary-500 to-secondary-500'
  return 'from-orange-400 to-amber-400'
}

export default function Dashboard() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [profiles, setProfiles] = useState<Profile[]>([])
  const [search, setSearch] = useState('')
  const [liked, setLiked] = useState<Record<string, boolean>>({})
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')

  const safeProfiles = Array.isArray(profiles) ? profiles : []

  useEffect(() => {
    let cancelled = false
    async function load() {
      setLoading(true)
      try {
        if (isDemoToken()) {
          if (!cancelled) setProfiles(MOCK_PROFILES)
        } else {
          const browse = await matchService.getMatches('browse')
          let mutualList: Profile[] = []
          try {
            const mutual = await matchService.getMutualMatches()
            mutualList = Array.isArray(mutual?.matches) ? mutual.matches : []
          } catch (e) {
            console.warn('Matches mutuels indisponibles:', (e as Error).message)
          }
          const ids = new Set(mutualList.map((x) => x.id))
          const rawList = Array.isArray(browse?.matches) ? browse.matches : []
          const list = rawList.map((p) => ({
            ...p,
            hasMatch: ids.has(p.id),
          }))
          if (!cancelled) setProfiles(list)
        }
      } catch (e) {
        if (!cancelled) {
          toast.error((e as Error).message || 'Erreur de chargement')
          setProfiles([])
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    void load()
    return () => { cancelled = true }
  }, [])

  const handleLike = (id: string, e: React.MouseEvent) => {
    e.stopPropagation()
    setLiked(prev => {
      const newVal = !prev[id]
      if (newVal) toast.success('Profil aimé ! 💜')
      else toast('Like retiré', { icon: '💔' })
      return { ...prev, [id]: newVal }
    })
  }

  const filtered = safeProfiles.filter(p => {
    const matchSearch = (p.name || '').toLowerCase().includes(search.toLowerCase()) ||
      (p.city || '').toLowerCase().includes(search.toLowerCase()) ||
      (p.job || '').toLowerCase().includes(search.toLowerCase())
    if (filter === 'top') return matchSearch && p.score >= 85
    if (filter === 'verified') return matchSearch && p.verified
    if (filter === 'matches') return matchSearch && p.hasMatch
    return matchSearch
  })

  return (
    <div className="page-bg min-h-screen pb-24 md:pb-8">
      <Navbar />

      <div className="max-w-5xl mx-auto px-4 py-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8"
        >
          <div>
            <h1 className="text-3xl font-bold text-slate-800">
              Bonjour {user?.name?.split(' ')[0] ?? 'toi'} ✨
            </h1>
            <p className="text-slate-500 mt-1 font-medium">
              <span className="text-primary-600 font-bold">{safeProfiles.length} colocataire{safeProfiles.length !== 1 ? 's' : ''}</span>
              {' '}compatible{safeProfiles.length !== 1 ? 's' : ''} (onboarding terminé)
            </p>
          </div>
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => navigate('/swipe')}
            className="btn-premium flex items-center gap-2 self-start md:self-auto"
          >
            <Flame size={18} />
            Mode Swipe 🔥
          </motion.button>
        </motion.div>

        {/* Search & Filters */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="flex flex-col sm:flex-row gap-3 mb-6"
        >
          <div className="relative flex-1">
            <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Rechercher par nom, ville, métier..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="input-field pl-11 py-3"
            />
          </div>
          <div className="flex gap-2 flex-wrap">
            {[
              { key: 'all', label: 'Tous' },
              { key: 'top', label: '⭐ Top' },
              { key: 'verified', label: '✅ Vérifiés' },
              { key: 'matches', label: '💜 Matches' },
            ].map(f => (
              <button
                key={f.key}
                onClick={() => setFilter(f.key)}
                className={`px-4 py-2.5 rounded-2xl font-semibold text-sm transition-all duration-200 whitespace-nowrap
                  ${filter === f.key
                    ? 'bg-primary-500 text-white shadow-md shadow-primary-200'
                    : 'bg-white border border-slate-200 text-slate-600 hover:border-primary-300 hover:text-primary-600'}`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </motion.div>

        {/* Stats bar */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.15 }}
          className="flex gap-3 mb-6 overflow-x-auto pb-1"
        >
          {[
            { label: 'Compatibles', value: safeProfiles.length, icon: '✨', color: 'text-primary-600' },
            { label: 'Vérifiés', value: safeProfiles.filter(p => p.verified).length, icon: '✅', color: 'text-emerald-600' },
            { label: 'Matches', value: safeProfiles.filter(p => p.hasMatch).length, icon: '💜', color: 'text-secondary-500' },
            { label: 'Top 85%+', value: safeProfiles.filter(p => p.score >= 85).length, icon: '⭐', color: 'text-amber-500' },
          ].map(stat => (
            <div key={stat.label} className="glass-card rounded-2xl px-4 py-3 flex items-center gap-3 flex-shrink-0">
              <span className="text-xl">{stat.icon}</span>
              <div>
                <div className={`text-lg font-black ${stat.color}`}>{stat.value}</div>
                <div className="text-xs text-slate-500 font-medium">{stat.label}</div>
              </div>
            </div>
          ))}
        </motion.div>

        {/* Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="glass-card rounded-3xl h-64 animate-pulse" />
            ))}
          </div>
        ) : (
          <AnimatePresence mode="popLayout">
            {filtered.length === 0 ? (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-center py-16"
              >
                <div className="text-5xl mb-4">🔍</div>
                <h3 className="text-xl font-bold text-slate-700 mb-2">Aucun résultat</h3>
                <p className="text-slate-500">Essaie une autre recherche ou un autre filtre</p>
                <button onClick={() => { setSearch(''); setFilter('all') }} className="btn-outline mt-4">
                  Réinitialiser
                </button>
              </motion.div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {filtered.map((profile, i) => (
                  <motion.div
                    key={profile.id}
                    layout
                    initial={{ opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    transition={{ delay: i * 0.07 }}
                    onClick={() => navigate(`/profile/${profile.id}`)}
                    className="glass-card rounded-3xl overflow-hidden cursor-pointer card-lift group"
                  >
                    {/* Card top */}
                    <div className="relative h-44 overflow-hidden bg-slate-200">
                      <img
                        src={(profile.photos && profile.photos[0]) || profile.avatar}
                        alt={profile.hasMatch ? profile.name : 'Profil flouté'}
                        className={`w-full h-full object-cover object-top transition-all duration-300 ${!profile.hasMatch ? 'blur-lg scale-110' : 'group-hover:scale-105'}`}
                        style={{ transition: 'transform 0.4s ease, filter 0.3s ease' }}
                        onError={e => {
                          (e.target as HTMLImageElement).src = profile.avatar || `https://api.dicebear.com/7.x/initials/svg?seed=${profile.name}`
                        }}
                      />

                      {!profile.hasMatch && (
                        <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
                          <div className="bg-white/20 backdrop-blur-sm rounded-2xl px-4 py-2 border border-white/30">
                            <span className="text-2xl">🔒</span>
                          </div>
                        </div>
                      )}

                      <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/50 to-transparent" />

                      <div className={`absolute top-4 right-4 match-badge bg-gradient-to-r ${SCORE_COLOR(profile.score)}`}>
                        <Star size={12} fill="white" />
                        {profile.score}% compatible
                      </div>

                      {profile.verified && (
                        <div className="absolute top-4 left-4 px-2 py-1 rounded-full bg-white/90 text-xs font-bold text-emerald-600 border border-emerald-200 flex items-center gap-1">
                          ✅ Vérifié
                        </div>
                      )}

                      {profile.hasMatch && (
                        <div className="absolute bottom-3 left-4 px-2 py-1 rounded-full bg-secondary-500/90 text-xs font-bold text-white flex items-center gap-1">
                          💜 Match !
                        </div>
                      )}

                      <button
                        onClick={(e) => handleLike(profile.id, e)}
                        className={`absolute bottom-3 right-4 p-2.5 rounded-2xl shadow-lg transition-all duration-200
                          ${liked[profile.id]
                            ? 'bg-primary-500 text-white shadow-primary-200'
                            : 'bg-white/90 text-slate-400 hover:text-secondary-500 hover:bg-white'}`}
                      >
                        <Heart size={16} fill={liked[profile.id] ? 'white' : 'none'} />
                      </button>
                    </div>

                    {/* Card body */}
                    <div className="p-5 pt-4">
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <h3 className={`text-lg font-bold text-slate-800 transition-all duration-300 ${!profile.hasMatch ? 'blur-sm select-none' : ''}`}>
                            {profile.hasMatch ? `${profile.name}, ${profile.age} ans` : '██████, ** ans'}
                          </h3>
                          <div className={`flex items-center gap-1 text-slate-500 text-sm font-medium mt-0.5 transition-all duration-300 ${!profile.hasMatch ? 'blur-sm select-none' : ''}`}>
                            <MapPin size={13} />
                            {profile.hasMatch ? profile.city : '████████'}
                          </div>
                        </div>
                        <div className="text-right">
                          <span className="text-lg font-black text-primary-600">{profile.budget}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 text-slate-500 text-sm mb-3">
                        <Briefcase size={13} />
                        <span className="font-medium">{profile.job}</span>
                        <span className="text-slate-300">·</span>
                        <span className="text-slate-400 text-xs">{profile.lastActive}</span>
                      </div>

                      <p className="text-slate-600 text-sm font-medium line-clamp-2 mb-3">{profile.bio}</p>

                      <div className="flex flex-wrap gap-1.5 mb-4">
                        {(profile.tags || []).map(tag => (
                          <span key={tag} className="tag-pill">{tag}</span>
                        ))}
                      </div>

                      {profile.hasMatch ? (
                        <div className="flex gap-2 pt-3 border-t border-slate-100">
                          <button
                            onClick={e => { e.stopPropagation(); navigate(`/chat/${profile.id}`) }}
                            className="btn-ghost flex items-center gap-1.5 text-sm flex-1 justify-center"
                          >
                            <MessageCircle size={15} />
                            Discuter
                          </button>
                          <button
                            onClick={e => { e.stopPropagation(); navigate(`/profile/${profile.id}`) }}
                            className="text-primary-600 font-bold text-sm hover:underline underline-offset-4 flex-1 text-center"
                          >
                            Voir le profil →
                          </button>
                        </div>
                      ) : (
                        <div className="pt-3 border-t border-slate-100">
                          <button
                            onClick={e => { e.stopPropagation(); navigate('/swipe') }}
                            className="w-full py-2.5 rounded-xl bg-primary-50 text-primary-600 font-bold text-sm hover:bg-primary-100 transition-all flex items-center justify-center gap-2"
                          >
                            🔓 Swiper pour débloquer
                          </button>
                        </div>
                      )}
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </AnimatePresence>
        )}
      </div>
    </div>
  )
}
