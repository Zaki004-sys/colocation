import { useState, useRef, useEffect, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { ArrowLeft, Send, Smile, Image, MoreVertical, Phone, Video } from 'lucide-react'
import toast from 'react-hot-toast'
import { getProfileById } from '../services/mockData'
import { messageService, isDemoToken } from '../services/api'
import type { Profile, Message } from '../types'

const SUGGESTED = [
  'Salut ! Tu cherches depuis longtemps ?',
  'Tu es disponible quand pour visiter ?',
  'Ton budget est flexible ?',
  'Tu as des animaux ?',
]

const DEMO_MESSAGES: Message[] = [
  { id: 1, from: 'them', text: "Salut ! J'ai vu ton profil, on semble super compatibles 😊", time: '14:20' },
  { id: 2, from: 'me', text: "Oui tout à fait ! J'ai adoré ton profil aussi 💜", time: '14:22' },
  { id: 3, from: 'them', text: 'Tu cherches depuis longtemps ?', time: '14:23' },
  { id: 4, from: 'me', text: "Environ 2 semaines. Et toi, tu es disponible à partir de quand ?", time: '14:25' },
  { id: 5, from: 'them', text: "Dès le mois prochain ! L'appart est super bien situé 🏠", time: '14:26' },
]

const isMongoId = (s: string | undefined): boolean => /^[a-f\d]{24}$/i.test(String(s || ''))

export default function Chat() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [profile, setProfile] = useState<Profile | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [typing, setTyping] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const bottomRef = useRef<HTMLDivElement>(null)

  const useLiveApi = !isDemoToken() && isMongoId(id)

  const loadThread = useCallback(async () => {
    setLoading(true)
    setLoadError(null)
    if (useLiveApi) {
      try {
        const data = await messageService.getThread(id!)
        setProfile(data.profile)
        setMessages(data.messages || [])
      } catch (e) {
        setLoadError((e as Error).message || 'Conversation indisponible')
        setProfile(null)
        setMessages([])
      } finally {
        setLoading(false)
      }
      return
    }

    const mockProfile = getProfileById(id ?? '') ?? null
    setProfile(mockProfile)
    setMessages(mockProfile ? DEMO_MESSAGES : [])
    setLoading(false)
  }, [id, useLiveApi])

  useEffect(() => {
    void loadThread()
  }, [loadThread])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const sendMessage = async (text: string) => {
    if (!text.trim() || !profile) return
    const trimmed = text.trim()

    if (useLiveApi) {
      try {
        const { message: m } = await messageService.sendMessage(id!, trimmed)
        setMessages((prev) => [...prev, m])
        setInput('')
      } catch (e) {
        toast.error((e as Error).message || 'Envoi impossible')
      }
      return
    }

    const msg: Message = {
      id: Date.now(),
      from: 'me',
      text: trimmed,
      time: new Date().toLocaleTimeString('fr', { hour: '2-digit', minute: '2-digit' }),
    }
    setMessages((m) => [...m, msg])
    setInput('')

    setTyping(true)
    setTimeout(() => {
      setTyping(false)
      const replies = [
        'Super, ça me convient 😊',
        'Parfait ! On pourrait se faire une visite cette semaine ?',
        "Génial ! Tu as d'autres questions ?",
        "Cool, j'ai hâte de te rencontrer 🤗",
        'Oui bien sûr ! Je suis disponible le week-end 📅',
      ]
      setMessages((m) => [
        ...m,
        {
          id: Date.now() + 1,
          from: 'them',
          text: replies[Math.floor(Math.random() * replies.length)],
          time: new Date().toLocaleTimeString('fr', { hour: '2-digit', minute: '2-digit' }),
        },
      ])
    }, 1500)
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      void sendMessage(input)
    }
  }

  if (loading) {
    return (
      <div className="page-bg min-h-screen flex items-center justify-center">
        <div className="w-10 h-10 border-2 border-primary-400/40 border-t-primary-500 rounded-full animate-spin" />
      </div>
    )
  }

  if (loadError || !profile) {
    return (
      <div className="page-bg min-h-screen flex items-center justify-center px-4">
        <div className="text-center max-w-sm">
          <div className="text-5xl mb-4">💬</div>
          <h2 className="text-xl font-bold text-slate-700 mb-2">
            {loadError || 'Conversation introuvable'}
          </h2>
          <p className="text-slate-500 text-sm mb-6">
            {useLiveApi
              ? 'Tu dois avoir matché avec cette personne (like mutuel) pour discuter.'
              : "Ce profil n'existe pas dans la démo."}
          </p>
          <button type="button" onClick={() => navigate('/messages')} className="btn-premium">
            Voir mes messages
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="page-bg min-h-screen flex flex-col pb-16 md:pb-0" style={{ height: '100dvh' }}>
      <div className="navbar sticky top-0 z-40">
        <div className="max-w-2xl mx-auto px-4 h-16 flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/messages')}
            className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 transition-colors"
          >
            <ArrowLeft size={20} />
          </button>

          <div
            role="button"
            tabIndex={0}
            onClick={() => navigate(`/profile/${profile.id}`)}
            onKeyDown={(e) => e.key === 'Enter' && navigate(`/profile/${profile.id}`)}
            className="flex items-center gap-3 flex-1 cursor-pointer group"
          >
            <div className="relative">
              <div className="w-10 h-10 rounded-full overflow-hidden border-2 border-primary-200 shadow">
                <img
                  src={profile.avatar}
                  alt={profile.name}
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = `https://api.dicebear.com/7.x/initials/svg?seed=${profile.name}`
                  }}
                />
              </div>
              <div className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-400 border-2 border-white" />
            </div>
            <div>
              <h2 className="font-bold text-slate-800 group-hover:text-primary-600 transition-colors">
                {profile.name}
              </h2>
              <p className="text-xs text-emerald-500 font-semibold">
                Match · {profile.score}% compatible
              </p>
            </div>
          </div>

          <div className="flex gap-1">
            <button type="button" className="p-2.5 rounded-xl text-slate-400 hover:text-primary-500 hover:bg-primary-50 transition-all">
              <Phone size={18} />
            </button>
            <button type="button" className="p-2.5 rounded-xl text-slate-400 hover:text-primary-500 hover:bg-primary-50 transition-all">
              <Video size={18} />
            </button>
            <button type="button" className="p-2.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-all">
              <MoreVertical size={18} />
            </button>
          </div>
        </div>
      </div>

      <div className="flex-1 max-w-2xl mx-auto w-full px-4 py-4 overflow-y-auto">
        <div className="flex items-center justify-center mb-6">
          <div className="bg-gradient-to-r from-primary-50 to-secondary-50 border border-primary-100 rounded-2xl px-4 py-2.5 text-center">
            <div className="text-lg mb-0.5">🎉</div>
            <p className="text-sm font-bold text-primary-700">
              Vous êtes compatibles à {profile.score}% !
            </p>
            <p className="text-xs text-slate-500 font-medium">Commencez à vous connaître</p>
          </div>
        </div>

        <div className="space-y-3">
          <AnimatePresence initial={false}>
            {(messages || []).map((msg) => (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className={`flex ${msg.from === 'me' ? 'justify-end' : 'justify-start'} gap-2`}
              >
                {msg.from === 'them' && (
                  <div className="w-8 h-8 rounded-full overflow-hidden flex-shrink-0 mt-auto border border-slate-100">
                    <img src={profile.avatar} alt="" className="w-full h-full object-cover" />
                  </div>
                )}
                <div className={`max-w-[75%] ${msg.from === 'me' ? 'items-end' : 'items-start'} flex flex-col`}>
                  <div
                    className={`px-4 py-2.5 rounded-2xl text-sm font-medium leading-relaxed
                    ${
                      msg.from === 'me'
                        ? 'bg-gradient-to-br from-primary-500 to-secondary-500 text-white rounded-br-sm'
                        : 'bg-white border border-slate-100 text-slate-700 shadow-sm rounded-bl-sm'
                    }`}
                  >
                    {msg.text}
                  </div>
                  <span className="text-[10px] text-slate-400 mt-1 px-1">{msg.time}</span>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>

          {typing && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex justify-start gap-2"
            >
              <div className="w-8 h-8 rounded-full overflow-hidden flex-shrink-0">
                <img src={profile.avatar} alt="" className="w-full h-full object-cover" />
              </div>
              <div className="px-4 py-3 bg-white border border-slate-100 rounded-2xl rounded-bl-sm shadow-sm">
                <div className="flex gap-1 items-center h-3">
                  {[0, 1, 2].map((i) => (
                    <motion.div
                      key={i}
                      className="w-2 h-2 rounded-full bg-slate-400"
                      animate={{ y: [0, -6, 0] }}
                      transition={{ duration: 0.6, repeat: Infinity, delay: i * 0.15 }}
                    />
                  ))}
                </div>
              </div>
            </motion.div>
          )}
        </div>
        <div ref={bottomRef} />
      </div>

      <div className="max-w-2xl mx-auto w-full px-4 mb-2">
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
          {SUGGESTED.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => void sendMessage(s)}
              className="whitespace-nowrap text-xs font-semibold px-3 py-1.5 rounded-full border border-primary-200 text-primary-600 bg-primary-50 hover:bg-primary-100 transition-colors flex-shrink-0"
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      <div className="max-w-2xl mx-auto w-full px-4 pb-4">
        <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-2xl p-2 shadow-sm">
          <button type="button" className="p-2 rounded-xl text-slate-400 hover:text-primary-500 transition-colors">
            <Smile size={20} />
          </button>
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={`Écrire à ${profile.name}...`}
            className="flex-1 bg-transparent text-slate-700 font-medium placeholder:text-slate-400 focus:outline-none text-sm"
          />
          <button type="button" className="p-2 rounded-xl text-slate-400 hover:text-primary-500 transition-colors">
            <Image size={20} />
          </button>
          <motion.button
            type="button"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => void sendMessage(input)}
            disabled={!input.trim()}
            className="p-2.5 rounded-xl bg-gradient-to-br from-primary-500 to-secondary-500 text-white shadow-md disabled:opacity-40 disabled:cursor-not-allowed transition-all"
          >
            <Send size={18} />
          </motion.button>
        </div>
      </div>
    </div>
  )
}
