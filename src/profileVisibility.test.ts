import { describe, expect, it } from 'vitest';
import { getVisibleProfile } from './profileVisibility';
import { translate } from './i18n';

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
      allergies: 'Frutos secos',
      dietaryPreferences: 'Vegetariana',
      salud: { peso: 60 },
      rutinas: ['Yoga'],
    });

    expect(profile).not.toHaveProperty('email');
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
      allergies: 'Frutos secos',
    });
  });

  describe('traducciones de visibilidad del perfil', () => {
    it('traduce las opciones y sus descripciones al inglés', () => {
      expect(translate('Visibilidad del perfil', 'en')).toBe('Profile visibility');
      expect(translate('Público', 'en')).toBe('Public');
      expect(translate('Privado', 'en')).toBe('Private');
      expect(translate('Otros usuarios pueden consultar tu perfil completo.', 'en'))
        .toBe('Other users can view your full profile.');
      expect(translate('Otros usuarios solo podrán ver información mínima.', 'en'))
        .toBe('Other users can only see limited information.');
    });

    it('mantiene los textos en español al seleccionar español', () => {
      expect(translate('Visibilidad del perfil', 'es')).toBe('Visibilidad del perfil');
      expect(translate('Público', 'es')).toBe('Público');
      expect(translate('Privado', 'es')).toBe('Privado');
    });
  });
});
