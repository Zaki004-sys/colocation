/**
 * Script : seed.js
 * Réinitialise toutes les collections de la base de données.
 * Les utilisateurs réels s'inscrivent via l'application.
 *
 * Exécution : npm run seed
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

// ─────────────────────────────────────────────────────────────────────────────
// Aucun utilisateur de test — les utilisateurs s'inscrivent via l'application.
// Pour ajouter des profils de test, ajoutez-les ici manuellement.
// ─────────────────────────────────────────────────────────────────────────────
const SEED_USERS = []

// ─────────────────────────────────────────────────────────────────────────────
async function seed() {
  try {
    await mongoose.connect(MONGO_URI)
    console.log('✅ MongoDB connecté :', MONGO_URI)

    // ── 1. Nettoyage complet de toutes les collections ───────────────────────
    const [delUsers, delPrefs, delLikes, delMatches, delMsgs] = await Promise.all([
      User.deleteMany({}),
      Preferences.deleteMany({}),
      Like.deleteMany({}),
      Match.deleteMany({}),
      Message.deleteMany({}),
    ])
    console.log(`🗑️  Suppression : ${delUsers.deletedCount} users | ${delPrefs.deletedCount} prefs | ${delLikes.deletedCount} likes | ${delMatches.deletedCount} matches | ${delMsgs.deletedCount} messages`)

    if (SEED_USERS.length === 0) {
      console.log('\nℹ️  Aucun utilisateur de test à créer.')
      console.log('   → Inscrivez-vous via l\'application sur http://localhost:5173/register')
    } else {
      // ── 2. Créer les utilisateurs ──────────────────────────────────────────
      const createdUsers = []
      for (const userData of SEED_USERS) {
        const { preferences, ...userFields } = userData
        const user = await User.create(userFields)
        createdUsers.push({ user, preferences })
        console.log(`✅  [User] ${user.name} (${user.email})`)
      }

      // ── 3. Créer les Preferences ───────────────────────────────────────────
      for (const { user, preferences } of createdUsers) {
        if (preferences) {
          await Preferences.create({ userId: user._id, ...preferences })
        }
      }

      console.log(`\n🎉 Seed terminé ! ${SEED_USERS.length} profil(s) créé(s).`)
    }

    console.log('\n🔗 MongoDB URI :', MONGO_URI)
    console.log('🌐 API         : http://localhost:3001/api')
    console.log('💻 Frontend    : http://localhost:5173\n')

  } catch (err) {
    console.error('❌ Erreur seed:', err.message)
    await mongoose.disconnect().catch(() => {})
    process.exit(1)
  }
  await mongoose.disconnect()
  console.log('✅ Déconnecté de MongoDB')
  process.exit(0)
}

seed()
