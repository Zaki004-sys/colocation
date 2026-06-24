import express from 'express'
import Report from '../models/Report.js'
import User from '../models/User.js'
import { authJwt } from '../middleware/authJwt.js'

const router = express.Router()

// ─── POST /api/reports ────────────────────────────────────────────────────────
// N'importe quel user connecté peut signaler quelqu'un
router.post('/', authJwt, async (req, res) => {
  try {
    const { reportedUserId, category, comment } = req.body

    if (!reportedUserId || !category || !comment) {
      return res.status(400).json({ message: 'reportedUserId, category et comment sont requis' })
    }
    if (comment.trim().length < 10) {
      return res.status(400).json({ message: 'Le commentaire doit faire au moins 10 caractères' })
    }

    // On ne peut pas se signaler soi-même
    if (String(reportedUserId) === String(req.user.id)) {
      return res.status(400).json({ message: 'Vous ne pouvez pas vous signaler vous-même' })
    }

    const reportedUser = await User.findById(reportedUserId)
    if (!reportedUser) {
      return res.status(404).json({ message: 'Utilisateur signalé introuvable' })
    }

    // Vérifier si un signalement "pending" existe déjà entre ces deux users
    const existing = await Report.findOne({
      reporter: req.user.id,
      reported: reportedUserId,
      status: 'pending',
    })
    if (existing) {
      return res.status(409).json({
        message: 'Vous avez déjà un signalement en cours contre cet utilisateur. L\'équipe va l\'examiner.',
      })
    }

    const report = await Report.create({
      reporter: req.user.id,
      reported: reportedUserId,
      category,
      comment: comment.trim(),
    })

    console.log(`🚨 Nouveau signalement : ${req.user.id} → ${reportedUserId} (${category})`)
    res.status(201).json({ message: 'Signalement envoyé. Notre équipe va l\'examiner sous 24h.', reportId: report._id })
  } catch (err) {
    console.error('Report create error:', err)
    res.status(500).json({ message: 'Erreur serveur' })
  }
})

export default router
