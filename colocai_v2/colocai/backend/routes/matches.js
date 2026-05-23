import express from 'express'
import mongoose from 'mongoose'
import User from '../models/User.js'
import Like from '../models/Like.js'
import Match from '../models/Match.js'
import Preferences from '../models/Preferences.js'
import { computeMatchScore } from '../utils/matchingAlgorithm.js'
import { normalizePreferencesPayload } from '../utils/onboardingMap.js'
import { toUserCard } from '../utils/userCard.js'
import { authJwt as auth } from '../middleware/authJwt.js'

const router = express.Router()

// ─── Helper : vérification de la connexion MongoDB ───────────────────────────
const requireDb = (res) => {
  if (mongoose.connection.readyState !== 1) {
    res.status(503).json({
      message: 'Base de données indisponible. Démarrez MongoDB.',
      code: 'DB_UNAVAILABLE',
    })
    return false
  }
  return true
}

// ─── Helper : récupérer les préférences d'un user ────────────────────────────
async function getPrefs(userId) {
  const prefs = await Preferences.findOne({ userId }).lean()
  return prefs || {}
}

// ─── Helper : récupérer les IDs des matchs d'un user ─────────────────────────
async function getMatchPartnerIds(userId) {
  const matches = await Match.find({
    $or: [{ user1: userId }, { user2: userId }],
    mutual: true,
  }).lean()

  return matches.map((m) =>
    String(m.user1) === String(userId) ? m.user2 : m.user1
  )
}

// ─── Helper : récupérer les IDs des profils likés par un user ────────────────
async function getLikedIds(userId) {
  const likes = await Like.find({ like: userId }).lean()
  return likes.map((l) => l.likedUser)
}

