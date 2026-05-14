/**
 * Supprime tous les utilisateurs et tous les messages (MongoDB).
 * Usage : depuis le dossier colocai → npm run db:clear
 */
import path from 'path'
import { fileURLToPath } from 'url'
import mongoose from 'mongoose'
import dotenv from 'dotenv'
import User from '../models/User.js'
import Message from '../models/Message.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
dotenv.config({ path: path.resolve(__dirname, '../../.env') })
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/colocai'

async function main() {
  await mongoose.connect(MONGO_URI)
  const u = await User.deleteMany({})
  const m = await Message.deleteMany({})
  console.log(`✅ Supprimé ${u.deletedCount} utilisateur(s) et ${m.deletedCount} message(s).`)
  await mongoose.disconnect()
}

main().catch((e) => {
  console.error('❌', e.message)
  process.exit(1)
})
