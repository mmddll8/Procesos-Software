import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import { AuthProvider } from './context/AuthContext';

const validCredentials = {
  email: 'carlos@urjc.es',
  password: 'password123',
};

const users = [
  {
    id_user: 'usr_98234',
    nombre: 'Carlos Pérez',
    email: validCredentials.email,
    password: validCredentials.password,
    hasAllergies: false,
    allergies: '',
    hasDietaryPreferences: false,
    dietaryPreferences: '',
  },
];

function mockApiRequests() {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockImplementation((url: string, options?: RequestInit) => {
      if (url.includes('/DB/users.json')) {
        return Promise.resolve({ ok: true, json: async () => users });
      }

      if (url.includes('/api/users') && options?.method === 'DELETE') {
        const { password } = JSON.parse(options.body as string) as { id_user: string; password: string };
        if (password === validCredentials.password) {
          return Promise.resolve({ ok: true, status: 200, json: async () => ({ success: true }) });
        }
        return Promise.resolve({
          ok: false,
          status: 401,
          json: async () => ({ error: 'La contraseña no es correcta.' }),
        });
      }

      return Promise.resolve({ ok: true, json: async () => ({}) });
    }),
  );
}

async function login(user: ReturnType<typeof userEvent.setup>) {
  await user.type(await screen.findByPlaceholderText('Email'), validCredentials.email);
  await user.type(screen.getByPlaceholderText('Contraseña'), validCredentials.password);
  await user.click(screen.getByRole('button', { name: 'Entrar' }));
  await screen.findByText(/¡Sesión iniciada!/i);
}

async function deleteAccountFromProfile(password: string) {
  const user = userEvent.setup();
  render(
    <AuthProvider>
      <App />
    </AuthProvider>,
  );
  await login(user);

  await user.click(screen.getByRole('button', { name: /Mi cuenta/i }));
  await user.click(screen.getByRole('button', { name: 'Mi perfil' }));
  await user.click(screen.getByRole('button', { name: 'Eliminar cuenta' }));

  const dialog = screen.getByRole('dialog', { name: 'Eliminar cuenta' });
  await user.type(within(dialog).getByLabelText(/contraseña/i), password);
  await user.click(within(dialog).getByRole('button', { name: 'Eliminar definitivamente' }));
  return user;
}

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState({}, '', '/');
  mockApiRequests();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('Cerrar sesión e invalidar credenciales tras eliminar la cuenta (SCRUM-96)', () => {
  it('GIVEN sesión iniciada, WHEN la cuenta se elimina con éxito, THEN la sesión guardada en el navegador se borra enseguida', async () => {
    await deleteAccountFromProfile(validCredentials.password);

    expect(await screen.findByText(/se han eliminado correctamente/i)).toBeInTheDocument();
    expect(localStorage.getItem('hl_session')).toBeNull();
    expect(localStorage.getItem('hl_user_id')).toBeNull();
  });

  it('GIVEN la cuenta eliminada, WHEN se recarga la aplicación sin pulsar "Aceptar", THEN no se restaura la sesión y se muestra el login', async () => {
    await deleteAccountFromProfile(validCredentials.password);
    await screen.findByText(/se han eliminado correctamente/i);

    cleanup();
    render(
      <AuthProvider>
        <App />
      </AuthProvider>,
    );

    expect(await screen.findByText('Control de Acceso')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Mi cuenta/i })).not.toBeInTheDocument();
    expect(screen.queryByText(/¡Sesión iniciada!/i)).not.toBeInTheDocument();
  });

  it('GIVEN el aviso de cuenta eliminada, WHEN pulsa "Aceptar", THEN se redirige al login con el formulario vacío y sin acceso al menú de cuenta', async () => {
    const user = await deleteAccountFromProfile(validCredentials.password);
    await screen.findByText(/se han eliminado correctamente/i);

    await user.click(screen.getByRole('button', { name: 'Aceptar' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByText('Control de Acceso')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Email')).toHaveValue('');
    expect(screen.getByPlaceholderText('Contraseña')).toHaveValue('');
    expect(screen.queryByRole('button', { name: /Mi cuenta/i })).not.toBeInTheDocument();
    expect(localStorage.getItem('hl_session')).toBeNull();
    expect(localStorage.getItem('hl_user_id')).toBeNull();
  });

  it('GIVEN la cuenta eliminada, WHEN intenta iniciar sesión con las mismas credenciales, THEN el acceso se rechaza', async () => {
    const user = await deleteAccountFromProfile(validCredentials.password);
    await screen.findByText(/se han eliminado correctamente/i);
    await user.click(screen.getByRole('button', { name: 'Aceptar' }));

    await user.type(screen.getByPlaceholderText('Email'), validCredentials.email);
    await user.type(screen.getByPlaceholderText('Contraseña'), validCredentials.password);
    await user.click(screen.getByRole('button', { name: 'Entrar' }));

    expect(await screen.findByText(/incorrectos/i)).toBeInTheDocument();
    expect(screen.queryByText(/¡Sesión iniciada!/i)).not.toBeInTheDocument();
    expect(localStorage.getItem('hl_session')).toBeNull();
  });

  it('GIVEN el diálogo abierto, WHEN la contraseña es incorrecta, THEN la sesión guardada se conserva', async () => {
    await deleteAccountFromProfile('incorrecta');

    expect(await screen.findByRole('alert')).toHaveTextContent('La contraseña no es correcta.');
    expect(localStorage.getItem('hl_session')).not.toBeNull();
    expect(localStorage.getItem('hl_user_id')).toBe('usr_98234');
  });
});