import { useParams, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowLeft, MessageCircle, Heart, MapPin, Briefcase, Clock, Star, CheckCircle, Share2, ChevronLeft, ChevronRight } from 'lucide-react'
import { useState, useEffect, useCallback } from 'react'
import toast from 'react-hot-toast'
import Navbar from '../components/Navbar'
import { getProfileById } from '../services/mockData'
import { matchService, isDemoToken } from '../services/api'
import type { Profile } from '../types'

const isMongoId = (s: string | undefined): boolean => /^[a-f\d]{24}$/i.test(String(s || ''))

const DETAIL_ICONS: Record<string, string> = {
  cleanliness: '🧹',
  noise: '🔊',
  smoking: '🚬',
  animals: '🐾',
  guests: '👥',
  schedule: '⏰',
  duration: '📅',
  cooking: '🍳',
}

const DETAIL_LABELS: Record<string, string> = {
  cleanliness: 'Propreté',
  noise: 'Bruit',
  smoking: 'Tabac',
  animals: 'Animaux',
  guests: 'Invités',
  schedule: 'Rythme',
  duration: 'Durée',
  cooking: 'Cuisine',
}

interface PhotoGalleryProps {
  photos: string[]
  avatar: string
  name: string
}

function PhotoGallery({ photos, avatar, name }: PhotoGalleryProps) {
  const allPhotos = photos && photos.length > 0 ? photos : (avatar ? [avatar] : [])
  const [idx, setIdx] = useState(0)

  if (allPhotos.length === 0) {
    return (
      <div className="relative h-64 bg-gradient-to-br from-primary-200 via-primary-100 to-secondary-100 flex items-center justify-center">
        <div className="text-6xl opacity-40">🏠</div>
      </div>
    )
  }

  const prev = (e: React.MouseEvent) => {
    e.stopPropagation()
    setIdx(i => (i - 1 + allPhotos.length) % allPhotos.length)
  }
  const next = (e: React.MouseEvent) => {
    e.stopPropagation()
    setIdx(i => (i + 1) % allPhotos.length)
  }

  return (
    <div className="relative h-64 bg-slate-900 overflow-hidden">
      <motion.img
        key={idx}
        src={allPhotos[idx]}
        alt={name + ' photo ' + (idx + 1)}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.3 }}
        className="w-full h-full object-cover"
      />
      <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/50 to-transparent" />

      {allPhotos.length > 1 && (
        <>
          <button
            onClick={prev}
            className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/40 backdrop-blur-sm text-white flex items-center justify-center hover:bg-black/60 transition-all z-10"
          >
            <ChevronLeft size={18} />
          </button>
          <button
            onClick={next}
            className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/40 backdrop-blur-sm text-white flex items-center justify-center hover:bg-black/60 transition-all z-10"
          >
            <ChevronRight size={18} />
          </button>
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5 z-10">
            {allPhotos.map((_, i) => (
              <button
                key={i}
                onClick={(e) => { e.stopPropagation(); setIdx(i) }}
                className={'rounded-full transition-all duration-300 ' + (i === idx ? 'w-5 h-2 bg-white' : 'w-2 h-2 bg-white/50')}
              />
            ))}
          </div>
          <div className="absolute top-3 right-3 px-2 py-1 rounded-full bg-black/40 backdrop-blur-sm text-white text-xs font-bold z-10">
            {idx + 1}/{allPhotos.length}
          </div>
        </>
      )}
    </div>
  )
}

