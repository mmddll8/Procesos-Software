import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import { AuthProvider } from './context/AuthContext';
import { validarNuevaContrasena } from './ChangePasswordView';

const validCredentials = {
  email: 'carlos@urjc.es',
  password: 'Password123',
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

describe('validarNuevaContrasena (pruebas unitarias)', () => {
  it('rechaza campos vacíos', () => {
    expect(validarNuevaContrasena('', 'Nueva1234', 'Nueva1234')).toBe('Todos los campos son obligatorios.');
  });

  it('rechaza contraseñas de menos de 8 caracteres', () => {
    expect(validarNuevaContrasena('Password123', 'Abc12', 'Abc12')).toBe(
      'La nueva contraseña debe tener al menos 8 caracteres.'
    );
  });

  it('rechaza contraseñas sin mayúsculas, minúsculas o números', () => {
    const msg = 'La nueva contraseña debe incluir mayúsculas, minúsculas y al menos un número.';
    expect(validarNuevaContrasena('Password123', 'solominusculas1', 'solominusculas1')).toBe(msg);
    expect(validarNuevaContrasena('Password123', 'SOLOMAYUSCULAS1', 'SOLOMAYUSCULAS1')).toBe(msg);
    expect(validarNuevaContrasena('Password123', 'SinNumerosClave', 'SinNumerosClave')).toBe(msg);
  });

  it('rechaza que la nueva contraseña sea igual a la actual', () => {
    expect(validarNuevaContrasena('Password123', 'Password123', 'Password123')).toBe(
      'La nueva contraseña no puede ser igual a la actual.'
    );
  });

  it('rechaza si la confirmación no coincide', () => {
    expect(validarNuevaContrasena('Password123', 'NuevaClave1', 'OtraClave1')).toBe(
      'Las nuevas contraseñas no coinciden.'
    );
  });

  it('acepta una contraseña válida que cumple todos los requisitos', () => {
    expect(validarNuevaContrasena('Password123', 'NuevaClave1', 'NuevaClave1')).toBeNull();
  });
});

describe('Cambio de contraseña (integración)', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation((url: string, options?: RequestInit) => {
        if (url.includes('/DB/users.json')) {
          return Promise.resolve({ ok: true, json: async () => users });
        }

        if (url.includes('/api/users/password') && options?.method === 'PATCH') {
          const { currentPassword } = JSON.parse(options.body as string) as {
            currentPassword: string;
            newPassword: string;
          };

          if (currentPassword !== validCredentials.password) {
            return Promise.resolve({
              ok: false,
              status: 401,
              json: async () => ({ error: 'La contraseña actual no es correcta.' }),
            });
          }

          return Promise.resolve({
            ok: true,
            status: 200,
            json: async () => ({ success: true }),
          });
        }

        return Promise.resolve({ ok: true, json: async () => ({}) });
      })
    );
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  async function abrirCambiarContrasena() {
    const user = userEvent.setup();
    render(
      <AuthProvider>
        <App />
      </AuthProvider>
    );

    await user.type(await screen.findByPlaceholderText('Email'), validCredentials.email);
    await user.type(screen.getByPlaceholderText('Contraseña'), validCredentials.password);
    await user.click(screen.getByRole('button', { name: 'Entrar' }));
    await screen.findByText(/¡Sesión iniciada!/i);

    await user.click(screen.getByRole('button', { name: /Mi cuenta/i }));
    await user.click(screen.getByRole('button', { name: 'Cambiar contraseña' }));
    return user;
  }

  it('muestra error si la contraseña actual es incorrecta', async () => {
    const user = await abrirCambiarContrasena();

    await user.type(screen.getByLabelText('Contraseña actual'), 'Incorrecta1');
    await user.type(screen.getByLabelText('Nueva contraseña'), 'NuevaClave1');
    await user.type(screen.getByLabelText('Confirmar nueva contraseña'), 'NuevaClave1');
    await user.click(screen.getByRole('button', { name: 'Actualizar contraseña' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('La contraseña actual no es correcta.');
  });

  it('actualiza la contraseña correctamente y muestra el mensaje de éxito', async () => {
    const user = await abrirCambiarContrasena();

    await user.type(screen.getByLabelText('Contraseña actual'), validCredentials.password);
    await user.type(screen.getByLabelText('Nueva contraseña'), 'NuevaClave1');
    await user.type(screen.getByLabelText('Confirmar nueva contraseña'), 'NuevaClave1');
    await user.click(screen.getByRole('button', { name: 'Actualizar contraseña' }));

    expect(await screen.findByRole('status')).toHaveTextContent('Contraseña actualizada correctamente.');
  });
});
