/**
 * Script : cleanDb.js
 * Supprime tous les utilisateurs de la base de données
 * SAUF le compte de Zakaria Sakhi (sakhizakaria020@gmail.com).
 *
 * Exécution : npm run db:clean  (depuis le dossier colocai_v2)
 *          ou : node backend/scripts/cleanDb.js
 */

import mongoose from 'mongoose'
import dotenv from 'dotenv'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'
import User from '../models/User.js'
import Preferences from '../models/Preferences.js'
import Like from '../models/Like.js'
import Match from '../models/Match.js'
import Message from '../models/Message.js'

dotenv.config({ path: join(dirname(fileURLToPath(import.meta.url)), '../../.env') })

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/colocai'
const KEEP_EMAIL = 'sakhizakaria020@gmail.com'

async function cleanDb() {
  try {
    await mongoose.connect(MONGO_URI)
    console.log('✅ MongoDB connecté :', MONGO_URI)

    // ── 1. Trouver le compte à conserver ────────────────────────────────────
    const keepUser = await User.findOne({ email: KEEP_EMAIL.toLowerCase() })
    if (!keepUser) {
      console.log(`⚠️  Le compte ${KEEP_EMAIL} n'existe pas encore dans la base.`)
      console.log('    Tous les utilisateurs seront supprimés.')
    } else {
      console.log(`🔒 Compte conservé : ${keepUser.name} (${keepUser.email}) — ID: ${keepUser._id}`)
    }

    const keepId = keepUser?._id

    // ── 2. Supprimer tous les Users sauf Zakaria ────────────────────────────
    const delUsers = await User.deleteMany(
      keepId ? { _id: { $ne: keepId } } : {}
    )
    console.log(`🗑️  ${delUsers.deletedCount} utilisateur(s) supprimé(s)`)

    // ── 3. Supprimer les Preferences des users supprimés ────────────────────
    const delPrefs = await Preferences.deleteMany(
      keepId ? { userId: { $ne: keepId } } : {}
    )
    console.log(`🗑️  ${delPrefs.deletedCount} préférence(s) supprimée(s)`)

    // ── 4. Supprimer les Likes impliquant les users supprimés ───────────────
    const delLikes = await Like.deleteMany(
      keepId
        ? { $or: [{ like: { $ne: keepId } }, { likedUser: { $ne: keepId } }] }
        : {}
    )
    console.log(`🗑️  ${delLikes.deletedCount} like(s) supprimé(s)`)

    // ── 5. Supprimer les Matches impliquant les users supprimés ─────────────
    const delMatches = await Match.deleteMany(
      keepId
        ? { $or: [{ user1: { $ne: keepId } }, { user2: { $ne: keepId } }] }
        : {}
    )
    console.log(`🗑️  ${delMatches.deletedCount} match(es) supprimé(s)`)

    // ── 6. Supprimer les Messages impliquant les users supprimés ────────────
    const delMessages = await Message.deleteMany(
      keepId
        ? { $or: [{ from: { $ne: keepId } }, { to: { $ne: keepId } }] }
        : {}
    )
    console.log(`🗑️  ${delMessages.deletedCount} message(s) supprimé(s)`)

    console.log('\n🎉 Nettoyage terminé avec succès !')
    if (keepUser) {
      console.log(`✅ Seul le compte de ${keepUser.name} (${keepUser.email}) a été conservé.`)
    }

  } catch (err) {
    console.error('❌ Erreur :', err.message)
    process.exit(1)
  } finally {
    await mongoose.disconnect()
    console.log('✅ Déconnecté de MongoDB')
    process.exit(0)
  }
}

cleanDb()
