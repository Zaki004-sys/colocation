import mongoose from 'mongoose'

/**
 * Collection : matches
 * Représente un match (compatibilité mutuelle) entre deux utilisateurs.
 *
 * Relations :
 *  - user1 → User (1) : premier utilisateur du match
 *  - user2 → User (1) : second  utilisateur du match
 *
 * Un match est créé automatiquement lorsque :
 *   user A like user B  ET  user B like user A  (likes mutuels)
 *
 * Le champ `mutual` est toujours true à la création
 * (un match non-mutuel n'a pas lieu d'être stocké ici — voir collection Like).
 */
const matchSchema = new mongoose.Schema(
  {
    // ── Clés étrangères ──────────────────────────────────────────────────────
    user1: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    user2: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },

    // ── Données du match ─────────────────────────────────────────────────────
    matchedAt: {
      type: Date,
      default: Date.now,
    },
    mutual: {
      type: Boolean,
      default: true,   // toujours true : seuls les likes mutuels créent un match
    },
  },
  { timestamps: true }
)

// Index pour retrouver rapidement les matchs d'un utilisateur
matchSchema.index({ user1: 1, user2: 1 }, { unique: true })
matchSchema.index({ user2: 1, user1: 1 })

/**
 * Méthode statique : retrouver les matchs d'un utilisateur (user1 OU user2)
 */
matchSchema.statics.findForUser = function (userId) {
  return this.find({
    $or: [{ user1: userId }, { user2: userId }],
    mutual: true,
  })
}

/**
 * Méthode statique : vérifier si deux utilisateurs ont un match mutuel
 */
matchSchema.statics.existsBetween = function (idA, idB) {
  return this.exists({
    $or: [
      { user1: idA, user2: idB },
      { user1: idB, user2: idA },
    ],
    mutual: true,
  })
}

export default mongoose.model('Match', matchSchema)
