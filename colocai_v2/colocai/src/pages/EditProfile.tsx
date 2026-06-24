import { useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { ArrowLeft, Camera, X, Save, User, FileText, Calendar, Check, MapPin } from 'lucide-react'
import toast from 'react-hot-toast'
import Navbar from '../components/Navbar'
import { authService, matchService } from '../services/api'
import { useAuth } from '../contexts/AuthContext'
import { MOROCCAN_CITIES } from '../constants/cities'

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}

interface QuestionOption {
  value: string
  label: string
}

interface Question {
  id: number
  icon: string
  question: string
  options: QuestionOption[]
}

const QUESTIONS: Question[] = [
  {
    id: 1, icon: '🌅', question: 'Ton rythme de vie ?',
    options: [
      { value: 'morning', label: '☀️ Matinal' },
      { value: 'night', label: '🌙 Nocturne' },
      { value: 'flexible', label: '🔄 Flexible' },
      { value: 'normal', label: '⏰ Normal' },
    ]
  },
  {
    id: 2, icon: '🚬', question: 'Tu fumes ?',
    options: [
      { value: 'no', label: '🚭 Non-fumeur' },
      { value: 'outside', label: '🏞️ Dehors' },
      { value: 'yes', label: '🚬 Oui' },
      { value: 'cannabis', label: '🌿 Occasionnel' },
    ]
  },
  {
    id: 3, icon: '🧹', question: 'Propreté ?',
    options: [
      { value: 'extreme', label: '✨ Maniaque' },
      { value: 'clean', label: '👌 Propre' },
      { value: 'average', label: '😐 Moyen' },
      { value: 'messy', label: '🌪️ Bordélique' },
    ]
  },
  {
    id: 4, icon: '🐾', question: 'Animaux ?',
    options: [
      { value: 'love', label: "❤️ J'adore" },
      { value: 'ok', label: '👍 Ça va' },
      { value: 'no', label: '🚫 Non' },
      { value: 'have', label: "🐕 J'en ai" },
    ]
  },
  {
    id: 5, icon: '🎵', question: 'Bruit ?',
    options: [
      { value: 'silent', label: '🤫 Silence' },
      { value: 'low', label: '🔈 Discret' },
      { value: 'normal', label: '🔊 Normal' },
      { value: 'party', label: '🎉 Festif' },
    ]
  },
  {
    id: 6, icon: '💰', question: 'Budget mensuel ?',
    options: [
      { value: '400-500', label: '💸 400-500€' },
      { value: '500-700', label: '💵 500-700€' },
      { value: '700-900', label: '💴 700-900€' },
      { value: '900+', label: '💎 900€+' },
    ]
  },
  {
    id: 7, icon: '🍳', question: 'Cuisine ?',
    options: [
      { value: 'chef', label: '👨‍🍳 Chef' },
      { value: 'share', label: '🤝 Partage' },
      { value: 'solo', label: '🙅 Solo' },
      { value: 'never', label: '🛵 Livraison' },
    ]
  },
  {
    id: 8, icon: '👥', question: 'Invités ?',
    options: [
      { value: 'often', label: '🎊 Souvent' },
      { value: 'sometimes', label: '🗓️ Parfois' },
      { value: 'rarely', label: '🙈 Rarement' },
      { value: 'never', label: '🔒 Jamais' },
    ]
  },
  {
    id: 9, icon: '🏠', question: 'Quartier idéal ?',
    options: [
      { value: 'center', label: '🌆 Centre' },
      { value: 'quiet', label: '🌳 Calme' },
      { value: 'trendy', label: '🎨 Branché' },
      { value: 'any', label: '🗺️ Peu importe' },
    ]
  },
  {
    id: 10, icon: '💼', question: 'Mode de travail ?',
    options: [
      { value: 'office', label: '🏢 Présentiel' },
      { value: 'remote', label: '💻 Remote' },
      { value: 'hybrid', label: '🔀 Hybride' },
      { value: 'student', label: '📚 Étudiant(e)' },
    ]
  },
  {
    id: 11, icon: '⏱️', question: 'Durée de coloc ?',
    options: [
      { value: '1-3', label: '⚡ 1-3 mois' },
      { value: '3-6', label: '📅 3-6 mois' },
      { value: '6-12', label: '🗓️ 6-12 mois' },
      { value: '12+', label: '🏡 Long terme' },
    ]
  },
  {
    id: 12, icon: '✨', question: 'Ce qui compte le plus ?',
    options: [
      { value: 'social', label: '🤗 Lien social' },
      { value: 'privacy', label: '🔐 Vie privée' },
      { value: 'clean', label: '🧼 Propreté' },
      { value: 'budget', label: '💰 Budget' },
    ]
  },
]

