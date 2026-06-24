import { useState, useEffect, useCallback, useRef } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { motion, useMotionValue, useTransform, animate } from 'framer-motion'
import { X, Heart, Star, RotateCcw, Zap, Clock } from 'lucide-react'
import toast from 'react-hot-toast'
import Navbar from '../components/Navbar'
import { MOCK_PROFILES } from '../services/mockData'
import { matchService, isDemoToken } from '../services/api'
import { useAuth } from '../contexts/AuthContext'
import type { Profile } from '../types'

const COOLDOWN_KEY = 'colocai_swipe_cooldown'
const SWIPE_COUNT_KEY = 'colocai_swipe_count'   // nombre total de swipes effectués
const COOLDOWN_HOURS = 8
const SWIPES_BEFORE_COOLDOWN = 10               // nombre de swipes avant d'activer le timer

function getCooldownEnd(): number | null {
  const raw = localStorage.getItem(COOLDOWN_KEY)
  if (!raw) return null
  const ts = parseInt(raw)
  if (isNaN(ts)) return null

  // ── Sécurité : si le timer existe mais que l'utilisateur a fait moins de
  //    SWIPES_BEFORE_COOLDOWN swipes, c'est un timer hérité de l'ancien code.
  //    On l'efface automatiquement → les nouveaux comptes ne voient jamais le timer.
  const swipeCount = getTotalSwipes()
  if (swipeCount < SWIPES_BEFORE_COOLDOWN) {
    localStorage.removeItem(COOLDOWN_KEY)
    return null
  }

  return ts
}

function setStoredCooldownEnd(): number {
  const end = Date.now() + COOLDOWN_HOURS * 60 * 60 * 1000
  localStorage.setItem(COOLDOWN_KEY, String(end))
  return end
}

function clearCooldown(): void {
  localStorage.removeItem(COOLDOWN_KEY)
}

// Récupère le nombre total de swipes effectués (persiste entre sessions)
function getTotalSwipes(): number {
  const raw = localStorage.getItem(SWIPE_COUNT_KEY)
  if (!raw) return 0
  const n = parseInt(raw)
  return isNaN(n) ? 0 : n
}

// Incrémente et sauvegarde le compteur de swipes
function incrementSwipeCount(): number {
  const next = getTotalSwipes() + 1
  localStorage.setItem(SWIPE_COUNT_KEY, String(next))
  return next
}

// Remet le compteur à zéro (quand le cooldown expire)
function resetSwipeCount(): void {
  localStorage.removeItem(SWIPE_COUNT_KEY)
}

function formatCountdown(ms: number): string {
  if (ms <= 0) return '00:00:00'
  const totalSec = Math.floor(ms / 1000)
  const h = Math.floor(totalSec / 3600)
  const m = Math.floor((totalSec % 3600) / 60)
  const s = totalSec % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

interface CooldownScreenProps {
  endsAt: number
  onReady: () => void
}

function CooldownScreen({ endsAt, onReady }: CooldownScreenProps) {
  const navigate = useNavigate()
  const [remaining, setRemaining] = useState(() => Math.max(0, endsAt - Date.now()))

  useEffect(() => {
    const interval = setInterval(() => {
      const left = Math.max(0, endsAt - Date.now())
      setRemaining(left)
      if (left === 0) {
        clearInterval(interval)
        clearCooldown()
        onReady()
      }
    }, 1000)
    return () => clearInterval(interval)
  }, [endsAt, onReady])

  const pct = Math.max(0, (remaining / (COOLDOWN_HOURS * 3600 * 1000)) * 100)

  return (
    <div className="page-bg min-h-screen pb-24 md:pb-8">
      <Navbar />
      <div className="flex flex-col items-center justify-center min-h-[80vh] px-4">
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="text-center max-w-sm mx-auto"
        >
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
            className="text-6xl mb-4 inline-block"
          >
            ⏳
          </motion.div>

          <h2 className="text-2xl font-black text-slate-800 mb-2">Reviens dans...</h2>
          <p className="text-slate-500 text-sm mb-6">
            Tu as exploré tous les profils disponibles.<br />
            De nouveaux colocataires t&apos;attendent dans {COOLDOWN_HOURS}h !
          </p>

          <div className="glass-card rounded-3xl p-8 mb-6">
            <div className="flex items-center justify-center gap-2 mb-4">
              <Clock size={20} className="text-primary-500" />
              <span className="text-sm font-bold text-slate-500 uppercase tracking-wider">Prochain swipe</span>
            </div>
            <div className="text-5xl font-black text-primary-600 tracking-tight tabular-nums mb-4">
              {formatCountdown(remaining)}
            </div>
            <div className="relative w-24 h-24 mx-auto">
              <svg className="w-24 h-24 -rotate-90" viewBox="0 0 96 96">
                <circle cx="48" cy="48" r="40" fill="none" stroke="#e2e8f0" strokeWidth="8" />
                <circle
                  cx="48" cy="48" r="40" fill="none"
                  stroke="#8B5CF6" strokeWidth="8"
                  strokeDasharray={`${2 * Math.PI * 40}`}
                  strokeDashoffset={`${2 * Math.PI * 40 * (pct / 100)}`}
                  strokeLinecap="round"
                />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-sm font-black text-slate-600">{Math.round(pct)}%</span>
              </div>
            </div>
          </div>

          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => navigate('/dashboard')}
            className="btn-outline w-full py-3.5"
          >
            Voir mes matches 💜
          </motion.button>
        </motion.div>
      </div>
    </div>
  )
}

