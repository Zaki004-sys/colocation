import mongoose from 'mongoose'

/**
 * Collection : messages
 * Représente un message envoyé entre deux utilisateurs.
 *
 * Relations :
 *  - from → User (1)  : l'utilisateur qui envoie le message
 *  - to   → User (1)  : l'utilisateur qui reçoit le message
 *
 * Note : les messages ne sont autorisés qu'entre deux utilisateurs
 *        ayant un Match mutuel (vérifié dans la route POST /messages/with/:id).
 */
const messageSchema = new mongoose.Schema(
  {
    // ── Clés étrangères ──────────────────────────────────────────────────────
    from: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    to: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },

    // ── Contenu ──────────────────────────────────────────────────────────────
    text: {
      type: String,
      required: true,
      trim: true,
      maxlength: 4000,
    },

    // createdAt automatique via timestamps
  },
  { timestamps: true }
)

// Index composé pour accélérer la recherche d'une conversation entre deux users
messageSchema.index({ from: 1, to: 1, createdAt: -1 })
messageSchema.index({ to: 1, from: 1, createdAt: -1 })

export default mongoose.model('Message', messageSchema)
