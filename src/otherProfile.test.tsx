import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import { AuthProvider } from './context/AuthContext';

const users = [
  {
    id_user: 'usr_98234',
    nombre: 'Carlos Pérez',
    email: 'carlos@urjc.es',
    password: 'password123',
    hasAllergies: false,
    allergies: '',
    hasDietaryPreferences: false,
    dietaryPreferences: '',
  },
];

const profiles = {
  'ana.1234': {
    visibility: 'public',
    profile: {
      id_user: 'ana.1234',
      nombre: 'Ana Gómez',
      email: 'ana@urjc.es',
      hasAllergies: true,
      allergies: 'Frutos secos',
      hasDietaryPreferences: true,
      dietaryPreferences: 'Vegetariana',
      salud: { peso: 60 },
      rutinas: ['Yoga'],
      eventos: ['Carrera'],
      comunidades: ['Runners'],
    },
  },
  'luis.5678': {
    visibility: 'private',
    profile: {
      id_user: 'luis.5678',
      nombre: 'Luis Ruiz',
    },
  },
};

beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal(
    'fetch',
    vi.fn().mockImplementation((url: string) => {
      if (url.includes('/DB/users.json')) {
        return Promise.resolve({ ok: true, json: async () => users });
      }

      if (url.includes('/api/users/profile?')) {
        const idUser = new URL(url, 'http://localhost').searchParams.get('id_user');
        const profile = idUser ? profiles[idUser as keyof typeof profiles] : undefined;
        return Promise.resolve(profile
          ? { ok: true, json: async () => profile }
          : { ok: false, json: async () => ({ error: 'No existe ninguna cuenta con ese identificador.' }) });
      }

      return Promise.resolve({ ok: true, json: async () => ({ success: true }) });
    }),
  );
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

async function openProfileSearch() {
  const user = userEvent.setup();
  render(
    <AuthProvider>
      <App />
    </AuthProvider>,
  );

  await user.type(await screen.findByPlaceholderText('Email'), 'carlos@urjc.es');
  await user.type(screen.getByPlaceholderText('Contraseña'), 'password123');
  await user.click(screen.getByRole('button', { name: 'Entrar' }));
  await screen.findByText(/¡Sesión iniciada!/i);
  await user.click(screen.getByRole('button', { name: /Mi cuenta/i }));
  await user.click(screen.getByRole('button', { name: 'Ver otro perfil' }));

  return user;
}

describe('Vista de perfiles ajenos', () => {
  it('muestra la información completa disponible de un perfil público', async () => {
    const user = await openProfileSearch();

    await user.type(screen.getByRole('textbox', { name: 'ID del usuario' }), 'ana.1234');
    await user.click(screen.getByRole('button', { name: /Buscar perfil/ }));

    const profile = await screen.findByRole('region', { name: 'Perfil consultado' });
    expect(profile).toHaveTextContent('Ana Gómez');
    expect(profile).toHaveTextContent('Frutos secos');
    expect(profile).toHaveTextContent('60');
    expect(profile).toHaveTextContent('Yoga');
    expect(profile).toHaveTextContent('Runners');
    expect(profile).not.toHaveTextContent('ana@urjc.es');
  });

  it('solo muestra la información mínima de un perfil privado', async () => {
    const user = await openProfileSearch();

    await user.type(screen.getByRole('textbox', { name: 'ID del usuario' }), 'luis.5678');
    await user.click(screen.getByRole('button', { name: /Buscar perfil/ }));

    const profile = await screen.findByRole('region', { name: 'Perfil consultado' });
    expect(profile).toHaveTextContent('Luis Ruiz');
    expect(profile).toHaveTextContent('Este perfil es privado');
    expect(profile).not.toHaveTextContent('Email');
    expect(profile).not.toHaveTextContent('Datos de salud');
  });
});
