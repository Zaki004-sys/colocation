import { computeMatchScore } from './matchingAlgorithm.js'

const BUDGET_LABEL = {
  '400-500': '400–500€/mois',
  '500-700': '500–700€/mois',
  '700-900': '700–900€/mois',
  '900+': '900€+/mois',
}

function defaultAvatar(name) {
  const seed = encodeURIComponent(name || 'user')
  return `https://api.dicebear.com/7.x/avataaars/svg?seed=${seed}&backgroundColor=b6e3f4`
}

function prefsToTags(p) {
  if (!p) return []
  const tags = []
  const smoke = { no: '🚭 Non-fumeur', outside: '🏞️ Dehors', yes: '🚬 Fumeur', cannabis: '🌿 Occasionnel' }
  const sched = { morning: '☀️ Matinal', night: '🌙 Nocturne', flexible: '🔄 Flexible', normal: '⏰ Classique' }
  if (p.smoking && smoke[p.smoking]) tags.push(smoke[p.smoking])
  if (p.schedule && sched[p.schedule]) tags.push(sched[p.schedule])
  if (p.workStyle) tags.push(`💼 ${p.workStyle}`)
  if (p.cleanliness) tags.push(`🧹 ${p.cleanliness}`)
  return tags.slice(0, 5)
}

const LABEL = {
  cleanliness: { extreme: 'Maniaque', clean: 'Propre', average: 'Moyen', messy: 'Bordélique' },
  noise: { silent: 'Silence', low: 'Discret', normal: 'Normal', party: 'Festif' },
  smoking: { no: 'Non-fumeur', outside: 'Dehors seulement', yes: 'Fumeur', cannabis: 'Occasionnel' },
  animals: { love: "J'adore", ok: 'Ça va', no: 'Non', have: "J'en ai" },
  guests: { often: 'Souvent', sometimes: 'Parfois', rarely: 'Rarement', never: 'Jamais' },
  schedule: { morning: 'Matinal', night: 'Nocturne', flexible: 'Flexible', normal: 'Classique' },
  duration: { '1-3': '1–3 mois', '3-6': '3–6 mois', '6-12': '6–12 mois', '12+': 'Long terme' },
  cooking: { chef: 'Chef', share: 'Partage', solo: 'Solo', never: 'Livraison' },
}

function prefsToDetails(p) {
  if (!p) return {}
  const pick = (field) => {
    const v = p[field]
    if (!v) return ''
    return LABEL[field]?.[v] || String(v)
  }
  return {
    cleanliness: pick('cleanliness'),
    noise: pick('noise'),
    smoking: pick('smoking'),
    animals: pick('animals'),
    guests: pick('guests'),
    schedule: pick('schedule'),
    duration: pick('duration'),
    cooking: pick('cooking'),
  }
}

/** Carte profil pour le front (swipe, dashboard, chat header). */
export function toUserCard(userDoc, currentUserPrefs, { score: forcedScore, hasMatch = false, theirPrefs = null } = {}) {
  const u = userDoc.toJSON ? userDoc.toJSON() : { ...userDoc }
  const id = u._id?.toString?.() ?? String(u._id ?? u.id)
  const prefs = theirPrefs || u.preferences || {}
  const score =
    forcedScore != null
      ? Math.round(forcedScore)
      : computeMatchScore(currentUserPrefs, prefs)

  const budgetKey = prefs.budget || u.budget
  const budgetDisplay =
    typeof u.budget === 'string' && u.budget.includes('€')
      ? u.budget
      : BUDGET_LABEL[budgetKey] || (budgetKey ? `${budgetKey}€/mois` : '—')

  return {
    id,
    name: u.name || 'Anonyme',
    age: u.age ?? null,
    score,
    avatar: u.avatar || defaultAvatar(u.name),
    photos: Array.isArray(u.photos) && u.photos.length > 0 ? u.photos : [],
    city: u.city || '—',
    targetCities: u.targetCities || [],
    budget: budgetDisplay,
    job: u.job || '—',
    bio: u.bio || "Colocataire sur Coloc'AI — complète ton profil pour te démarquer.",
    tags: prefsToTags(prefs) || [],
    details: prefsToDetails(prefs) || {},
    hobbies: [],
    verified: !!u.verified,
    lastActive: 'Récemment',
    hasMatch,
    preferences: prefs,
  }
}
