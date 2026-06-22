import mongoose from 'mongoose'

/**
 * Collection : reports
 * Un signalement envoyé par un user contre un autre.
 */
const reportSchema = new mongoose.Schema(
  {
    reporter: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    reported: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    category: {
      type: String,
      required: true,
      enum: ['Harcèlement', 'Spam', 'Faux profil', 'Arnaque', 'Contenu inapproprié', 'Autre'],
    },
    comment: { type: String, required: true, minlength: 10, trim: true },
    status: {
      type: String,
      enum: ['pending', 'reviewed', 'dismissed'],
      default: 'pending',
    },
  },
  { timestamps: true }
)

// Un user ne peut pas signaler plusieurs fois la même personne avec le même statut "pending"
reportSchema.index({ reporter: 1, reported: 1, status: 1 })

export default mongoose.model('Report', reportSchema)
