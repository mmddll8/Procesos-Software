export type ProfileVisibility = 'public' | 'private';

export interface ProfileRecord {
  id_user: string;
  nombre: string;
  email?: string;
  profileVisibility?: ProfileVisibility;
  hasAllergies?: boolean;
  allergies?: string;
  hasDietaryPreferences?: boolean;
  dietaryPreferences?: string;
  salud?: unknown;
  rutinas?: unknown;
  eventos?: unknown;
  comunidades?: unknown;
}

export interface PublicProfile {
  id_user: string;
  nombre: string;
  email?: string;
  hasAllergies?: boolean;
  allergies?: string;
  hasDietaryPreferences?: boolean;
  dietaryPreferences?: string;
  salud?: unknown;
  rutinas?: unknown;
  eventos?: unknown;
  comunidades?: unknown;
}

export type VisibleProfile = PublicProfile | Pick<PublicProfile, 'id_user' | 'nombre'>;

export function getVisibleProfile(user: ProfileRecord): VisibleProfile {
  if (user.profileVisibility === 'private') {
    return { id_user: user.id_user, nombre: user.nombre };
  }

  return {
    id_user: user.id_user,
    nombre: user.nombre,
    email: user.email,
    hasAllergies: user.hasAllergies,
    allergies: user.allergies,
    hasDietaryPreferences: user.hasDietaryPreferences,
    dietaryPreferences: user.dietaryPreferences,
    salud: user.salud,
    rutinas: user.rutinas,
    eventos: user.eventos,
    comunidades: user.comunidades,
  };
}
