import express from 'express'
import mongoose from 'mongoose'
import User from '../models/User.js'
import Message from '../models/Message.js'
import Match from '../models/Match.js'
import Preferences from '../models/Preferences.js'
import { computeMatchScore } from '../utils/matchingAlgorithm.js'
import { toUserCard } from '../utils/userCard.js'
import { authJwt as auth } from '../middleware/authJwt.js'

const router = express.Router()

// ─── Helper : vérification de la connexion MongoDB ───────────────────────────
const requireDb = (res) => {
  if (mongoose.connection.readyState !== 1) {
    res.status(503).json({ message: 'Base de données indisponible.', code: 'DB_UNAVAILABLE' })
    return false
  }
  return true
}

// ─── Helper : récupérer les préférences d'un user ────────────────────────────
async function getPrefs(userId) {
  const prefs = await Preferences.findOne({ userId }).lean()
  return prefs || {}
}

// ─── Helper : vérifier qu'un match mutuel existe entre deux users ─────────────
async function assertMutualMatch(meId, otherId) {
  const match = await Match.existsBetween(meId, otherId)
  return !!match
}

// ─── Helper : formater une date pour l'affichage ─────────────────────────────
function formatTime(d) {
  if (!d) return ''
  const date = new Date(d)
  const now = new Date()
  const sameDay =
    date.getDate() === now.getDate() &&
    date.getMonth() === now.getMonth() &&
    date.getFullYear() === now.getFullYear()
  if (sameDay) return date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
  return date.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' })
}

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/messages/conversations — liste des matchs + dernier message
// ─────────────────────────────────────────────────────────────────────────────
router.get('/conversations', auth, async (req, res) => {
  try {
    if (!requireDb(res)) return

    // Retrouver tous les matchs mutuels de l'utilisateur
    const matches = await Match.find({
      $or: [{ user1: req.user.id }, { user2: req.user.id }],
      mutual: true,
    }).lean()

    if (matches.length === 0) return res.json({ conversations: [] })

    // Extraire les IDs des partenaires
    const partnerIds = matches.map((m) =>
      String(m.user1) === String(req.user.id) ? m.user2 : m.user1
    )

    const partners = await User.find({ _id: { $in: partnerIds } })
    const myPrefs = await getPrefs(req.user.id)
    const conversations = []

    for (const partner of partners) {
      // Dernier message échangé avec ce partenaire
      const last = await Message.findOne({
        $or: [
          { from: req.user.id, to: partner._id },
          { from: partner._id, to: req.user.id },
        ],
      })
        .sort({ createdAt: -1 })
        .lean()

      const card = toUserCard(partner, myPrefs, { hasMatch: true })
      conversations.push({
        ...card,
        _sortAt: last?.createdAt ? new Date(last.createdAt).getTime() : 0,
        lastMessage: last
          ? {
              text: last.text,
              time: formatTime(last.createdAt),
              unread: 0,
              fromMe: String(last.from) === String(req.user.id),
            }
          : null,
      })
    }

    // Trier par date du dernier message (plus récent en premier)
    conversations.sort((a, b) => b._sortAt - a._sortAt)
    for (const c of conversations) delete c._sortAt

    res.json({ conversations })
  } catch (err) {
    console.error('Conversations error:', err)
    res.status(500).json({ message: 'Erreur serveur' })
  }
})

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/messages/with/:userId — historique de conversation avec un match
// ─────────────────────────────────────────────────────────────────────────────
router.get('/with/:userId', auth, async (req, res) => {
  try {
    if (!requireDb(res)) return

    // Vérifier le match mutuel via la collection Match
    const isMatch = await assertMutualMatch(req.user.id, req.params.userId)
    if (!isMatch) {
      return res.status(403).json({ message: "Tu ne peux échanger des messages qu'avec un match." })
    }

    const other = await User.findById(req.params.userId)
    if (!other) return res.status(404).json({ message: 'Utilisateur introuvable' })

    // Récupérer tous les messages entre les deux utilisateurs
    const list = await Message.find({
      $or: [
        { from: req.user.id, to: other._id },
        { from: other._id, to: req.user.id },
      ],
    })
      .sort({ createdAt: 1 })
      .lean()

    const myPrefs = await getPrefs(req.user.id)
    const theirPrefs = await getPrefs(other._id)

    const profile = toUserCard(other, myPrefs, {
      score: computeMatchScore(myPrefs, theirPrefs),
      hasMatch: true,
    })

    const messages = list.map((m) => ({
      id: m._id.toString(),
      from: String(m.from) === String(req.user.id) ? 'me' : 'them',
      text: m.text,
      time: new Date(m.createdAt).toLocaleTimeString('fr-FR', {
        hour: '2-digit',
        minute: '2-digit',
      }),
    }))

    res.json({ profile, messages })
  } catch (err) {
    console.error('Messages list error:', err)
    res.status(500).json({ message: 'Erreur serveur' })
  }
})

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/messages/with/:userId — envoyer un message à un match
// ─────────────────────────────────────────────────────────────────────────────
router.post('/with/:userId', auth, async (req, res) => {
  try {
    if (!requireDb(res)) return

    // Vérifier le match mutuel via la collection Match
    const isMatch = await assertMutualMatch(req.user.id, req.params.userId)
    if (!isMatch) {
      return res.status(403).json({ message: "Tu ne peux échanger des messages qu'avec un match." })
    }

    const text = String(req.body?.text || '').trim()
    if (!text) return res.status(400).json({ message: 'Message vide' })

    const other = await User.findById(req.params.userId)
    if (!other) return res.status(404).json({ message: 'Utilisateur introuvable' })

    // Créer le message dans la collection Message
    const msg = await Message.create({
      from: req.user.id,
      to: other._id,
      text,
    })

    res.status(201).json({
      message: {
        id: msg._id.toString(),
        from: 'me',
        text: msg.text,
        time: new Date(msg.createdAt).toLocaleTimeString('fr-FR', {
          hour: '2-digit',
          minute: '2-digit',
        }),
      },
    })
  } catch (err) {
    console.error('Send message error:', err)
    res.status(500).json({ message: 'Erreur serveur' })
  }
})

export default router