interface ScoreRingProps {
  score: number
}

function ScoreRing({ score }: ScoreRingProps) {
  const color = score >= 90 ? '#10b981' : score >= 75 ? '#8B5CF6' : '#f59e0b'
  return (
    <div className="relative w-16 h-16">
      <svg className="w-16 h-16 -rotate-90" viewBox="0 0 64 64">
        <circle cx="32" cy="32" r="26" fill="none" stroke="#e2e8f0" strokeWidth="6" />
        <circle
          cx="32" cy="32" r="26" fill="none"
          stroke={color} strokeWidth="6"
          strokeDasharray={`${2 * Math.PI * 26}`}
          strokeDashoffset={`${2 * Math.PI * 26 * (1 - score / 100)}`}
          strokeLinecap="round"
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <span className="text-sm font-black text-slate-800">{score}%</span>
      </div>
    </div>
  )
}

interface MatchCelebrationProps {
  profile: Profile
  onContinue: () => void
  onChat: () => void
}

function MatchCelebration({ profile, onContinue, onChat }: MatchCelebrationProps) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 match-overlay flex flex-col items-center justify-center px-6"
    >
      {[...Array(20)].map((_, i) => (
        <motion.div
          key={i}
          className="absolute w-3 h-3 rounded-full"
          style={{ background: i % 2 === 0 ? '#fff' : '#fbbf24', left: `${Math.random() * 100}%` }}
          initial={{ y: '100vh', opacity: 0, scale: 0 }}
          animate={{ y: '-20vh', opacity: [0, 1, 1, 0], scale: [0, 1, 1, 0] }}
          transition={{ duration: 2 + Math.random() * 2, delay: Math.random() * 0.5, ease: 'easeOut' }}
        />
      ))}

      <motion.div
        initial={{ scale: 0, rotate: -10 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ type: 'spring', stiffness: 200, damping: 15 }}
        className="text-center"
      >
        <motion.div
          animate={{ y: [0, -10, 0] }}
          transition={{ repeat: Infinity, duration: 2, ease: 'easeInOut' }}
          className="text-7xl mb-4"
        >
          🎉
        </motion.div>

        <h1 className="text-5xl font-black text-white mb-2 tracking-tight">C&apos;EST UN MATCH !</h1>
        <p className="text-white/80 text-lg font-medium mb-8">
          Toi et <span className="font-black text-white">{profile.name}</span> êtes compatibles à{' '}
          <span className="font-black text-yellow-300">{profile.score}%</span>
        </p>

        <div className="flex items-center justify-center gap-4 mb-10">
          <motion.div
            initial={{ x: -50, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="w-20 h-20 rounded-2xl border-4 border-white shadow-2xl overflow-hidden bg-gradient-to-br from-primary-400 to-secondary-400 flex items-center justify-center text-3xl"
          >
            😊
          </motion.div>
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.5, type: 'spring' }}
            className="w-10 h-10 rounded-full bg-yellow-400 flex items-center justify-center shadow-lg"
          >
            <Heart size={20} fill="white" className="text-white" />
          </motion.div>
          <motion.div
            initial={{ x: 50, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="w-20 h-20 rounded-2xl border-4 border-white shadow-2xl overflow-hidden bg-white"
          >
            <img src={profile.avatar} alt={profile.name} className="w-full h-full object-cover" />
          </motion.div>
        </div>

        <div className="flex flex-col gap-3 w-full max-w-xs mx-auto">
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={onChat}
            className="w-full py-4 rounded-2xl bg-white text-primary-600 font-bold text-lg shadow-xl hover:shadow-2xl transition-all"
          >
            💬 Envoyer un message
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={onContinue}
            className="w-full py-4 rounded-2xl bg-white/20 text-white font-semibold border border-white/30 hover:bg-white/30 transition-all"
          >
            Continuer à swiper →
          </motion.button>
        </div>
      </motion.div>
    </motion.div>
  )
}

