/**
 * Les réponses onboarding utilisent les clés 1..12 (id question).
 * On les mappe vers le schéma preferences attendu par l'algo de matching.
 */
export function mapOnboardingToPreferences(raw) {
  if (!raw || typeof raw !== 'object') return {}
  const v = (k) => raw[String(k)] ?? raw[k]

  const prefs = {
    schedule: v(1),
    smoking: v(2),
    cleanliness: v(3),
    animals: v(4),
    noise: v(5),
    budget: v(6),
    cooking: v(7),
    guests: v(8),
    neighborhood: v(9),
    workStyle: v(10),
    duration: v(11),
    priority: v(12),
  }

  return Object.fromEntries(Object.entries(prefs).filter(([, val]) => val != null && val !== ''))
}

/** Si le client envoie déjà les bons champs (schedule, smoking…), on les garde. */
export function normalizePreferencesPayload(body) {
  const { preferences } = body
  if (!preferences || typeof preferences !== 'object') return {}

  const sampleKeys = ['schedule', 'smoking', 'cleanliness', 'budget', 'guests']
  const looksStructured = sampleKeys.some((k) => preferences[k] != null)

  if (looksStructured) {
    return Object.fromEntries(
      Object.entries(preferences).filter(([, val]) => val != null && val !== '')
    )
  }

  return mapOnboardingToPreferences(preferences)
}
