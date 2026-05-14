import mongoose from 'mongoose'

/**
 * Collection : likes
 * Représente un "like" qu'un utilisateur a posé sur un autre profil.
 *
 * Relations :
 *  - like      → User (1) : l'utilisateur qui a liké
 *  - likedUser → User (1) : l'utilisateur qui a été liké
 *
 * Cycle de vie :
 *  1. User A swipe ❤️ sur User B  → création d'un Like { like: A, likedUser: B }
 *  2. Si un Like { like: B, likedUser: A } existe déjà
 *     → création d'un Match { user1: A, user2: B, mutual: true }
 */
const likeSchema = new mongoose.Schema(
  {
    // ── Clés étrangères ──────────────────────────────────────────────────────
    like: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    likedUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },

    // ── Date du like ─────────────────────────────────────────────────────────
    likedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
)

// Empêche un utilisateur de liker deux fois le même profil
likeSchema.index({ like: 1, likedUser: 1 }, { unique: true })

// Index pour rechercher rapidement "qui a liké cet utilisateur ?"
likeSchema.index({ likedUser: 1 })

/**
 * Méthode statique : vérifier si userA a déjà liké userB
 */
likeSchema.statics.hasLiked = function (userAId, userBId) {
  return this.exists({ like: userAId, likedUser: userBId })
}

export default mongoose.model('Like', likeSchema)
