import { useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { ChevronLeft, ChevronRight, Check, Sparkles, Camera, X, FileText, Calendar } from 'lucide-react'
import toast from 'react-hot-toast'
import { matchService, authService } from '../services/api'
import { useAuth } from '../contexts/AuthContext'

interface QuestionOption {
  value: string
  label: string
  desc: string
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
      { value: 'morning', label: '☀️ Matinal', desc: 'Levé avant 8h, couché avant 23h' },
      { value: 'night', label: '🌙 Nocturne', desc: 'Actif après 22h, lève-tard' },
      { value: 'flexible', label: '🔄 Flexible', desc: 'Ça dépend des jours' },
      { value: 'normal', label: '⏰ Normal', desc: 'Horaires classiques' },
    ]
  },
  {
    id: 2, icon: '🚬', question: 'Tu fumes ?',
    options: [
      { value: 'no', label: '🚭 Non-fumeur', desc: 'Même le balcon' },
      { value: 'outside', label: '🏞️ Dehors seulement', desc: "Jamais dans l'appart" },
      { value: 'yes', label: '🚬 Oui', desc: "Je fume dans l'appart" },
      { value: 'cannabis', label: '🌿 Occasionnel', desc: 'De temps en temps' },
    ]
  },
  {
    id: 3, icon: '🧹', question: 'Ton rapport à la propreté ?',
    options: [
      { value: 'extreme', label: '✨ Maniaque', desc: 'Tout doit être impeccable' },
      { value: 'clean', label: '👌 Propre', desc: 'Je fais le ménage régulièrement' },
      { value: 'average', label: '😐 Moyen', desc: 'Le minimum syndical' },
      { value: 'messy', label: '🌪️ Bordélique', desc: "Je m'y retrouve, c'est l'essentiel" },
    ]
  },
  {
    id: 4, icon: '🐾', question: 'Les animaux de compagnie ?',
    options: [
      { value: 'love', label: "❤️ J'adore", desc: "Plus il y en a, mieux c'est" },
      { value: 'ok', label: '👍 Ça va', desc: "Tant qu'ils sont propres" },
      { value: 'no', label: '🚫 Non', desc: 'Allergies ou préférence' },
      { value: 'have', label: "🐕 J'en ai un", desc: "Mon animal m'accompagne" },
    ]
  },
  {
    id: 5, icon: '🎵', question: 'La musique et le bruit ?',
    options: [
      { value: 'silent', label: '🤫 Silence total', desc: "J'ai besoin de calme" },
      { value: 'low', label: '🔈 Discret', desc: 'Musique douce OK' },
      { value: 'normal', label: '🔊 Normal', desc: 'La vie doit vibrer' },
      { value: 'party', label: "🎉 Festif", desc: "J'aime ramener du monde" },
    ]
  },
  {
    id: 6, icon: '💰', question: 'Ton budget mensuel ?',
    options: [
      { value: '400-500', label: '💸 400-500€', desc: 'Budget serré' },
      { value: '500-700', label: '💵 500-700€', desc: 'Budget moyen' },
      { value: '700-900', label: '💴 700-900€', desc: 'Budget confortable' },
      { value: '900+', label: '💎 900€+', desc: 'Budget premium' },
    ]
  },
  {
    id: 7, icon: '🍳', question: 'En cuisine, tu es plutôt ?',
    options: [
      { value: 'chef', label: '👨‍🍳 Chef cuisinier', desc: "Je cuisine souvent et j'aime ça" },
      { value: 'share', label: '🤝 Partage', desc: 'On cuisine ensemble' },
      { value: 'solo', label: '🙅 Solo', desc: 'Chacun ses affaires' },
      { value: 'never', label: '🛵 Livraison', desc: 'Je commande souvent' },
    ]
  },
  {
    id: 8, icon: '👥', question: 'Les invités à la maison ?',
    options: [
      { value: 'often', label: "🎊 Souvent", desc: "J'aime recevoir des amis" },
      { value: 'sometimes', label: '🗓️ Parfois', desc: 'Quelques fois par mois' },
      { value: 'rarely', label: '🙈 Rarement', desc: 'Seulement en accord' },
      { value: 'never', label: '🔒 Jamais', desc: 'Mon appart = mon sanctuaire' },
    ]
  },
  {
    id: 9, icon: '🏠', question: 'Ton quartier idéal ?',
    options: [
      { value: 'center', label: '🌆 Centre-ville', desc: 'Proche de tout' },
      { value: 'quiet', label: '🌳 Quartier calme', desc: 'Un peu en retrait' },
      { value: 'trendy', label: '🎨 Quartier branché', desc: 'Bars, restos, culture' },
      { value: 'any', label: '🗺️ Peu importe', desc: "L'essentiel c'est le logement" },
    ]
  },
  {
    id: 10, icon: '💼', question: 'Tu travailles comment ?',
    options: [
      { value: 'office', label: '🏢 Présentiel', desc: 'Au bureau tous les jours' },
      { value: 'remote', label: '💻 Full remote', desc: "Je travaille de l'appart" },
      { value: 'hybrid', label: '🔀 Hybride', desc: 'Mix bureau / maison' },
      { value: 'student', label: '📚 Étudiant(e)', desc: 'Cours + révisions' },
    ]
  },
  {
    id: 11, icon: '⏱️', question: 'Durée de colocation souhaitée ?',
    options: [
      { value: '1-3', label: '⚡ 1-3 mois', desc: 'Passage temporaire' },
      { value: '3-6', label: '📅 3-6 mois', desc: 'Moyen terme' },
      { value: '6-12', label: '🗓️ 6-12 mois', desc: 'Une année scolaire' },
      { value: '12+', label: '🏡 Long terme', desc: 'Stabilité avant tout' },
    ]
  },
  {
    id: 12, icon: '✨', question: 'Ce qui compte le plus pour toi ?',
    options: [
      { value: 'social', label: '🤗 Lien social', desc: 'Une vraie vie de coloc' },
      { value: 'privacy', label: '🔐 Vie privée', desc: "Respect de l'espace" },
      { value: 'clean', label: '🧼 Propreté', desc: 'Un endroit sain' },
      { value: 'budget', label: '💰 Budget', desc: 'Partager les charges' },
    ]
  },
]