interface SwipeCardProps {
  profile: Profile
  onSwipe: (action: 'like' | 'pass') => void
  isTop: boolean
}

function SwipeCard({ profile, onSwipe, isTop }: SwipeCardProps) {
  const x = useMotionValue(0)
  const rotate = useTransform(x, [-200, 200], [-25, 25])
  const likeOpacity = useTransform(x, [20, 100], [0, 1])
  const passOpacity = useTransform(x, [-100, -20], [1, 0])
  const scale = useTransform(x, [-200, 0, 200], [0.9, 1, 0.9])

  // Photo carousel state
  const allPhotos = [
    ...(profile.photos && profile.photos.length > 0 ? profile.photos : []),
    ...(profile.avatar && !(profile.photos || []).includes(profile.avatar) ? [profile.avatar] : []),
  ].filter(Boolean)
  const photos = allPhotos.length > 0 ? allPhotos : [`https://api.dicebear.com/7.x/initials/svg?seed=${profile.name}`]
  const [photoIdx, setPhotoIdx] = useState(0)

  const handleDragEnd = (_: unknown, info: { offset: { x: number } }) => {
    const threshold = 100
    if (info.offset.x > threshold) {
      void animate(x, 600, { duration: 0.3 })
      setTimeout(() => onSwipe('like'), 300)
    } else if (info.offset.x < -threshold) {
      void animate(x, -600, { duration: 0.3 })
      setTimeout(() => onSwipe('pass'), 300)
    } else {
      void animate(x, 0, { type: 'spring', stiffness: 400, damping: 30 })
    }
  }

  if (!isTop) {
    const bgImg = photos[0]
    return (
      <div className="absolute inset-0 rounded-3xl overflow-hidden" style={{ transform: 'scale(0.95)', zIndex: 0 }}>
        <img src={bgImg} alt="" className="w-full h-full object-cover opacity-60" />
      </div>
    )
  }

  const ageLabel = profile.age != null ? `, ${profile.age} ans` : ''

  const handlePhotoTap = (e: React.MouseEvent<HTMLDivElement>) => {
    // Only navigate photos on small horizontal taps, not swipes
    const rect = e.currentTarget.getBoundingClientRect()
    const tapX = e.clientX - rect.left
    const midX = rect.width / 2
    if (tapX < midX) {
      setPhotoIdx(i => Math.max(0, i - 1))
    } else {
      setPhotoIdx(i => Math.min(photos.length - 1, i + 1))
    }
  }

  return (
    <motion.div
      style={{ x, rotate, scale, zIndex: 10 }}
      drag="x"
      dragConstraints={{ left: 0, right: 0, top: 0, bottom: 0 }}
      onDragEnd={handleDragEnd}
      className="absolute inset-0 cursor-grab active:cursor-grabbing select-none"
      whileDrag={{ scale: 1.02 }}
    >
      <div className="w-full h-full rounded-3xl overflow-hidden shadow-2xl">
        <div className="relative w-full h-full bg-gradient-to-br from-primary-100 to-secondary-100">

          {/* Photo carousel */}
          <motion.img
            key={photoIdx}
            src={photos[photoIdx]}
            alt={profile.name}
            initial={{ opacity: 0.6 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.2 }}
            className="w-full h-full object-cover"
            onError={(e) => {
              (e.target as HTMLImageElement).src = `https://api.dicebear.com/7.x/initials/svg?seed=${profile.name}`
            }}
          />

          {/* Tap zones for photo navigation — catch click before drag */}
          {photos.length > 1 && (
            <div
              className="absolute inset-0 z-10"
              style={{ background: 'transparent' }}
              onClick={handlePhotoTap}
            >
              {/* Left arrow hint */}
              {photoIdx > 0 && (
                <div className="absolute left-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/30 backdrop-blur-sm flex items-center justify-center pointer-events-none">
                  <span className="text-white text-sm font-bold">‹</span>
                </div>
              )}
              {/* Right arrow hint */}
              {photoIdx < photos.length - 1 && (
                <div className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/30 backdrop-blur-sm flex items-center justify-center pointer-events-none">
                  <span className="text-white text-sm font-bold">›</span>
                </div>
              )}
            </div>
          )}

          {/* Photo dot indicators */}
          {photos.length > 1 && (
            <div className="absolute top-3 left-0 right-0 z-20 flex justify-center gap-1.5 pointer-events-none">
              {photos.map((_, i) => (
                <div
                  key={i}
                  className={`h-1 rounded-full transition-all duration-300 ${
                    i === photoIdx
                      ? 'w-6 bg-white'
                      : 'w-3 bg-white/50'
                  }`}
                />
              ))}
            </div>
          )}

          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent z-10 pointer-events-none" />

          <motion.div style={{ opacity: likeOpacity }} className="swipe-hint-right z-30">
            LIKE 💚
          </motion.div>
          <motion.div style={{ opacity: passOpacity }} className="swipe-hint-left z-30">
            PASS ❌
          </motion.div>

          <div className="absolute top-4 right-4 z-20">
            <div className="bg-black/40 backdrop-blur-md rounded-2xl px-3 py-2 flex items-center gap-2">
              <Star size={14} fill="#fbbf24" className="text-yellow-400" />
              <span className="text-white font-black text-sm">{profile.score}%</span>
            </div>
          </div>

          {/* Photo counter badge */}
          {photos.length > 1 && (
            <div className="absolute top-4 left-4 z-20 bg-black/40 backdrop-blur-md rounded-full px-2.5 py-1 text-xs font-bold text-white">
              📷 {photoIdx + 1}/{photos.length}
            </div>
          )}

          {profile.verified && (
            <div className="absolute top-4 left-4 z-20 bg-white/20 backdrop-blur-md rounded-full px-3 py-1 text-xs font-bold text-white border border-white/30"
              style={{ top: photos.length > 1 ? '2.5rem' : '1rem' }}
            >
              ✅ Vérifié
            </div>
          )}

          <div className="absolute bottom-0 left-0 right-0 p-6 z-20 pointer-events-none">
            <h2 className="text-3xl font-black text-white mb-0.5">
              {profile.name}{ageLabel}
            </h2>
            <p className="text-white/80 font-semibold mb-1">🏠 {profile.city} · {profile.budget}</p>
            {profile.targetCities && profile.targetCities.length > 0 && (
              <p className="text-white/70 text-sm mb-1 flex items-center gap-1 flex-wrap">
                🔍 Cherche à&nbsp;
                {profile.targetCities.map((c, i) => (
                  <span key={c} className="bg-white/20 backdrop-blur-sm px-2 py-0.5 rounded-full text-white text-xs font-semibold border border-white/20">
                    {c}{i < profile.targetCities.length - 1 ? '' : ''}
                  </span>
                ))}
              </p>
            )}
            <p className="text-white/70 text-sm mb-3 line-clamp-2">{profile.bio}</p>
            <div className="flex flex-wrap gap-1.5">
              {(profile.tags || []).slice(0, 4).map((tag) => (
                <span
                  key={tag}
                  className="px-2.5 py-1 rounded-full bg-white/20 backdrop-blur-sm text-white text-xs font-semibold border border-white/20"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  )
}


export default function Swipe() {
  const navigate = useNavigate()
  const location = useLocation()
  const { user } = useAuth()
  
  // Utiliser la ville passée par le router (si clic depuis le Dashboard)
  // SINON utiliser automatiquement la première ville recherchée par l'utilisateur
  const cityFilter = (location.state?.city as string | undefined) || 
    (user?.targetCities && user.targetCities.length > 0 ? user.targetCities[0] : undefined)

  const [profiles, setProfiles] = useState<Profile[]>([])
  const [current, setCurrent] = useState(0)
  const [match, setMatch] = useState<Profile | null>(null)
  const [history, setHistory] = useState<Array<{ profile: Profile; action: 'like' | 'pass' }>>([])
  const [stats, setStats] = useState({ likes: 0, passes: 0 })
  const [loading, setLoading] = useState(true)
  const [cooldownEnd, setCooldownEnd] = useState<number | null>(() => getCooldownEnd())
  // Compteur de swipes de la session courante (réinitialisé à chaque rechargement)
  const sessionSwipesRef = useRef(0)
  const deckExhaustedRef = useRef(false)

  const loadDeck = useCallback(async () => {
    setLoading(true)
    deckExhaustedRef.current = false
    try {
      if (isDemoToken()) {
        let list = [...MOCK_PROFILES]
        if (cityFilter) {
          list = list.filter(p => (p.targetCities ?? []).includes(cityFilter))
        }
        setProfiles(list)
      } else {
        const { matches } = await matchService.getMatches('swipe', cityFilter)
        setProfiles(matches || [])
      }
      setCurrent(0)
      setHistory([])
      setStats({ likes: 0, passes: 0 })
    } catch (e) {
      toast.error((e as Error).message || 'Impossible de charger les profils')
      setProfiles([])
    } finally {
      setLoading(false)
    }
  }, [cityFilter])

  useEffect(() => {
    const end = getCooldownEnd()
    if (end && end > Date.now()) {
      setCooldownEnd(end)
      setLoading(false)
      return
    }
    void loadDeck()
  }, [loadDeck])

  const profile = profiles[current]

  const handleSwipe = async (action: 'like' | 'pass') => {
    if (!profile) return

    if (action === 'like') {
      setStats(s => ({ ...s, likes: s.likes + 1 }))
      try {
        const res = await matchService.likeProfile(profile.id)
        if (res.match) {
          // Incrémenter le compteur même pour les likes qui donnent un match
          sessionSwipesRef.current += 1
          incrementSwipeCount()
          setMatch(profile)
          return
        }
        toast(`Tu as liké ${profile.name} ! 💜`, { icon: '💜' })
      } catch (e) {
        toast.error((e as Error).message || 'Erreur')
        setStats(s => ({ ...s, likes: Math.max(0, s.likes - 1) }))
        return
      }
    } else {
      setStats(s => ({ ...s, passes: s.passes + 1 }))
      try {
        await matchService.passProfile(profile.id)
      } catch {
        /* on avance quand même côté UI */
      }
    }

    // Incrémenter le compteur global de swipes (persiste entre sessions)
    sessionSwipesRef.current += 1
    const totalSwipes = incrementSwipeCount()

    // ── Déclencher le cooldown après SWIPES_BEFORE_COOLDOWN swipes ────────────
    // Condition : le user a atteint exactement 10 swipes (cumulés toutes sessions)
    // Le timer ne se déclenche PAS si c'est un nouveau user (< 10 swipes au total)
    if (totalSwipes >= SWIPES_BEFORE_COOLDOWN && !getCooldownEnd()) {
      const end = setStoredCooldownEnd()
      setCooldownEnd(end)
      // Avancer la carte puis montrer l'écran cooldown
      setHistory(h => [...h, { profile, action }])
      setCurrent(c => c + 1)
      return
    }

    setHistory(h => [...h, { profile, action }])
    setCurrent(c => c + 1)
  }

  const handleUndo = () => {
    if (!isDemoToken()) {
      toast('Annulation disponible seulement en mode démo', { icon: 'ℹ️' })
      return
    }
    if (history.length === 0) return
    const prev = history[history.length - 1]
    setHistory(h => h.slice(0, -1))
    setCurrent(c => c - 1)
    if (prev.action === 'like') setStats(s => ({ ...s, likes: s.likes - 1 }))
    else setStats(s => ({ ...s, passes: s.passes - 1 }))
    toast('Annulé !', { icon: '↩️' })
  }

  const handleRestart = () => {
    if (isDemoToken()) {
      clearCooldown()
      resetSwipeCount()
      sessionSwipesRef.current = 0
      setCooldownEnd(null)
      setProfiles([...MOCK_PROFILES])
      setCurrent(0)
      setHistory([])
      setStats({ likes: 0, passes: 0 })
      return
    }
    toast('Attends la fin du cooldown pour de nouveaux profils !', { icon: '⏳' })
  }

  if (loading) {
    return (
      <div className="page-bg min-h-screen pb-24 md:pb-8 flex items-center justify-center">
        <Navbar />
        <div className="w-10 h-10 border-2 border-primary-400/40 border-t-primary-500 rounded-full animate-spin" />
      </div>
    )
  }

  if (cooldownEnd && cooldownEnd > Date.now()) {
    return (
      <CooldownScreen
        endsAt={cooldownEnd}
        onReady={() => {
          clearCooldown()
          resetSwipeCount()            // Remet le compteur à 0 quand le cooldown expire
          sessionSwipesRef.current = 0
          setCooldownEnd(null)
          void loadDeck()
        }}
      />
    )
  }

  if (!profile) {
    // Le deck est vide MAIS on ne déclenche PAS le cooldown ici :
    // Le cooldown est uniquement déclenché dans handleSwipe après 10 swipes.
    // Si le deck se vide AVANT 10 swipes → nouveau user, pas de timer.

    return (
      <div className="page-bg min-h-screen pb-24 md:pb-8">
        <Navbar />
        <div className="flex flex-col items-center justify-center min-h-[80vh] px-4">
          <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="text-center">
            <div className="text-6xl mb-6">🎊</div>
            <h2 className="text-2xl font-black text-slate-800 mb-2">Plus de profils pour l&apos;instant</h2>
            <p className="text-slate-500 mb-2">{stats.likes} likes · {stats.passes} passes</p>
            <p className="text-slate-400 text-sm mb-8">De nouveaux profils arrivent chaque jour</p>
            <div className="flex gap-3 justify-center flex-wrap">
              {isDemoToken() && (
                <button type="button" onClick={handleRestart} className="btn-premium flex items-center gap-2">
                  <RotateCcw size={16} /> Recommencer (démo)
                </button>
              )}
              <button type="button" onClick={() => navigate('/dashboard')} className="btn-outline">
                Voir les colocs &amp; matches
              </button>
            </div>
          </motion.div>
        </div>
      </div>
    )
  }

  return (
    <div className="page-bg min-h-screen pb-24 md:pb-8">
      <Navbar />

      {match && (
        <MatchCelebration
          profile={match}
          onContinue={() => {
            setMatch(null)
            setCurrent(c => c + 1)
          }}
          onChat={() => navigate(`/chat/${match.id}`)}
        />
      )}

      <div className="max-w-sm mx-auto px-4 py-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-black text-slate-800">Mode Swipe 🔥</h1>
            <p className="text-slate-500 text-sm font-medium">
              <span className="text-emerald-500 font-bold">{stats.likes}❤️</span> ·
              <span className="text-red-400 font-bold ml-1">{stats.passes}✕</span>
            </p>
          </div>
          <button
            type="button"
            onClick={handleUndo}
            disabled={history.length === 0 || !isDemoToken()}
            className="btn-ghost p-3 disabled:opacity-30"
            title={!isDemoToken() ? 'Annulation (mode démo uniquement)' : 'Annuler'}
          >
            <RotateCcw size={18} />
          </button>
        </div>

        <div className="relative h-[500px] mb-6">
          {profiles[current + 1] && (
            <div className="absolute inset-0 scale-95 rounded-3xl overflow-hidden opacity-60 translate-y-2">
              <img src={profiles[current + 1].avatar} alt="" className="w-full h-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
            </div>
          )}

          <SwipeCard key={profile.id} profile={profile} onSwipe={(a) => void handleSwipe(a)} isTop />
        </div>

        <div className="flex items-center justify-center gap-3 mb-6 px-4 py-3 bg-white/70 rounded-2xl border border-slate-100">
          <ScoreRing score={profile.score} />
          <div>
            <p className="font-bold text-slate-700">{profile.name} est compatible à {profile.score}%</p>
            <p className="text-slate-400 text-xs font-medium">Glisse à droite pour liker ✨</p>
          </div>
        </div>

        <div className="flex items-center justify-center gap-4">
          <motion.button
            type="button"
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            onClick={() => void handleSwipe('pass')}
            className="w-16 h-16 rounded-full bg-white border-2 border-red-200 text-red-400 hover:border-red-400 hover:bg-red-50 shadow-lg flex items-center justify-center transition-all"
          >
            <X size={26} strokeWidth={3} />
          </motion.button>

          <motion.button
            type="button"
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            onClick={() => void handleSwipe('like')}
            className="w-20 h-20 rounded-full bg-gradient-to-br from-primary-500 to-secondary-500 text-white shadow-xl shadow-primary-300/50 flex items-center justify-center transition-all"
          >
            <Heart size={30} fill="white" />
          </motion.button>

          <motion.button
            type="button"
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            onClick={() => navigate(`/profile/${profile.id}`)}
            className="w-16 h-16 rounded-full bg-white border-2 border-amber-200 text-amber-400 hover:border-amber-400 hover:bg-amber-50 shadow-lg flex items-center justify-center transition-all"
          >
            <Zap size={22} />
          </motion.button>
        </div>

        <p className="text-center text-xs text-slate-400 mt-4 font-medium">
          ← Passer · Liker → · ⚡ Voir le profil
        </p>
      </div>
    </div>
  )
}
