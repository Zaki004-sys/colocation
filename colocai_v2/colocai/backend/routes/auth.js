import express from 'express'
import jwt from 'jsonwebtoken'
import mongoose from 'mongoose'
import User from '../models/User.js'
import { authJwt } from '../middleware/authJwt.js'

const router = express.Router()
const JWT_SECRET = process.env.JWT_SECRET || 'colocai_secret_change_in_production'

const generateToken = (userId) =>
  jwt.sign({ id: String(userId) }, JWT_SECRET, { expiresIn: '30d' })

/** MongoDB doit être prêt (readyState 1) sinon les requêtes échouent avec une 500 peu claire */
const requireDb = (res) => {
  if (mongoose.connection.readyState !== 1) {
    res.status(503).json({
      message:
        'Base de données indisponible. Démarrez MongoDB (local ou Docker), ou utilisez le mode démo depuis la page de connexion.',
      code: 'DB_UNAVAILABLE',
    })
    return false
  }
  return true
}

// POST /api/auth/register
router.post('/register', async (req, res) => {
  try {
    if (!requireDb(res)) return
    const { name, email, password } = req.body
    if (!name || !email || !password)
      return res.status(400).json({ message: 'Tous les champs sont requis' })
    if (password.length < 6)
      return res.status(400).json({ message: 'Le mot de passe doit faire au moins 6 caractères' })

    const normalizedEmail = String(email).trim().toLowerCase()
    const existing = await User.findOne({ email: normalizedEmail })
    if (existing)
      return res.status(409).json({ message: 'Cet email est déjà utilisé' })

    const user = await User.create({ name: String(name).trim(), email: normalizedEmail, password })
    const token = generateToken(user._id)

    res.status(201).json({
      token,
      user: { 
        id: user._id, name: user.name, email: user.email, role: user.role, onboardingDone: user.onboardingDone, targetCities: user.targetCities,
        avatar: user.avatar, photos: user.photos, city: user.city, bio: user.bio, job: user.job, budget: user.budget, age: user.age, verified: user.verified
      }
    })
  } catch (err) {
    console.error('Register error:', err)
    if (err.code === 11000) {
      return res.status(409).json({ message: 'Cet email est déjà utilisé' })
    }
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({
        message:
          'Base de données indisponible. Démarrez MongoDB ou utilisez le mode démo.',
        code: 'DB_UNAVAILABLE',
      })
    }
    res.status(500).json({ message: 'Erreur serveur' })
  }
})

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    if (!requireDb(res)) return
    const { email, password } = req.body
    if (!email || !password)
      return res.status(400).json({ message: 'Email et mot de passe requis' })

    const normalizedEmail = String(email).trim().toLowerCase()
    const user = await User.findOne({ email: normalizedEmail })
    if (!user)
      return res.status(401).json({ message: 'Email ou mot de passe incorrect' })

    const isValid = await user.comparePassword(password)
    if (!isValid)
      return res.status(401).json({ message: 'Email ou mot de passe incorrect' })

    const token = generateToken(user._id)

    // Enregistre la date de dernière connexion
    await User.findByIdAndUpdate(user._id, { lastLogin: new Date() })

    res.json({
      token,
      user: { 
        id: user._id, name: user.name, email: user.email, role: user.role, onboardingDone: user.onboardingDone, targetCities: user.targetCities,
        avatar: user.avatar, photos: user.photos, city: user.city, bio: user.bio, job: user.job, budget: user.budget, age: user.age, verified: user.verified
      }
    })
  } catch (err) {
    console.error('Login error:', err)
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({
        message:
          'Base de données indisponible. Démarrez MongoDB ou utilisez le mode démo.',
        code: 'DB_UNAVAILABLE',
      })
    }
    res.status(500).json({ message: 'Erreur serveur' })
  }
})

// GET /api/auth/me (protected)
router.get('/me', authJwt, async (req, res) => {
  try {
    if (!requireDb(res)) return
    const user = await User.findById(req.user.id)
    if (!user) return res.status(404).json({ message: 'Utilisateur introuvable' })

    res.json({ user })
  } catch {
    res.status(401).json({ message: 'Token invalide' })
  }
})

// PUT /api/auth/profile (protected) — update age, bio, avatar, photos
router.put('/profile', authJwt, async (req, res) => {
  try {
    if (!requireDb(res)) return
    const { age, bio, avatar, photos, city, job, budget, targetCities } = req.body
    const update = {}
    if (age !== undefined) update.age = age
    if (bio !== undefined) update.bio = String(bio).trim()
    if (avatar !== undefined) update.avatar = avatar
    if (photos !== undefined && Array.isArray(photos)) update.photos = photos
    if (city !== undefined) update.city = String(city).trim()
    if (targetCities !== undefined && Array.isArray(targetCities)) update.targetCities = targetCities
    if (job !== undefined) update.job = String(job).trim()
    if (budget !== undefined) update.budget = String(budget).trim()

    const user = await User.findByIdAndUpdate(req.user.id, { $set: update }, { new: true })
    if (!user) return res.status(404).json({ message: 'Utilisateur introuvable' })

    res.json({ user, message: 'Profil mis à jour' })
  } catch (err) {
    console.error('Profile update error:', err)
    res.status(500).json({ message: 'Erreur serveur' })
  }
})

export default router
