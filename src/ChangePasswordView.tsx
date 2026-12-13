import { useState } from 'react';
import { useAuth, type Language } from './context/AuthContext';
import { translate } from './i18n';

interface ChangePasswordViewProps {
  language: Language;
}

const URJC = {
  rojo: '#c8102e',
  rojoOscuro: '#8f0a20',
  texto: '#222',
  textoSuave: '#6b6f76',
} as const;

export function validarNuevaContrasena(
  actual: string,
  nueva: string,
  confirmacion: string
): string | null {
  if (!actual || !nueva || !confirmacion) {
    return 'Todos los campos son obligatorios.';
  }
  if (nueva.length < 8) {
    return 'La nueva contraseña debe tener al menos 8 caracteres.';
  }
  if (!/[A-Z]/.test(nueva) || !/[a-z]/.test(nueva) || !/\d/.test(nueva)) {
    return 'La nueva contraseña debe incluir mayúsculas, minúsculas y al menos un número.';
  }
  if (nueva === actual) {
    return 'La nueva contraseña no puede ser igual a la actual.';
  }
  if (nueva !== confirmacion) {
    return 'Las nuevas contraseñas no coinciden.';
  }
  return null;
}

export default function ChangePasswordView({ language }: ChangePasswordViewProps) {
  const { changePassword } = useAuth();
  const t = (text: string) => translate(text, language);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    const errorValidacion = validarNuevaContrasena(currentPassword, newPassword, confirmPassword);
    if (errorValidacion) {
      setError(t(errorValidacion));
      return;
    }

    setLoading(true);
    const result = await changePassword(currentPassword, newPassword);
    setLoading(false);

    if (result.success) {
      setSuccess(t('Contraseña actualizada correctamente.'));
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } else {
      setError(t(result.message ?? 'No se pudo actualizar la contraseña.'));
    }
  };

  return (
    <section
      style={{
        background: '#ffffff',
        borderRadius: '14px',
        boxShadow: '0 1px 2px rgba(0, 0, 0, 0.04)',
        border: '1px solid #dfe2e7',
        overflow: 'hidden',
      }}
    >

      <form
        onSubmit={handleSubmit}
        style={{
          padding: '24px',
          display: 'flex',
          flexDirection: 'column',
          gap: '16px',
          maxWidth: '640px',
          margin: '0 auto',
          textAlign: 'left',
        }}
      >
        {error && (
          <div
            role="alert"
            style={{
              padding: '10px 14px',
              background: '#fde8e8',
              color: URJC.rojo,
              borderRadius: '6px',
              fontSize: '14px',
              fontWeight: 'bold',
            }}
          >
            {error}
          </div>
        )}

        {success && (
          <div
            role="status"
            style={{
              padding: '10px 14px',
              background: '#eaf7ed',
              color: '#2e7d32',
              borderRadius: '6px',
              fontSize: '14px',
              fontWeight: 'bold',
            }}
          >
            {success}
          </div>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <label htmlFor="current-password" style={{ fontSize: '14px', fontWeight: 'bold', color: URJC.texto }}>
            {t('Contraseña actual')}
          </label>
          <input
            id="current-password"
            type="password"
            autoComplete="current-password"
            value={currentPassword}
            onChange={(e) => {
              setCurrentPassword(e.target.value);
              setError('');
            }}
            disabled={loading}
          />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <label htmlFor="new-password" style={{ fontSize: '14px', fontWeight: 'bold', color: URJC.texto }}>
            {t('Nueva contraseña')}
          </label>
          <input
            id="new-password"
            type="password"
            autoComplete="new-password"
            value={newPassword}
            onChange={(e) => {
              setNewPassword(e.target.value);
              setError('');
            }}
            disabled={loading}
          />
          <small style={{ color: URJC.textoSuave }}>
            {t('Mínimo 8 caracteres, con mayúsculas, minúsculas y al menos un número.')}
          </small>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <label htmlFor="confirm-new-password" style={{ fontSize: '14px', fontWeight: 'bold', color: URJC.texto }}>
            {t('Confirmar nueva contraseña')}
          </label>
          <input
            id="confirm-new-password"
            type="password"
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(e) => {
              setConfirmPassword(e.target.value);
              setError('');
            }}
            disabled={loading}
          />
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '12px', marginTop: '8px' }}>
          <button
            type="submit"
            disabled={loading}
            style={{
              padding: '12px 20px',
              borderRadius: '8px',
              fontWeight: 'bold',
              fontSize: '15px',
              cursor: loading ? 'not-allowed' : 'pointer',
            }}
          >
            {loading ? t('Guardando…') : t('Actualizar contraseña')}
          </button>
        </div>
      </form>
    </section>
  );
}
