/**
 * Script : crée ou met à jour un compte admin
 * Usage : node backend/scripts/createAdmin.js
 *
 * Variables d'environnement (optionnelles, sinon valeurs par défaut) :
 *   ADMIN_EMAIL    — email du compte admin  (défaut : admin@colocai.fr)
 *   ADMIN_PASSWORD — mot de passe           (défaut : Admin1234!)
 *   ADMIN_NAME     — nom affiché            (défaut : Administrateur)
 */
import dotenv from 'dotenv'
import mongoose from 'mongoose'
import path from 'path'
import { fileURLToPath } from 'url'

dotenv.config({ path: path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../.env') })

import User from '../models/User.js'

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/colocai'
const ADMIN_EMAIL    = process.env.ADMIN_EMAIL    || 'admin@colocai.fr'
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'Admin1234!'
const ADMIN_NAME     = process.env.ADMIN_NAME     || 'Administrateur'

async function main() {
  await mongoose.connect(MONGO_URI)
  console.log('✅ MongoDB connecté')

  const existing = await User.findOne({ email: ADMIN_EMAIL })

  if (existing) {
    existing.role = 'admin'
    existing.password = ADMIN_PASSWORD   // le pre-save hook re-hashera
    await existing.save()
    console.log(`✅ Compte admin mis à jour : ${ADMIN_EMAIL}`)
  } else {
    await User.create({
      name: ADMIN_NAME,
      email: ADMIN_EMAIL,
      password: ADMIN_PASSWORD,
      role: 'admin',
      verified: true,
      onboardingDone: true,
    })
    console.log(`✅ Compte admin créé : ${ADMIN_EMAIL}  /  mot de passe : ${ADMIN_PASSWORD}`)
  }

  await mongoose.disconnect()
  console.log('🔌 Déconnecté')
}

main().catch(err => {
  console.error('❌ Erreur :', err.message)
  process.exit(1)
})
