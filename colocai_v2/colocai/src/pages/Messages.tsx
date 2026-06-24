import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { MessageCircle, Search, ArrowRight } from 'lucide-react'
import toast from 'react-hot-toast'
import Navbar from '../components/Navbar'
import { getMatchedProfiles, MOCK_PROFILES } from '../services/mockData'
import { messageService, isDemoToken } from '../services/api'
import type { Conversation, Profile } from '../types'

const DEMO_LAST_MESSAGES: Record<string, { text: string; time: string; unread: number }> = {
  '2': { text: "Dès le mois prochain ! L'appart est super bien situé 🏠", time: '14:26', unread: 1 },
  '4': { text: 'Ok parfait, on se retrouve quand tu veux 🍳', time: 'Hier', unread: 0 },
  '7': { text: "Salut ! J'ai vu ton profil, on semble super compatibles 😊", time: 'Lundi', unread: 2 },
}

export default function Messages() {
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [apiConversations, setApiConversations] = useState<Conversation[] | null>(null)
  const [loading, setLoading] = useState(!isDemoToken())

  useEffect(() => {
    if (isDemoToken()) {
      setApiConversations(null)
      setLoading(false)
      return
    }
    let cancelled = false
    async function load() {
      try {
        const { conversations } = await messageService.getConversations()
        if (!cancelled) setApiConversations(conversations || [])
      } catch (e) {
        if (!cancelled) {
          toast.error((e as Error).message || 'Impossible de charger les conversations')
          setApiConversations([])
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    void load()
    return () => { cancelled = true }
  }, [])

  const demoMatched = getMatchedProfiles()
  const allWithMessages = MOCK_PROFILES.filter((p) => DEMO_LAST_MESSAGES[p.id])

  const demoConversations = allWithMessages
    .map((p) => ({
      ...p,
      lastMessage: DEMO_LAST_MESSAGES[p.id],
    }))
    .filter(
      (p) =>
        p.name.toLowerCase().includes(search.toLowerCase()) ||
        p.city.toLowerCase().includes(search.toLowerCase())
    )

  const liveConversations = (apiConversations || [])
    .map((c) => ({
      ...c,
      lastMessage: c.lastMessage || {
        text: 'Envoyez votre premier message 👋',
        time: '—',
        unread: 0,
      },
    }))
    .filter(
      (p) =>
        p.name.toLowerCase().includes(search.toLowerCase()) ||
        (p.city || '').toLowerCase().includes(search.toLowerCase())
    )

  const conversations = isDemoToken() ? demoConversations : liveConversations

  const totalUnread = conversations.reduce((sum, c) => sum + (c.lastMessage?.unread || 0), 0)

  const newMatches: Profile[] = isDemoToken()
    ? demoMatched.filter((p) => !DEMO_LAST_MESSAGES[p.id])
    : (apiConversations || []).filter((c) => !c.lastMessage)

  if (loading) {
    return (
      <div className="page-bg min-h-screen pb-24 md:pb-8 flex items-center justify-center">
        <Navbar />
        <div className="w-10 h-10 border-2 border-primary-400/40 border-t-primary-500 rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <div className="page-bg min-h-screen pb-24 md:pb-8">
      <Navbar />

      <div className="max-w-2xl mx-auto px-4 py-8">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6"
        >
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-slate-800 flex items-center gap-2">
                Messages
                {totalUnread > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-secondary-500 text-white text-sm font-black">
                    {totalUnread}
                  </span>
                )}
              </h1>
              <p className="text-slate-500 mt-1 font-medium">
                {conversations.length} conversation{conversations.length > 1 ? 's' : ''} · matches uniquement
              </p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-primary-500 to-secondary-500 flex items-center justify-center text-xl shadow-lg shadow-primary-300/50">
              💬
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="relative mb-6"
        >
          <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Rechercher une conversation..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input-field pl-11 py-3"
          />
        </motion.div>

        {!search && newMatches.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="mb-6"
          >
            <h2 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-3">
              Nouveaux matches 🔥
            </h2>
            <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide">
              {newMatches.map((profile, i) => (
                <motion.button
                  key={profile.id}
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: i * 0.1 }}
                  onClick={() => navigate(`/chat/${profile.id}`)}
                  className="flex flex-col items-center gap-1.5 flex-shrink-0 group"
                >
                  <div className="relative">
                    <div className="w-16 h-16 rounded-2xl overflow-hidden border-2 border-primary-300 group-hover:border-primary-500 transition-colors shadow-md">
                      <img
                        src={profile.avatar}
                        alt={profile.name}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = `https://api.dicebear.com/7.x/initials/svg?seed=${profile.name}`
                        }}
                      />
                    </div>
                    <div className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-secondary-500 border-2 border-white flex items-center justify-center">
                      <span className="text-[8px] text-white font-black">💜</span>
                    </div>
                  </div>
                  <span className="text-xs font-semibold text-slate-600">{profile.name}</span>
                </motion.button>
              ))}
            </div>
          </motion.div>
        )}

        <div className="space-y-2">
          {conversations.length === 0 ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center py-16"
            >
              <div className="text-5xl mb-4">💬</div>
              <h3 className="text-xl font-bold text-slate-700 mb-2">
                {search ? 'Aucune conversation trouvée' : 'Pas encore de messages'}
              </h3>
              <p className="text-slate-500 mb-6">
                {search
                  ? 'Essaie une autre recherche'
                  : "Quand deux colocs se likent mutuellement, le chat s'ouvre ici."}
              </p>
              {!search && (
                <button type="button" onClick={() => navigate('/swipe')} className="btn-premium flex items-center gap-2 mx-auto">
                  🔥 Aller swiper
                </button>
              )}
            </motion.div>
          ) : (
            conversations.map((conv, i) => (
              <motion.button
                key={conv.id}
                type="button"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.08 }}
                onClick={() => navigate(`/chat/${conv.id}`)}
                className="w-full glass-card rounded-2xl p-4 flex items-center gap-3 hover:shadow-lg hover:scale-[1.01] transition-all duration-200 text-left"
              >
                <div className="relative flex-shrink-0">
                  <div className="w-14 h-14 rounded-2xl overflow-hidden border-2 border-slate-100">
                    <img
                      src={conv.avatar}
                      alt={conv.name}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = `https://api.dicebear.com/7.x/initials/svg?seed=${conv.name}`
                      }}
                    />
                  </div>
                  <div className="absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full bg-emerald-400 border-2 border-white" />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-0.5">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-800">{conv.name}</span>
                      <span className="text-xs font-semibold text-primary-600 bg-primary-50 px-1.5 py-0.5 rounded-full">
                        {conv.score}%
                      </span>
                    </div>
                    <span className="text-xs text-slate-400 font-medium flex-shrink-0">
                      {conv.lastMessage.time}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <p className="text-sm text-slate-500 font-medium truncate pr-2">
                      {conv.lastMessage.text}
                    </p>
                    {conv.lastMessage.unread > 0 && (
                      <span className="flex-shrink-0 w-5 h-5 rounded-full bg-primary-500 text-white text-[10px] font-black flex items-center justify-center">
                        {conv.lastMessage.unread}
                      </span>
                    )}
                  </div>
                </div>

                <ArrowRight size={16} className="text-slate-300 flex-shrink-0" />
              </motion.button>
            ))
          )}
        </div>

        {conversations.length > 0 && !search && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
            className="mt-6 p-4 rounded-2xl bg-gradient-to-r from-primary-50 to-secondary-50 border border-primary-100 flex items-center justify-between"
          >
            <div>
              <p className="font-bold text-slate-700 text-sm">Trouve plus de colocataires</p>
              <p className="text-xs text-slate-500">Continue à swiper pour plus de matches !</p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/swipe')}
              className="flex items-center gap-1 px-3 py-2 rounded-xl bg-primary-500 text-white font-bold text-sm hover:bg-primary-600 transition-colors"
            >
              <MessageCircle size={14} />
              Swiper
            </button>
          </motion.div>
        )}
      </div>
    </div>
  )
}
