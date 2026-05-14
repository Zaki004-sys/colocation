import type { User } from '../types'

/** Lit colocai_user sans faire planter l'app si le JSON est invalide. */
export function getStoredUser(): Partial<User> {
  try {
    const raw = localStorage.getItem('colocai_user')
    if (raw == null || raw === '' || raw === 'undefined') return {}
    return JSON.parse(raw) as Partial<User>
  } catch {
    return {}
  }
}