export default function ProfileDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)
  const [liked, setLiked] = useState(false)

  const loadProfile = useCallback(async () => {
    setLoading(true)
    if (!isDemoToken() && isMongoId(id)) {
      try {
        const { profile: p } = await matchService.getUserProfile(id!)
        setProfile(p)
      } catch {
        setProfile(null)
      } finally {
        setLoading(false)
      }
      return
    }
    setProfile(getProfileById(id ?? '') ?? null)
    setLoading(false)
  }, [id])

  useEffect(() => {
    void loadProfile()
  }, [loadProfile])

  if (loading) {
    return (
      <div className="page-bg min-h-screen flex items-center justify-center">
        <div className="w-10 h-10 border-2 border-primary-400/40 border-t-primary-500 rounded-full animate-spin" />
      </div>
    )
  }

  if (!profile) {
    return (
      <div className="page-bg min-h-screen flex items-center justify-center px-4">
        <div className="text-center">
          <div className="text-5xl mb-4">😕</div>
          <h2 className="text-xl font-bold text-slate-700 mb-4">Profil introuvable</h2>
          <button type="button" onClick={() => navigate('/dashboard')} className="btn-premium">
            Retour au dashboard
          </button>
        </div>
      </div>
    )
  }

  const detailEntries = Object.entries(profile.details || {}).filter(([, v]) => v && String(v).trim())
  const hobbies = profile.hobbies || []
  const tags = profile.tags || []
  const ageLabel = profile.age != null ? ', ' + profile.age + ' ans' : ''
  const photos = profile.photos || []

  const scoreColor = profile.score >= 90 ? 'from-emerald-500 to-green-400' :
    profile.score >= 75 ? 'from-primary-500 to-secondary-500' : 'from-orange-400 to-amber-400'

  return (
    <div className="page-bg min-h-screen pb-24 md:pb-8">
      <Navbar />

      <div className="max-w-2xl mx-auto px-4 py-6">
        {/* Back */}
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-slate-500 hover:text-slate-800 font-semibold mb-6 transition-colors"
        >
          <ArrowLeft size={18} />
          Retour
        </button>

        {/* Hero card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-card rounded-3xl overflow-hidden mb-5"
        >
          <div className="relative">
            <PhotoGallery photos={photos} avatar={profile.avatar} name={profile.name} />

            <div className={'absolute top-4 right-4 flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r ' + scoreColor + ' text-white font-black shadow-lg z-10'}>
              <Star size={14} fill="white" />
              {profile.score}% compatible
            </div>

            <button
              onClick={() => { navigator.clipboard?.writeText(window.location.href); toast.success('Lien copié !') }}
              className="absolute top-4 left-4 p-2.5 rounded-full bg-black/40 backdrop-blur-sm text-white hover:bg-black/60 transition-all z-10"
            >
              <Share2 size={16} />
            </button>
          </div>

          <div className="p-6">
            <div className="flex items-start justify-between flex-wrap gap-3">
              <div className="flex items-center gap-4">
                <div className="relative flex-shrink-0">
                  <div className="w-16 h-16 rounded-2xl border-2 border-white shadow-lg overflow-hidden bg-white">
                    <img src={profile.avatar} alt={profile.name} className="w-full h-full object-cover" />
                  </div>
                  {profile.verified && (
                    <div className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-emerald-500 border-2 border-white flex items-center justify-center">
                      <CheckCircle size={12} className="text-white" fill="white" />
                    </div>
                  )}
                </div>
                <div>
                  <h1 className="text-2xl font-black text-slate-800">
                    {profile.name}{ageLabel}
                  </h1>
                  <div className="flex items-center gap-3 mt-1 flex-wrap">
                    <span className="flex items-center gap-1 text-slate-500 text-sm font-medium">
                      <MapPin size={13} /> {profile.city}
                    </span>
                    <span className="flex items-center gap-1 text-slate-500 text-sm font-medium">
                      <Briefcase size={13} /> {profile.job}
                    </span>
                    <span className="flex items-center gap-1 text-slate-400 text-sm">
                      <Clock size={13} /> {profile.lastActive}
                    </span>
                  </div>
                </div>
              </div>
              <div className="text-right">
                <div className="text-2xl font-black text-primary-600">{profile.budget}</div>
                <div className="text-xs text-slate-400 font-medium">par mois</div>
              </div>
            </div>

            {profile.bio && (
              <div className="mt-4 p-4 bg-slate-50 rounded-2xl">
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">À propos</h3>
                <p className="text-slate-600 font-medium leading-relaxed">{profile.bio}</p>
              </div>
            )}

            {hobbies.length > 0 && (
              <div className="mt-4">
                <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-2">Centres d&apos;intérêt</h3>
                <div className="flex flex-wrap gap-2">
                  {hobbies.map((h) => (
                    <span key={h} className="px-3 py-1.5 rounded-xl bg-primary-50 text-primary-700 text-sm font-semibold border border-primary-100">
                      {h}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {tags.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-2">
                {tags.map((tag) => (
                  <span key={tag} className="tag-pill">{tag}</span>
                ))}
              </div>
            )}
          </div>
        </motion.div>

        {/* Compatibility details */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="glass-card rounded-3xl p-6 mb-5"
        >
          <h2 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
            <span>🔍</span> Habitudes de vie
          </h2>
          <div className="grid grid-cols-2 gap-3">
            {detailEntries.length === 0 ? (
              <p className="text-slate-500 text-sm col-span-2">Pas encore de détails de préférences affichables.</p>
            ) : (
              detailEntries.map(([key, value]) => (
                <div key={key} className="flex items-center gap-3 p-3 bg-slate-50 rounded-2xl">
                  <span className="text-xl">{DETAIL_ICONS[key]}</span>
                  <div>
                    <div className="text-xs font-bold text-slate-400 uppercase tracking-wide">{DETAIL_LABELS[key]}</div>
                    <div className="text-sm font-bold text-slate-700">{value}</div>
                  </div>
                </div>
              ))
            )}
          </div>
        </motion.div>

        {/* Compatibility bar */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="glass-card rounded-3xl p-6 mb-5"
        >
          <h2 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
            <span>✨</span> Score de compatibilité
          </h2>
          {[
            { label: 'Compatibilité globale', score: profile.score },
          ].map((item, i) => (
            <div key={item.label} className="mb-3">
              <div className="flex justify-between text-sm font-semibold text-slate-600 mb-1">
                <span>{item.label}</span>
                <span className="text-primary-600">{item.score}%</span>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                <motion.div
                  className="progress-bar h-2"
                  initial={{ width: 0 }}
                  animate={{ width: item.score + '%' }}
                  transition={{ delay: 0.3 + i * 0.1, duration: 0.8, ease: 'easeOut' }}
                />
              </div>
            </div>
          ))}
        </motion.div>

        {/* CTA buttons */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="flex gap-3"
        >
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => { setLiked(l => !l); toast(liked ? 'Like retiré' : 'Tu as liké ' + profile.name + ' ! 💜') }}
            className={'flex-1 py-4 rounded-2xl font-bold flex items-center justify-center gap-2 transition-all border-2 ' +
              (liked ? 'bg-primary-500 text-white border-primary-500 shadow-lg shadow-primary-200' : 'bg-white text-primary-600 border-primary-200 hover:bg-primary-50')}
          >
            <Heart size={18} fill={liked ? 'white' : 'none'} />
            {liked ? 'Liké !' : 'Liker'}
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => navigate('/chat/' + profile.id)}
            className="flex-1 btn-premium py-4 flex items-center justify-center gap-2"
          >
            <MessageCircle size={18} />
            Discuter
          </motion.button>
        </motion.div>
      </div>
    </div>
  )
}
