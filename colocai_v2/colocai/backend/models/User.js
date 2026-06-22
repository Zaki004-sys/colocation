import mongoose from 'mongoose'
import bcrypt from 'bcryptjs'

/**
 * Collection : users
 * Représente un utilisateur de l'application Coloc'AI.
 *
 * Relations (gérées dans des collections séparées) :
 *  - possède     → Preferences  (1-1, via userId dans Preferences)
 *  - envoie      → Message      (1-*, via from dans Message)
 *  - reçoit      → Message      (1-*, via to   dans Message)
 *  - user1/user2 → Match        (1-*, via user1 ou user2 dans Match)
 *  - like        → Like         (1-*, via like dans Like)
 */
const userSchema = new mongoose.Schema(
  {
    // ── Informations de base ────────────────────────────────────────────────
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, minlength: 6 },

    // ── Profil public ───────────────────────────────────────────────────────
    avatar: { type: String, default: '' },
    photos: { type: [String], default: [] },
    city: { type: String, default: '' },
    targetCities: { type: [String], default: [] },
    bio: { type: String, default: '' },
    job: { type: String, default: '' },
    budget: { type: String, default: '' },
    age: { type: Number },

    // ── Statut ──────────────────────────────────────────────────────────────
    verified: { type: Boolean, default: false },
    onboardingDone: { type: Boolean, default: false },
    role: { type: String, enum: ['user', 'admin'], default: 'user' },
    lastLogin: { type: Date, default: null },

    // timestamps: createdAt + updatedAt automatiques
  },
  { timestamps: true }
)

// ── Middleware : hash du mot de passe avant sauvegarde ──────────────────────
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next()
  const salt = await bcrypt.genSalt(10)
  this.password = await bcrypt.hash(this.password, salt)
  next()
})

// ── Méthode : vérification du mot de passe ──────────────────────────────────
userSchema.methods.comparePassword = async function (plain) {
  return bcrypt.compare(plain, this.password)
}

// ── Méthode : retrait du mot de passe dans les réponses JSON ────────────────
userSchema.methods.toJSON = function () {
  const obj = this.toObject()
  delete obj.password
  return obj
}

export default mongoose.model('User', userSchema)
