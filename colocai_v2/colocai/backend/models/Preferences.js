import mongoose from 'mongoose'

/**
 * Collection : preferences
 * Stocke les préférences de colocation d'un utilisateur.
 *
 * Relation :
 *  - userId → User (1-1) : chaque User possède exactement une Preferences
 *
 * Champs (tous issus du quiz d'onboarding) :
 *  - schedule     : rythme de vie   (morning | normal | night | flexible)
 *  - smoking      : tabac            (no | outside | yes | cannabis)
 *  - cleanliness  : propreté         (extreme | clean | average)
 *  - animals      : animaux          (love | ok | have | no)
 *  - noise        : tolérance bruit  (silent | low | normal | party)
 *  - budget       : budget mensuel   (400-500 | 500-700 | 700-900 | 900+)
 *  - cooking      : cuisine          (chef | share | solo | never)
 *  - guests       : invités          (never | rarely | sometimes | often)
 *  - neighborhood : quartier         (quiet | center | trendy)
 *  - workStyle    : mode de travail  (student | remote | office | hybrid)
 *  - duration     : durée souhaitée  (3-6 | 6-12 | 12+)
 *  - priority     : priorité         (social | privacy | clean | budget)
 */
const preferencesSchema = new mongoose.Schema(
  {
    // ── Clé étrangère ────────────────────────────────────────────────────────
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,   // 1 seule ligne de préférences par utilisateur
      index: true,
    },

    // ── Préférences de vie ───────────────────────────────────────────────────
    schedule:     { type: String, default: '' },
    smoking:      { type: String, default: '' },
    cleanliness:  { type: String, default: '' },
    animals:      { type: String, default: '' },
    noise:        { type: String, default: '' },
    budget:       { type: String, default: '' },
    cooking:      { type: String, default: '' },
    guests:       { type: String, default: '' },
    neighborhood: { type: String, default: '' },
    workStyle:    { type: String, default: '' },
    duration:     { type: String, default: '' },
    priority:     { type: String, default: '' },
  },
  { timestamps: true }
)

export default mongoose.model('Preferences', preferencesSchema)