// ─── Helper : récupérer les IDs des profils passés (non-likés) ───────────────
// Note : les "pass" ne sont pas dans le diagramme en tant que collection
// On les stocke dans Like avec un champ `passed: true` pour différencier
async function getPassedIds(userId) {
  const passed = await Like.find({ like: userId, passed: true }).lean()
  return passed.map((l) => l.likedUser)
}

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/matches/mutual — matchs mutuels de l'utilisateur connecté
// ─────────────────────────────────────────────────────────────────────────────
router.get('/mutual', auth, async (req, res) => {
  try {
    if (!requireDb(res)) return

    const partnerIds = await getMatchPartnerIds(req.user.id)
    if (partnerIds.length === 0) return res.json({ matches: [] })

    const users = await User.find({ _id: { $in: partnerIds }, onboardingDone: true })
    const myPrefs = await getPrefs(req.user.id)

    const cards = users
      .map((user) => toUserCard(user, myPrefs, { hasMatch: true }))
      .sort((a, b) => b.score - a.score)

    res.json({ matches: cards })
  } catch (err) {
    console.error('Mutual matches error:', err)
    res.status(500).json({ message: 'Erreur serveur' })
  }
})

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/matches/user/:id — profil détaillé d'un autre utilisateur
// ─────────────────────────────────────────────────────────────────────────────
router.get('/user/:id', auth, async (req, res) => {
  try {
    if (!requireDb(res)) return

    if (String(req.params.id) === String(req.user.id)) {
      return res.status(400).json({ message: 'Profil personnel' })
    }

    const user = await User.findById(req.params.id)
    if (!user || !user.onboardingDone) {
      return res.status(404).json({ message: 'Profil introuvable' })
    }

    const myPrefs = await getPrefs(req.user.id)
    const theirPrefs = await getPrefs(req.params.id)
    const score = computeMatchScore(myPrefs, theirPrefs)
    const hasMatch = !!(await Match.existsBetween(req.user.id, req.params.id))

    res.json({ profile: toUserCard(user, myPrefs, { score, hasMatch, theirPrefs }) })
  } catch (err) {
    console.error('User profile error:', err)
    res.status(500).json({ message: 'Erreur serveur' })
  }
})

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/matches?mode=browse|swipe&city=Paris — liste des profils compatibles
// ─────────────────────────────────────────────────────────────────────────────
router.get('/', auth, async (req, res) => {
  try {
    if (!requireDb(res)) return

    const mode = req.query.mode === 'swipe' ? 'swipe' : 'browse'
    // Filtre optionnel par ville cible
    const cityFilter = req.query.city ? String(req.query.city).trim() : null

    const currentUser = await User.findById(req.user.id)
    if (!currentUser) return res.status(404).json({ message: 'Utilisateur introuvable' })

    // Requête de base : tous les autres users sauf soi-même
    const query = { _id: { $ne: req.user.id }, onboardingDone: true }

    // Si un filtre de ville est demandé, chercher dans targetCities (insensible à la casse)
    if (cityFilter) {
      query.targetCities = { $regex: new RegExp(`^${cityFilter}$`, 'i') }
    }

    let others = await User.find(query)

    // En mode swipe : exclure les profils déjà likés ou passés
    if (mode === 'swipe') {
      const likedIds = await getLikedIds(req.user.id)
      const excludeIds = likedIds.map(String)
      others = others.filter((u) => !excludeIds.includes(String(u._id)))
    }

    const myPrefs = await getPrefs(req.user.id)
    const matchPartnerIds = (await getMatchPartnerIds(req.user.id)).map(String)

    const cards = await Promise.all(
      others.map(async (user) => {
        const theirPrefs = await getPrefs(user._id)
        const score = computeMatchScore(myPrefs, theirPrefs)
        const hasMatch = matchPartnerIds.includes(String(user._id))
        
        return toUserCard(user, myPrefs, { score, hasMatch, theirPrefs })
      })
    )

    const filtered = cards
      .filter((c) => c.score >= 40)
      .sort((a, b) => b.score - a.score)

    res.json({ matches: filtered })
  } catch (err) {
    console.error('Matches error:', err)
    res.status(500).json({ message: 'Erreur serveur' })
  }
})

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/matches/like/:id — liker un profil
// ─────────────────────────────────────────────────────────────────────────────
router.post('/like/:id', auth, async (req, res) => {
  try {
    if (!requireDb(res)) return

    const targetId = req.params.id
    const meId = req.user.id

    if (String(targetId) === String(meId)) {
      return res.status(400).json({ message: 'Action invalide' })
    }

    const targetUser = await User.findById(targetId)
    if (!targetUser) return res.status(404).json({ message: 'Utilisateur introuvable' })

    // Créer le Like (upsert pour éviter les doublons)
    await Like.updateOne(
      { like: meId, likedUser: targetId },
      { $set: { like: meId, likedUser: targetId, likedAt: new Date(), passed: false } },
      { upsert: true }
    )

    // Vérifier si c'est un match mutuel (l'autre nous a aussi liké)
    const theyLikedUs = await Like.exists({ like: targetId, likedUser: meId, passed: { $ne: true } })
    let isMatch = false

    if (theyLikedUs) {
      // Créer le Match (upsert pour éviter les doublons)
      const existingMatch = await Match.existsBetween(meId, targetId)
      if (!existingMatch) {
        await Match.create({ user1: meId, user2: targetId, matchedAt: new Date(), mutual: true })
      }
      isMatch = true
    }

    res.json({ liked: true, match: isMatch })
  } catch (err) {
    console.error('Like error:', err)
    res.status(500).json({ message: 'Erreur serveur' })
  }
})

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/matches/pass/:id — passer un profil (swipe gauche)
// ─────────────────────────────────────────────────────────────────────────────
router.post('/pass/:id', auth, async (req, res) => {
  try {
    if (!requireDb(res)) return

    const pid = req.params.id
    if (String(pid) === String(req.user.id)) {
      return res.status(400).json({ message: 'Action invalide' })
    }

    // On stocke le "pass" comme un Like avec passed: true
    await Like.updateOne(
      { like: req.user.id, likedUser: pid },
      { $set: { like: req.user.id, likedUser: pid, likedAt: new Date(), passed: true } },
      { upsert: true }
    )

    res.json({ passed: true })
  } catch (err) {
    res.status(500).json({ message: 'Erreur serveur' })
  }
})

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/matches/preferences — sauvegarder les préférences (onboarding)
// ─────────────────────────────────────────────────────────────────────────────
router.post('/preferences', auth, async (req, res) => {
  try {
    if (!requireDb(res)) return

    const { age, bio, photos, avatar, preferences: rawPrefs, ...rest } = req.body
    const prefInput = rawPrefs != null ? { preferences: rawPrefs } : { preferences: rest }
    const preferences = normalizePreferencesPayload(prefInput)

    // Mettre à jour les préférences dans la collection Preferences (upsert)
    await Preferences.findOneAndUpdate(
      { userId: req.user.id },
      { $set: { userId: req.user.id, ...preferences } },
      { upsert: true, new: true }
    )

    // Mettre à jour les infos du profil dans User
    const userUpdate = { onboardingDone: true }
    if (age !== undefined) userUpdate.age = Number(age)
    if (bio !== undefined) userUpdate.bio = String(bio).trim()
    if (Array.isArray(photos)) userUpdate.photos = photos
    if (avatar !== undefined) userUpdate.avatar = String(avatar)

    await User.findByIdAndUpdate(req.user.id, { $set: userUpdate })

    res.json({ success: true })
  } catch (err) {
    console.error('Preferences save error:', err)
    res.status(500).json({ message: 'Erreur serveur' })
  }
})

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/matches/preferences — récupérer les préférences sauvegardées
// ─────────────────────────────────────────────────────────────────────────────
router.get('/preferences', auth, async (req, res) => {
  try {
    if (!requireDb(res)) return
    const prefs = await Preferences.findOne({ userId: req.user.id }).lean()
    if (!prefs) return res.json({ preferences: {} })

    // Reconvertir les champs en format question ID (1-12) pour le frontend
    const FIELD_TO_ID = {
      schedule: 1, smoking: 2, cleanliness: 3, animals: 4,
      noise: 5, budget: 6, cooking: 7, guests: 8,
      neighborhood: 9, workStyle: 10, duration: 11, priority: 12,
    }

    const answers = {}
    for (const [field, id] of Object.entries(FIELD_TO_ID)) {
      if (prefs[field]) answers[id] = prefs[field]
    }

    res.json({ preferences: answers })
  } catch (err) {
    console.error('Preferences fetch error:', err)
    res.status(500).json({ message: 'Erreur serveur' })
  }
})

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/matches/reset-deck — réafficher les profils passés
// ─────────────────────────────────────────────────────────────────────────────
router.post('/reset-deck', auth, async (req, res) => {
  try {
    if (!requireDb(res)) return
    // Supprimer uniquement les "pass" (liked: false), conserver les vrais likes
    await Like.deleteMany({ like: req.user.id, passed: true })
    res.json({ success: true })
  } catch (err) {
    res.status(500).json({ message: 'Erreur serveur' })
  }
})

export default router
