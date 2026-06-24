/**
 * Coloc'AI Matching Algorithm
 * Weighted scoring: Lifestyle (40%) + Cleanliness (30%) + Budget (20%) + Social (10%)
 */

const WEIGHTS = {
  lifestyle: 0.40,
  cleanliness: 0.30,
  budget: 0.20,
  social: 0.10,
}

const BUDGET_RANGES = {
  '400-500': [400, 500],
  '500-700': [500, 700],
  '700-900': [700, 900],
  '900+': [900, Infinity],
}

function budgetOverlap(a, b) {
  const ra = BUDGET_RANGES[a] || [0, Infinity]
  const rb = BUDGET_RANGES[b] || [0, Infinity]
  const overlapStart = Math.max(ra[0], rb[0])
  const overlapEnd = Math.min(ra[1] === Infinity ? rb[1] * 2 : ra[1], rb[1] === Infinity ? ra[1] * 2 : rb[1])
  return overlapStart <= overlapEnd ? 100 : 0
}

function scoreLifestyle(a, b) {
  let score = 0
  let total = 0

  // Schedule compatibility
  if (a?.schedule && b?.schedule) {
    total += 30
    if (a.schedule === b.schedule) score += 30
    else if (a.schedule === 'flexible' || b.schedule === 'flexible') score += 20
  }

  // Work style
  if (a?.workStyle && b?.workStyle) {
    total += 20
    if (a.workStyle === b.workStyle) score += 20
    else if (a.workStyle === 'hybrid' || b.workStyle === 'hybrid') score += 10
  }

  // Smoking
  if (a?.smoking && b?.smoking) {
    total += 30
    if (a.smoking === b.smoking) score += 30
    else if (a.smoking === 'no' && b.smoking !== 'yes') score += 15
    else if (b.smoking === 'no' && a.smoking !== 'yes') score += 15
    else if (a.smoking === 'outside' || b.smoking === 'outside') score += 10
  }

  // Duration
  if (a?.duration && b?.duration) {
    total += 20
    if (a.duration === b.duration) score += 20
  }

  return total > 0 ? Math.round((score / total) * 100) : 70
}

function scoreCleanliness(a, b) {
  const levels = { extreme: 4, clean: 3, average: 2, messy: 1 }
  const la = levels[a?.cleanliness] || 2
  const lb = levels[b?.cleanliness] || 2
  const diff = Math.abs(la - lb)
  return diff === 0 ? 100 : diff === 1 ? 70 : diff === 2 ? 40 : 10
}

function scoreSocial(a, b) {
  const levels = { often: 4, sometimes: 3, rarely: 2, never: 1 }
  const la = levels[a?.guests] || 2
  const lb = levels[b?.guests] || 2
  const diff = Math.abs(la - lb)
  return diff === 0 ? 100 : diff === 1 ? 70 : 40
}

export function computeMatchScore(prefsA, prefsB) {
  if (!prefsA || !prefsB) return Math.floor(Math.random() * 30) + 60

  const lifestyle = scoreLifestyle(prefsA, prefsB)
  const cleanliness = scoreCleanliness(prefsA, prefsB)
  const budget = budgetOverlap(prefsA.budget, prefsB.budget)
  const social = scoreSocial(prefsA, prefsB)

  const total = Math.round(
    lifestyle * WEIGHTS.lifestyle +
    cleanliness * WEIGHTS.cleanliness +
    budget * WEIGHTS.budget +
    social * WEIGHTS.social
  )

  // Add small random variation (±5) for realism
  return Math.min(99, Math.max(50, total + Math.floor(Math.random() * 11) - 5))
}