const TOTAL_STEPS = 3 + QUESTIONS.length

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}

export default function Onboarding() {
  const navigate = useNavigate()
  const { updateUser } = useAuth()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [phase, setPhase] = useState<'profile' | 'questions'>('profile')
  const [profileStep, setProfileStep] = useState(0)
  const [current, setCurrent] = useState(0)
  const [answers, setAnswers] = useState<Record<number, string>>({})
  const [direction, setDirection] = useState(1)
  const [finished, setFinished] = useState(false)

  const [age, setAge] = useState('')
  const [bio, setBio] = useState('')
  const [photos, setPhotos] = useState<string[]>([])

  const globalStep = phase === 'profile' ? profileStep : 3 + current
  const progress = (globalStep / TOTAL_STEPS) * 100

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

  const handleProfileNext = () => {
    if (profileStep === 0) {
      const n = parseInt(age)
      if (!age || isNaN(n) || n < 16 || n > 99) {
        toast.error('Entre un âge valide (16-99 ans)')
        return
      }
    }
    if (profileStep === 1) {
      if (photos.length === 0) {
        toast.error('Ajoute au moins une photo !')
        return
      }
    }
    if (profileStep === 2) {
      if (bio.trim().length < 10) {
        toast.error("Écris une bio d'au moins 10 caractères")
        return
      }
      setDirection(1)
      setPhase('questions')
      return
    }
    setDirection(1)
    setProfileStep(s => s + 1)
  }

  const handleProfileBack = () => {
    if (profileStep === 0) return
    setDirection(-1)
    setProfileStep(s => s - 1)
  }

  const q = QUESTIONS[current]
  const selected = answers[q?.id]
  const isLast = current === QUESTIONS.length - 1

  const handleSelect = (value: string) => {
    setAnswers(prev => ({ ...prev, [q.id]: value }))
  }

  const handleNext = () => {
    if (!selected) { toast.error('Choisis une réponse !'); return }
    if (isLast) {
      void handleFinish()
    } else {
      setDirection(1)
      setCurrent(c => c + 1)
    }
  }

  const handleBack = () => {
    if (current === 0) {
      setDirection(-1)
      setPhase('profile')
      setProfileStep(2)
      return
    }
    setDirection(-1)
    setCurrent(c => c - 1)
  }

  const handleFinish = async () => {
    setFinished(true)
    const parsedAge = parseInt(age)

    // Update context & localStorage
    updateUser({ onboardingDone: true, age: parsedAge, bio, photos, avatar: photos[0] ?? '' })
    localStorage.setItem('colocai_preferences', JSON.stringify(answers))

    try {
      await matchService.savePreferences({
        preferences: answers,
        age: parsedAge,
        bio,
        photos,
        avatar: photos[0] ?? '',
      })
    } catch (e) {
      console.warn('Sauvegarde du profil échouée:', (e as Error).message)
      try {
        await authService.updateProfile({ age: parsedAge, bio, photos, avatar: photos[0] ?? '' })
      } catch (e2) {
        console.warn('Profile update fallback failed:', (e2 as Error).message)
      }
    }

    toast.success('Profil créé ! On cherche tes matches 🔥')
    setTimeout(() => navigate('/dashboard'), 2000)
  }

  if (finished) {
    return (
      <div className="min-h-screen page-bg flex items-center justify-center px-4">
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 200 }}
          className="text-center max-w-sm"
        >
          <motion.div
            animate={{ rotate: [0, -10, 10, -10, 0], scale: [1, 1.2, 1] }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="text-7xl mb-6"
          >
            🎉
          </motion.div>
          <h2 className="text-3xl font-black text-slate-800 mb-3">
            Ton profil est prêt !
          </h2>
          <p className="text-slate-500 font-medium mb-6">
            On analyse tes préférences pour trouver tes meilleurs matches...
          </p>
          {photos[0] && (
            <div className="flex justify-center mb-4">
              <div className="w-20 h-20 rounded-2xl overflow-hidden border-4 border-white shadow-xl">
                <img src={photos[0]} alt="avatar" className="w-full h-full object-cover" />
              </div>
            </div>
          )}
          <div className="glass-card rounded-2xl p-4 mb-6 text-left">
            <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-3">Tes préférences</h3>
            <div className="grid grid-cols-2 gap-2">
              {Object.entries(answers).slice(0, 6).map(([id, val]) => {
                const qItem = QUESTIONS.find(q => q.id === parseInt(id))
                const opt = qItem?.options.find(o => o.value === val)
                return (
                  <div key={id} className="flex items-center gap-1.5">
                    <span className="text-base">{qItem?.icon}</span>
                    <span className="text-xs font-semibold text-slate-600 truncate">{opt?.label}</span>
                  </div>
                )
              })}
            </div>
          </div>
          <div className="flex justify-center">
            <div className="w-8 h-8 border-2 border-primary-400/40 border-t-primary-400 rounded-full animate-spin" />
          </div>
        </motion.div>
      </div>
    )
  }

  return (
    <div className="min-h-screen page-bg flex flex-col items-center justify-center px-4 py-8">
      {/* Progress header */}
      <div className="w-full max-w-lg mb-8">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-primary-500 to-secondary-500 flex items-center justify-center text-sm shadow-md">🏠</div>
            <span className="font-bold text-slate-700">Coloc&apos;AI</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-slate-500">
              Étape <span className="text-primary-600">{globalStep + 1}</span> sur {TOTAL_STEPS}
            </span>
            <div className="flex items-center gap-1 px-2 py-1 rounded-full bg-primary-50 text-primary-600 text-xs font-bold">
              <Sparkles size={10} />
              {Math.round(progress)}%
            </div>
          </div>
        </div>
        <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
          <motion.div
            className="progress-bar h-2.5"
            initial={{ width: 0 }}
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.4 }}
          />
        </div>
        <div className="flex justify-between mt-2 text-xs font-semibold">
          <span className={phase === 'profile' ? 'text-primary-600' : 'text-slate-400'}>👤 Profil</span>
          <span className={phase === 'questions' ? 'text-primary-600' : 'text-slate-400'}>🏠 Vie en coloc</span>
        </div>
      </div>

      {/* Card */}
      <div className="w-full max-w-lg">
        <AnimatePresence mode="wait" custom={direction}>

          {/* === PROFILE STEPS === */}
          {phase === 'profile' && (
            <motion.div
              key={`profile-${profileStep}`}
              custom={direction}
              initial={{ opacity: 0, x: direction * 60 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: direction * -60 }}
              transition={{ duration: 0.35, ease: [0.4, 0, 0.2, 1] }}
            >
              <div className="glass-card rounded-3xl p-8 mb-6">

                {/* STEP 0: Age */}
                {profileStep === 0 && (
                  <div className="text-center">
                    <motion.div
                      initial={{ scale: 0.5 }}
                      animate={{ scale: 1 }}
                      transition={{ delay: 0.1, type: 'spring', stiffness: 300 }}
                      className="text-5xl mb-4 inline-block"
                    >
                      <Calendar size={52} className="text-primary-500 mx-auto" />
                    </motion.div>
                    <h2 className="text-2xl font-bold text-slate-800 mb-2">Quel est ton âge ?</h2>
                    <p className="text-sm text-slate-500 mb-6">Ton profil sera visible par les autres colocataires</p>
                    <div className="relative max-w-xs mx-auto">
                      <input
                        type="number"
                        min={16}
                        max={99}
                        value={age}
                        onChange={e => setAge(e.target.value)}
                        placeholder="Ex: 24"
                        className="input-field text-center text-3xl font-black py-5 w-full"
                        autoFocus
                        onKeyDown={e => e.key === 'Enter' && handleProfileNext()}
                      />
                      <span className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 font-semibold text-lg">ans</span>
                    </div>
                  </div>
                )}

                {/* STEP 1: Photos */}
                {profileStep === 1 && (
                  <div>
                    <div className="text-center mb-6">
                      <motion.div
                        initial={{ scale: 0.5 }}
                        animate={{ scale: 1 }}
                        transition={{ delay: 0.1, type: 'spring', stiffness: 300 }}
                        className="inline-block mb-3"
                      >
                        <Camera size={52} className="text-primary-500 mx-auto" />
                      </motion.div>
                      <h2 className="text-2xl font-bold text-slate-800 mb-2">Tes photos</h2>
                      <p className="text-sm text-slate-500">Ajoute jusqu&apos;à 5 photos pour ton profil</p>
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

                    <p className="text-center text-xs text-slate-400 mt-3">
                      {photos.length}/5 photo{photos.length !== 1 ? 's' : ''} · La première sera ta photo principale
                    </p>
                  </div>
                )}

                {/* STEP 2: Bio */}
                {profileStep === 2 && (
                  <div>
                    <div className="text-center mb-6">
                      <motion.div
                        initial={{ scale: 0.5 }}
                        animate={{ scale: 1 }}
                        transition={{ delay: 0.1, type: 'spring', stiffness: 300 }}
                        className="inline-block mb-3"
                      >
                        <FileText size={52} className="text-primary-500 mx-auto" />
                      </motion.div>
                      <h2 className="text-2xl font-bold text-slate-800 mb-2">Ta bio</h2>
                      <p className="text-sm text-slate-500">Présente-toi en quelques mots à tes futurs colocataires</p>
                    </div>
                    <div className="relative">
                      <textarea
                        value={bio}
                        onChange={e => setBio(e.target.value)}
                        maxLength={300}
                        rows={5}
                        placeholder="Ex: Étudiant en master d'ingénierie, passionné de musique et de cuisine..."
                        className="input-field w-full resize-none leading-relaxed"
                        autoFocus
                      />
                      <div className="absolute bottom-3 right-3 text-xs text-slate-400 font-medium">
                        {bio.length}/300
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Profile navigation */}
              <div className="flex gap-3">
                {profileStep > 0 && (
                  <button
                    onClick={handleProfileBack}
                    className="btn-outline flex items-center gap-2 px-5 py-3.5"
                  >
                    <ChevronLeft size={18} />
                    Retour
                  </button>
                )}
                <motion.button
                  onClick={handleProfileNext}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.97 }}
                  className="btn-premium flex-1 py-4 flex items-center justify-center gap-2"
                >
                  {profileStep === 2 ? (
                    <>🏠 Configurer ma vie en coloc</>
                  ) : (
                    <>
                      Suivant
                      <ChevronRight size={18} />
                    </>
                  )}
                </motion.button>
              </div>
            </motion.div>
          )}

          {/* === QUESTION STEPS === */}
          {phase === 'questions' && (
            <motion.div
              key={`q-${current}`}
              custom={direction}
              initial={{ opacity: 0, x: direction * 60 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: direction * -60 }}
              transition={{ duration: 0.35, ease: [0.4, 0, 0.2, 1] }}
            >
              <div className="glass-card rounded-3xl p-8 mb-6">
                <div className="text-center mb-6">
                  <motion.div
                    initial={{ scale: 0.5 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: 0.1, type: 'spring', stiffness: 300 }}
                    className="text-5xl mb-4 inline-block"
                  >
                    {q.icon}
                  </motion.div>
                  <h2 className="text-2xl font-bold text-slate-800">{q.question}</h2>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {q.options.map((opt, i) => {
                    const isSelected = selected === opt.value
                    return (
                      <motion.button
                        key={opt.value}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.05 * i }}
                        onClick={() => handleSelect(opt.value)}
                        className={`relative p-4 rounded-2xl border-2 text-left transition-all duration-200
                          ${isSelected
                            ? 'border-primary-500 bg-primary-50 shadow-lg shadow-primary-100'
                            : 'border-slate-100 bg-white hover:border-primary-200 hover:shadow-md'
                          }`}
                      >
                        {isSelected && (
                          <motion.div
                            initial={{ scale: 0 }}
                            animate={{ scale: 1 }}
                            className="absolute top-3 right-3 w-5 h-5 rounded-full bg-primary-500 flex items-center justify-center"
                          >
                            <Check size={11} className="text-white" strokeWidth={3} />
                          </motion.div>
                        )}
                        <div className="font-bold text-slate-800 text-sm mb-0.5">{opt.label}</div>
                        <div className="text-xs text-slate-500 font-medium leading-tight">{opt.desc}</div>
                      </motion.button>
                    )
                  })}
                </div>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={handleBack}
                  className="btn-outline flex items-center gap-2 px-5 py-3.5"
                >
                  <ChevronLeft size={18} />
                  Retour
                </button>
                <motion.button
                  onClick={handleNext}
                  whileHover={{ scale: selected ? 1.02 : 1 }}
                  whileTap={{ scale: selected ? 0.97 : 1 }}
                  className={`btn-premium flex-1 py-4 flex items-center justify-center gap-2 ${!selected ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                  {isLast ? (
                    <>🚀 Trouver mes matches</>
                  ) : (
                    <>
                      Suivant
                      <ChevronRight size={18} />
                    </>
                  )}
                </motion.button>
              </div>
            </motion.div>
          )}

        </AnimatePresence>
      </div>
    </div>
  )
}
