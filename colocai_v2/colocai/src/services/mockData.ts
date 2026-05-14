import type { Profile } from '../types'

// ─────────────────────────────────────────────────────────────────────────────
// Les profils sont chargés dynamiquement depuis l'API.
// Ce fichier ne contient plus de données hardcodées.
// ─────────────────────────────────────────────────────────────────────────────

export const MOCK_PROFILES: Profile[] = []

export const getProfileById = (id: string): Profile | undefined =>
  MOCK_PROFILES.find(p => p.id === id)

export const getMatchedProfiles = (): Profile[] =>
  MOCK_PROFILES.filter(p => p.hasMatch)
