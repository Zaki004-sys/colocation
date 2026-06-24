import express from 'express'
import User from '../models/User.js'
import Report from '../models/Report.js'
import Match from '../models/Match.js'
import Message from '../models/Message.js'
import { requireAdmin } from '../middleware/requireAdmin.js'

const router = express.Router()

// Toutes les routes admin sont protégées par requireAdmin
router.use(requireAdmin)

// ─── GET /api/admin/users ──────────────────────────────────────────────────────
// Retourne la liste complète des utilisateurs (sans le mot de passe)
router.get('/users', async (_req, res) => {
  try {
    const users = await User.find({}).select('-password').sort({ createdAt: -1 })
    res.json({ users })
  } catch (err) {
    console.error('Admin getUsers error:', err)
    res.status(500).json({ message: 'Erreur serveur' })
  }
})

// ─── GET /api/admin/users/:id ─────────────────────────────────────────────────
// Retourne le détail complet d'un utilisateur
router.get('/users/:id', async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password')
    if (!user) return res.status(404).json({ message: 'Utilisateur introuvable' })
    res.json({ user })
  } catch (err) {
    console.error('Admin getUser error:', err)
    res.status(500).json({ message: 'Erreur serveur' })
  }
})

// ─── DELETE /api/admin/users/:id ──────────────────────────────────────────────
// Supprime un utilisateur (l'admin ne peut pas se supprimer lui-même)
router.delete('/users/:id', async (req, res) => {
  try {
    if (req.params.id === req.user.id) {
      return res.status(400).json({ message: "Vous ne pouvez pas supprimer votre propre compte" })
    }
    const user = await User.findByIdAndDelete(req.params.id)
    if (!user) return res.status(404).json({ message: 'Utilisateur introuvable' })
    res.json({ message: `Utilisateur "${user.name}" supprimé avec succès` })
  } catch (err) {
    console.error('Admin deleteUser error:', err)
    res.status(500).json({ message: 'Erreur serveur' })
  }
})

// ─── PUT /api/admin/users/:id/role ────────────────────────────────────────────
// Permet de promouvoir ou rétrograder un utilisateur
router.put('/users/:id/role', async (req, res) => {
  try {
    const { role } = req.body
    if (!['user', 'admin'].includes(role)) {
      return res.status(400).json({ message: 'Rôle invalide. Valeurs acceptées : user, admin' })
    }
    if (req.params.id === req.user.id) {
      return res.status(400).json({ message: 'Vous ne pouvez pas changer votre propre rôle' })
    }
    const user = await User.findByIdAndUpdate(req.params.id, { role }, { new: true }).select('-password')
    if (!user) return res.status(404).json({ message: 'Utilisateur introuvable' })
    res.json({ user, message: `Rôle mis à jour : ${role}` })
  } catch (err) {
    console.error('Admin updateRole error:', err)
    res.status(500).json({ message: 'Erreur serveur' })
  }
})

// ─── GET /api/admin/stats ──────────────────────────────────────────────────────
// Statistiques globales
router.get('/stats', async (_req, res) => {
  try {
    const total = await User.countDocuments()
    const verified = await User.countDocuments({ verified: true })
    const admins = await User.countDocuments({ role: 'admin' })
    const onboarded = await User.countDocuments({ onboardingDone: true })
    const recentWeek = await User.countDocuments({
      createdAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) }
    })
    const pendingReports = await Report.countDocuments({ status: 'pending' })
    res.json({ stats: { total, verified, admins, onboarded, recentWeek, pendingReports } })
  } catch (err) {
    console.error('Admin stats error:', err)
    res.status(500).json({ message: 'Erreur serveur' })
  }
})

// ─── GET /api/admin/reports ─────────────────────────────────────────────────────────────
// Liste tous les signalements avec les infos des users
router.get('/reports', async (_req, res) => {
  try {
    const reports = await Report.find({})
      .populate('reporter', 'name email avatar')
      .populate('reported', 'name email avatar')
      .sort({ createdAt: -1 })
    res.json({ reports })
  } catch (err) {
    console.error('Admin getReports error:', err)
    res.status(500).json({ message: 'Erreur serveur' })
  }
})

// ─── PUT /api/admin/reports/:id/status ───────────────────────────────────────────────────
// Change le statut d'un signalement
router.put('/reports/:id/status', async (req, res) => {
  try {
    const { status } = req.body
    if (!['pending', 'reviewed', 'dismissed'].includes(status)) {
      return res.status(400).json({ message: 'Statut invalide' })
    }
    const report = await Report.findByIdAndUpdate(req.params.id, { status }, { new: true })
      .populate('reporter', 'name email')
      .populate('reported', 'name email')
    if (!report) return res.status(404).json({ message: 'Signalement introuvable' })
    res.json({ report, message: 'Statut mis à jour' })
  } catch (err) {
    console.error('Admin updateReport error:', err)
    res.status(500).json({ message: 'Erreur serveur' })
  }
})

// ─── GET /api/admin/conversations ─────────────────────────────────────────────────────────────
// Liste toutes les conversations (matchs mutuels avec au moins 1 message)
router.get('/conversations', async (_req, res) => {
  try {
    const matches = await Match.find({ mutual: true }).lean()
    const conversations = []

    for (const match of matches) {
      const messagesCount = await Message.countDocuments({
        $or: [
          { from: match.user1, to: match.user2 },
          { from: match.user2, to: match.user1 }
        ]
      })

      if (messagesCount > 0) {
        const lastMessage = await Message.findOne({
          $or: [
            { from: match.user1, to: match.user2 },
            { from: match.user2, to: match.user1 }
          ]
        }).sort({ createdAt: -1 }).lean()

        const u1 = await User.findById(match.user1).select('name avatar email').lean()
        const u2 = await User.findById(match.user2).select('name avatar email').lean()

        if (u1 && u2) {
          conversations.push({
            user1: u1,
            user2: u2,
            messagesCount,
            lastMessage: lastMessage ? {
              text: lastMessage.text,
              createdAt: lastMessage.createdAt
            } : null,
            _sortAt: lastMessage ? new Date(lastMessage.createdAt).getTime() : 0
          })
        }
      }
    }

    conversations.sort((a, b) => b._sortAt - a._sortAt)
    for (const c of conversations) delete c._sortAt

    res.json({ conversations })
  } catch (err) {
    console.error('Admin getConversations error:', err)
    res.status(500).json({ message: 'Erreur serveur' })
  }
})

// ─── GET /api/admin/conversations/:id1/:id2 ──────────────────────────────────────────────────
// Historique des messages entre deux utilisateurs
router.get('/conversations/:id1/:id2', async (req, res) => {
  try {
    const { id1, id2 } = req.params
    const messages = await Message.find({
      $or: [
        { from: id1, to: id2 },
        { from: id2, to: id1 }
      ]
    })
    .sort({ createdAt: 1 })
    .populate('from', 'name avatar')
    .lean()

    res.json({ messages })
  } catch (err) {
    console.error('Admin getConversationMessages error:', err)
    res.status(500).json({ message: 'Erreur serveur' })
  }
})

export default router