export default function EditProfile() {
  const navigate = useNavigate()
  const { user, updateUser } = useAuth()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const storedPrefs = (() => {
    try { return JSON.parse(localStorage.getItem('colocai_preferences') ?? '{}') as Record<number, string> } catch { return {} as Record<number, string> }
  })()

  const [saving, setSaving] = useState(false)
  const [age, setAge] = useState(user?.age ? String(user.age) : '')
  const [bio, setBio] = useState(user?.bio ?? '')
  const [photos, setPhotos] = useState<string[]>(Array.isArray(user?.photos) ? user!.photos! : [])
  const [answers, setAnswers] = useState<Record<number, string>>(storedPrefs)
  const [activeTab, setActiveTab] = useState<'profile' | 'prefs'>('profile')
  // Ma ville au Maroc (où j'habite actuellement) — indépendant des villes recherchées
  const [myCity, setMyCity] = useState<string>(user?.city ?? '')
  // Ville cible : initialisée depuis le profil user (où je cherche une coloc)
  const [targetCity, setTargetCity] = useState<string>(
    user?.targetCities?.[0] ?? ''
  )

  const handleAddPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? [])
    if (photos.length + files.length > 5) {
      toast.error('Maximum 5 photos !')
      return
    }
    const bases = await Promise.all(files.map(fileToBase64))
    setPhotos(prev => [...prev, ...bases])
    e.target.value = ''
  }

  const handleRemovePhoto = (idx: number) => {
    setPhotos(prev => prev.filter((_, i) => i !== idx))
  }

  const handleSelect = (questionId: number, value: string) => {
    setAnswers(prev => ({ ...prev, [questionId]: value }))
  }

  const handleSave = async () => {
    const n = parseInt(age)
    if (age && (isNaN(n) || n < 16 || n > 99)) {
      toast.error('Âge invalide (16-99)')
      return
    }
    if (bio && bio.trim().length > 0 && bio.trim().length < 10) {
      toast.error('La bio doit faire au moins 10 caractères')
      return
    }

    setSaving(true)
    try {
      // Les deux champs sont INDÉPENDANTS :
      // - myCity  → "Ma ville au Maroc" (où j'habite)
      // - targetCity → "Mes villes recherchées" (où je cherche une coloc)
      const updatedCities = targetCity ? [targetCity] : []

      updateUser({
        ...(age ? { age: n } : {}),
        ...(bio ? { bio } : {}),
        ...(photos.length > 0 ? { photos, avatar: photos[0] } : {}),
        ...(myCity ? { city: myCity } : {}),
        targetCities: updatedCities,
      })
      localStorage.setItem('colocai_preferences', JSON.stringify(answers))

      await matchService.savePreferences({
        preferences: answers,
        age: age ? n : undefined,
        bio: bio || undefined,
        photos: photos.length > 0 ? photos : undefined,
        avatar: photos[0] || undefined,
      })

      // Sauvegarder city et targetCities séparément — ne jamais mélanger les deux
      await authService.updateProfile({
        ...(myCity ? { city: myCity } : {}),
        targetCities: updatedCities,
        age: age ? n : undefined,
        bio: bio || undefined,
        photos: photos.length > 0 ? photos : undefined,
        avatar: photos[0] || undefined,
      })

      toast.success('Profil mis à jour ! ✅')
      setTimeout(() => navigate('/dashboard'), 1200)
    } catch (e) {
      toast.error('Erreur de sauvegarde : ' + (e as Error).message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="page-bg min-h-screen pb-24 md:pb-8">
      <Navbar />

      <div className="max-w-2xl mx-auto px-4 py-6">
        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="flex items-center gap-2 text-slate-500 hover:text-slate-800 font-semibold transition-colors"
          >
            <ArrowLeft size={18} />
            Retour
          </button>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-card rounded-3xl overflow-hidden mb-5"
        >
          {/* Avatar hero */}
          <div className="relative h-32 bg-gradient-to-br from-primary-400 to-secondary-500 flex items-end px-6 pb-0">
            <div className="relative mb-0 -mb-10">
              <div className="w-20 h-20 rounded-2xl border-4 border-white shadow-xl overflow-hidden bg-white">
                {photos[0] ? (
                  <img src={photos[0]} alt="avatar" className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-primary-400 to-secondary-400 flex items-center justify-center text-white text-3xl font-black">
                    {user?.name?.[0]?.toUpperCase() ?? 'U'}
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="px-6 pt-14 pb-6">
            <h1 className="text-2xl font-black text-slate-800">{user?.name ?? 'Mon profil'}</h1>
            <p className="text-slate-500 text-sm font-medium">Modifie tes informations et préférences</p>
          </div>
        </motion.div>

        {/* Tabs */}
        <div className="flex gap-2 mb-5">
          {[
            { key: 'profile' as const, icon: <User size={16} />, label: 'Profil' },
            { key: 'prefs' as const, icon: <span className="text-base">🏠</span>, label: 'Préférences' },
          ].map(tab => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-2xl font-semibold text-sm transition-all
                ${activeTab === tab.key
                  ? 'bg-primary-500 text-white shadow-md'
                  : 'bg-white border border-slate-200 text-slate-600 hover:border-primary-300'}`}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </div>

        <AnimatePresence mode="wait">
          {activeTab === 'profile' && (
            <motion.div
              key="profile"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.25 }}
              className="space-y-4"
            >
              {/* Ma ville au Maroc — affichage informatif uniquement, n'affecte PAS le filtre swipe */}
              <div className="glass-card rounded-3xl p-6">
                <div className="flex items-center gap-2 mb-4">
                  <MapPin size={20} className="text-primary-500" />
                  <h2 className="text-base font-bold text-slate-800">Ma ville au Maroc</h2>
                  <span className="text-xs text-slate-400 font-normal ml-1">(visible par tous)</span>
                </div>
                <select
                  value={myCity}
                  onChange={e => setMyCity(e.target.value)}
                  className="input-field w-full cursor-pointer"
                >
                  <option value="">Sélectionne ta ville...</option>
                  {MOROCCAN_CITIES.map(city => (
                    <option key={city} value={city}>{city}</option>
                  ))}
                </select>
                {myCity && (
                  <p className="text-xs text-slate-500 mt-2 flex items-center gap-1">
                    <span className="text-primary-500">🏠</span>
                    Affiché sur ta carte pour que les autres sachent où tu vis au Maroc
                  </p>
                )}
              </div>

              {/* Age */}
              <div className="glass-card rounded-3xl p-6">
                <div className="flex items-center gap-2 mb-4">
                  <Calendar size={20} className="text-primary-500" />
                  <h2 className="text-base font-bold text-slate-800">Âge</h2>
                </div>
                <div className="relative max-w-xs">
                  <input
                    type="number"
                    min={16}
                    max={99}
                    value={age}
                    onChange={e => setAge(e.target.value)}
                    placeholder="Ex: 24"
                    className="input-field text-center text-2xl font-black py-4 w-full"
                  />
                  <span className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 font-semibold">ans</span>
                </div>
              </div>

              {/* Photos */}
              <div className="glass-card rounded-3xl p-6">
                <div className="flex items-center gap-2 mb-4">
                  <Camera size={20} className="text-primary-500" />
                  <h2 className="text-base font-bold text-slate-800">Photos</h2>
                  <span className="text-xs text-slate-400 font-medium ml-auto">{photos.length}/5</span>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  {photos.map((src, idx) => (
                    <motion.div
                      key={idx}
                      initial={{ scale: 0.8, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className="relative aspect-square rounded-2xl overflow-hidden border-2 border-primary-200 shadow-md"
                    >
                      <img src={src} alt={`photo ${idx + 1}`} className="w-full h-full object-cover" />
                      <button
                        onClick={() => handleRemovePhoto(idx)}
                        className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-red-500 text-white flex items-center justify-center shadow-lg hover:bg-red-600 transition-colors"
                      >
                        <X size={12} />
                      </button>
                      {idx === 0 && (
                        <div className="absolute bottom-1.5 left-1.5 px-1.5 py-0.5 rounded-lg bg-primary-500 text-white text-xs font-bold">
                          Principale
                        </div>
                      )}
                    </motion.div>
                  ))}

                  {photos.length < 5 && (
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => fileInputRef.current?.click()}
                      className="aspect-square rounded-2xl border-2 border-dashed border-primary-300 bg-primary-50 flex flex-col items-center justify-center gap-2 hover:border-primary-500 hover:bg-primary-100 transition-all"
                    >
                      <Camera size={22} className="text-primary-400" />
                      <span className="text-xs font-semibold text-primary-500">Ajouter</span>
                    </motion.button>
                  )}
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={handleAddPhoto}
                />
              </div>

              {/* Bio */}
              <div className="glass-card rounded-3xl p-6">
                <div className="flex items-center gap-2 mb-4">
                  <FileText size={20} className="text-primary-500" />
                  <h2 className="text-base font-bold text-slate-800">Bio</h2>
                </div>
                <div className="relative">
                  <textarea
                    value={bio}
                    onChange={e => setBio(e.target.value)}
                    maxLength={300}
                    rows={4}
                    placeholder="Présente-toi en quelques mots..."
                    className="input-field w-full resize-none leading-relaxed"
                  />
                  <div className="absolute bottom-3 right-3 text-xs text-slate-400 font-medium">
                    {bio.length}/300
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'prefs' && (
            <motion.div
              key="prefs"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.25 }}
              className="space-y-4"
            >
              {QUESTIONS.map(q => (
                <div key={q.id} className="glass-card rounded-3xl p-5">
                  <div className="flex items-center gap-2 mb-3">
                    <span className="text-xl">{q.icon}</span>
                    <h3 className="font-bold text-slate-800 text-sm">{q.question}</h3>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {q.options.map(opt => {
                      const selected = answers[q.id] === opt.value
                      return (
                        <button
                          key={opt.value}
                          onClick={() => handleSelect(q.id, opt.value)}
                          className={`relative p-3 rounded-xl border-2 text-left text-sm font-semibold transition-all duration-200
                            ${selected
                              ? 'border-primary-500 bg-primary-50 text-primary-700'
                              : 'border-slate-100 bg-white hover:border-primary-200 text-slate-700'}`}
                        >
                          {selected && (
                            <span className="absolute top-2 right-2 w-4 h-4 rounded-full bg-primary-500 flex items-center justify-center">
                              <Check size={10} className="text-white" strokeWidth={3} />
                            </span>
                          )}
                          {opt.label}
                        </button>
                      )
                    })}
                  </div>
                </div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Save button */}
        <motion.div
          className="mt-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
        >
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => void handleSave()}
            disabled={saving}
            className="btn-premium w-full py-4 flex items-center justify-center gap-2 text-base font-bold disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {saving ? (
              <div className="w-5 h-5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
            ) : (
              <Save size={18} />
            )}
            {saving ? 'Enregistrement...' : 'Sauvegarder les modifications'}
          </motion.button>
        </motion.div>
      </div>
    </div>
  )
}
