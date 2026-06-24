import mongoose from 'mongoose'
import dotenv from 'dotenv'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'
import User from '../models/User.js'
import Preferences from '../models/Preferences.js'

dotenv.config({ path: join(dirname(fileURLToPath(import.meta.url)), '../../.env') })

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/colocai'

async function createAccount() {
  try {
    await mongoose.connect(MONGO_URI)
    console.log('✅ MongoDB connecté')

    const email = 'sakhizakaria020@gmail.com'
    const password = 'Zz123456'

    let user = await User.findOne({ email: email.toLowerCase() })

    if (user) {
      // Si l'utilisateur existe déjà, on met juste à jour son mot de passe
      user.password = password
      user.name = 'Zakaria Sakhi'
      await user.save()
      console.log('✅ Mot de passe mis à jour pour le compte existant.')
    } else {
      // Création du compte
      user = await User.create({
        name: 'Zakaria Sakhi',
        email: email.toLowerCase(),
        password: password,
        age: 24,
        city: 'Paris',
        bio: 'Développeur passionné.',
        onboardingDone: true
      })
      
      // Création des préférences de base
      await Preferences.create({
        userId: user._id,
        schedule: 'normal',
        smoking: 'no',
        cleanliness: 'clean',
        animals: 'ok',
        noise: 'normal',
        budget: '500-700',
        cooking: 'share',
        guests: 'sometimes',
        neighborhood: 'center',
        workStyle: 'hybrid',
        duration: '12+',
        priority: 'social'
      })
      console.log('✅ Compte créé avec succès !')
    }

    console.log(`\nVous pouvez maintenant vous connecter avec :`)
    console.log(`📧 ${email}`)
    console.log(`🔑 ${password}`)

  } catch (err) {
    console.error('❌ Erreur:', err.message)
  } finally {
    await mongoose.disconnect()
    process.exit(0)
  }
}

createAccount()
