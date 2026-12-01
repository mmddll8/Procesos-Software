import { describe, expect, it } from 'vitest';
import { getVisibleProfile } from './profileVisibility';

describe('getVisibleProfile', () => {
  const user = {
    id_user: 'ana.1234',
    nombre: 'Ana Gómez',
    email: 'ana@example.com',
    profileVisibility: 'public' as const,
    hasAllergies: true,
    allergies: 'Frutos secos',
    hasDietaryPreferences: true,
    dietaryPreferences: 'Vegetariana',
    salud: { peso: 60 },
    rutinas: ['Yoga'],
    eventos: ['Carrera'],
    comunidades: ['Runners'],
    password: 'secret',
    emailVerified: true,
  };

  it('incluye los datos del perfil público, pero no credenciales ni datos de cuenta internos', () => {
    const profile = getVisibleProfile(user);

    expect(profile).toMatchObject({
      id_user: 'ana.1234',
      nombre: 'Ana Gómez',
      email: 'ana@example.com',
      allergies: 'Frutos secos',
      dietaryPreferences: 'Vegetariana',
      salud: { peso: 60 },
      rutinas: ['Yoga'],
    });
    expect(profile).not.toHaveProperty('password');
    expect(profile).not.toHaveProperty('emailVerified');
  });

  it('devuelve solo la información mínima para un perfil privado', () => {
    const profile = getVisibleProfile({ ...user, profileVisibility: 'private' });

    expect(profile).toEqual({ id_user: 'ana.1234', nombre: 'Ana Gómez' });
  });

  it('mantiene públicos los perfiles existentes que aún no tienen un ajuste guardado', () => {
    expect(getVisibleProfile({
      id_user: 'ana.1234',
      nombre: 'Ana Gómez',
      email: 'ana@example.com',
      allergies: 'Frutos secos',
    })).toMatchObject({
      nombre: 'Ana Gómez',
      email: 'ana@example.com',
      allergies: 'Frutos secos',
    });
  });
});
