/**
 * Liste des villes marocaines disponibles dans l'application Coloc'AI.
 * Utilisée dans l'inscription, le profil et les filtres du dashboard.
 */
export const MOROCCAN_CITIES = [
  'Casablanca',
  'Rabat',
  'Marrakech',
  'Fès',
  'Tanger',
  'Agadir',
  'Meknès',
  'Oujda',
  'Tétouan',
  'Essaouira',
  'El Jadida',
  'Nador',
  'Kénitra',
  'Safi',
  'Chefchaouen',
  'Béni Mellal',
  'Laâyoune',
  'Dakhla',
  'Ifrane',
  'Mohammédia',
] as const

export type MoroccanCity = typeof MOROCCAN_CITIES[number]
