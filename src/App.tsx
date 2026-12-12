import ChangePasswordView from './ChangePasswordView';
import { useState, useEffect } from 'react';
import { useAuth, type Language, type UnitSystem, type UserSession } from './context/AuthContext';
import MainMenu from './mainmenu';
import DeleteAccountDialog from './DeleteAccountDialog';
import { translate } from './i18n';
import type { ProfileLookupResponse, VisibleProfile } from './profileVisibility';

type Vista = 'inicio' | 'perfil' | 'perfilAjeno' | 'salud' | 'preferencias' | 'recuperar' | 'cambiarClave';


// Colores institucionales de la URJC
const URJC = {
  rojo: '#c8102e',
  rojoOscuro: '#8f0a20',
  rojoSuave: '#fdecef',
  grisSuave: '#f5f6f8',
  texto: '#222',
  textoSuave: '#6b6f76',
} as const;

const tarjeta = {
  background: '#fff',
  borderRadius: '14px',
  boxShadow: '0 4px 16px rgba(0,0,0,0.08)',
  overflow: 'hidden',
} as const;

type ClaveSalud = 'peso' | 'altura' | 'imc' | 'horasUltimaNoche' | 'promedioSemanal' | 'vasosHoy' | 'objetivoDiario';

// Campos de salud que se muestran en el perfil (según el JSON de la captura)
const CAMPOS_SALUD: { clave: ClaveSalud; etiqueta: string; unidad?: string; icono: string }[] = [
  { clave: 'peso', etiqueta: 'Peso', unidad: 'kg', icono: '⚖️' },
  { clave: 'altura', etiqueta: 'Altura', unidad: 'm', icono: '📏' },
  { clave: 'imc', etiqueta: 'IMC', icono: '📊' },
  { clave: 'horasUltimaNoche', etiqueta: 'Horas de sueño anoche', unidad: 'h', icono: '😴' },
  { clave: 'promedioSemanal', etiqueta: 'Promedio semanal de sueño', unidad: 'h', icono: '🌙' },
  { clave: 'vasosHoy', etiqueta: 'Vasos de agua hoy', icono: '💧' },
  { clave: 'objetivoDiario', etiqueta: 'Objetivo diario de vasos', icono: '🎯' },
];

// Rutinas, eventos y comunidades de ejemplo del usuario (datos inventados para la demo)
const ACTIVIDADES_EJEMPLO = {
  rutinas: ['Cardio de la mañana', 'Estiramientos y movilidad'],
  eventos: ['Carrera solidaria del campus', 'Taller de cocina saludable'],
  comunidades: ['Runners URJC', 'Club de lectura saludable'],
};

// Valores de ejemplo de la captura
const DATOS_SALUD_EJEMPLO: Record<ClaveSalud, number> = {
  peso: 78,
  altura: 1.75,
  imc: 25.5,
  horasUltimaNoche: 7.5,
  promedioSemanal: 7.2,
  vasosHoy: 6,
  objetivoDiario: 8,
};

// HU-06 y HU-08: vista de Perfil con soporte para edición y guardado
function PerfilView({
  session,
  onVolver,
  onCuentaEliminada,
}: {
  session: UserSession;
  onVolver: () => void;
  onCuentaEliminada: () => void;
}) {
  const { updateProfile } = useAuth();
  const t = (text: string) => translate(text, session.language ?? 'es');

  // HU-16: diálogo de confirmación para eliminar la cuenta
  const [confirmandoBorrado, setConfirmandoBorrado] = useState(false);

  // Estados locales para la edición del perfil (SCRUM-46 / SCRUM-47)
  const [nombre, setNombre] = useState(session.nombre || '');
  const [hasAllergies, setHasAllergies] = useState(session.hasAllergies || false);
  const [allergies, setAllergies] = useState(session.allergies || '');
  const [hasDietaryPreferences, setHasDietaryPreferences] = useState(session.hasDietaryPreferences || false);
  const [dietaryPreferences, setDietaryPreferences] = useState(session.dietaryPreferences || '');
  const [profileVisibility, setProfileVisibility] = useState<'public' | 'private'>(session.profileVisibility || 'public');

  // Datos de salud del perfil y modo edición

  // Estados de feedback al guardar
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Los datos personales solo se pueden editar después de pulsar el botón Editar
  const [editandoPerfil, setEditandoPerfil] = useState(false);

  // Sincronizar el estado local si cambia la sesión global
  useEffect(() => {
    setNombre(session.nombre || '');
    setHasAllergies(session.hasAllergies || false);
    setAllergies(session.allergies || '');
    setHasDietaryPreferences(session.hasDietaryPreferences || false);
    setDietaryPreferences(session.dietaryPreferences || '');
    setProfileVisibility(session.profileVisibility || 'public');
  }, [session]);

  const iniciales = (nombre || session.nombre)
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

  // SCRUM-48: Manejo del envío del formulario con gestión de errores
  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    // Validación del Criterio de Aceptación 2: Campo vacío o incorrecto
    if (!nombre.trim()) {
      setErrorMsg(t('El campo nombre no puede quedar vacío.'));
      return;
    }

    const result = await updateProfile({
      nombre,
      hasAllergies,
      allergies: hasAllergies ? allergies : '',
      hasDietaryPreferences,
      dietaryPreferences: hasDietaryPreferences ? dietaryPreferences : '',
      profileVisibility,
    });

    if (result.success) {
      setSuccessMsg(t('Perfil actualizado correctamente.'));
    } else {
      setErrorMsg(t(result.message || 'Error al actualizar el perfil.'));
    }
  };

  return (
    <section style={tarjeta}>
      {/* Cabecera en rojo institucional */}
      <div
        style={{
          background: `linear-gradient(135deg, ${URJC.rojo}, ${URJC.rojoOscuro})`,
          color: '#fff',
          padding: '28px',
          display: 'flex',
          alignItems: 'center',
          gap: '18px',
        }}
      >
        <div
          style={{
            width: '68px',
            height: '68px',
            borderRadius: '50%',
            background: '#fff',
            color: URJC.rojo,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '24px',
            fontWeight: 'bold',
            flexShrink: 0,
          }}
        >
          {iniciales || 'U'}
        </div>
        <div>
          <div style={{ fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.08em', opacity: 0.85 }}>{t('Mi perfil')}</div>
          <h2 style={{ margin: '4px 0 0', fontSize: '24px', color: '#fff' }}>{session.nombre}</h2>
        </div>
      </div>

      {/* Datos personales: vista de lectura y formulario solo al pulsar Editar */}
      {!editandoPerfil && (
        <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '20px', maxWidth: '640px', width: '100%', boxSizing: 'border-box', margin: '0 auto' }}>
          <h3 style={{ margin: 0, color: URJC.texto }}>{t('📋 Mis datos')}</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '12px' }}>
            {[
              { etiqueta: 'Nombre completo', valor: session.nombre, icono: '👤' },
              { etiqueta: 'Email', valor: session.email, icono: '✉️' },
              { etiqueta: 'Alergias o intolerancias', valor: session.hasAllergies ? session.allergies || t('Sí, sin detallar') : t('No'), icono: '🥜' },
              { etiqueta: 'Preferencias dietéticas', valor: session.hasDietaryPreferences ? session.dietaryPreferences || t('Sí, sin detallar') : t('No'), icono: '🥗' },
            ].map((dato) => (
              <div key={dato.etiqueta} style={{ background: URJC.grisSuave, borderRadius: '12px', padding: '14px 16px' }}>
                <div style={{ fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.06em', color: URJC.textoSuave, fontWeight: 'bold', marginBottom: '6px' }}>
                  {dato.icono} {t(dato.etiqueta)}
                </div>
                <div style={{ fontSize: '16px', color: URJC.texto, wordBreak: 'break-word' }}>{dato.valor}</div>
              </div>
            ))}
          </div>
          <h3 style={{ margin: '8px 0 0', color: URJC.texto }}>{t('🌟 Mi actividad')}</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '12px' }}>
            {[
              { titulo: '🏃 Mis rutinas', items: ACTIVIDADES_EJEMPLO.rutinas },
              { titulo: '📅 Mis eventos', items: ACTIVIDADES_EJEMPLO.eventos },
              { titulo: '👥 Mis comunidades', items: ACTIVIDADES_EJEMPLO.comunidades },
            ].map((grupo) => (
              <div key={grupo.titulo} style={{ border: '1px solid #eee', borderRadius: '12px', padding: '14px 16px' }}>
                <div style={{ fontSize: '14px', fontWeight: 'bold', color: URJC.rojo, marginBottom: '10px' }}>{t(grupo.titulo)}</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                  {grupo.items.map((nombre) => (
                    <span
                      key={nombre}
                      style={{ background: URJC.rojoSuave, color: URJC.rojoOscuro, borderRadius: '999px', padding: '6px 12px', fontSize: '14px' }}
                    >
                      {nombre}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '12px', marginTop: '12px' }}>
            <button
              type="button"
              onClick={() => setEditandoPerfil(true)}
              style={{ padding: '12px 20px', border: 'none', borderRadius: '8px', background: URJC.rojo, color: '#fff', cursor: 'pointer', fontWeight: 'bold', fontSize: '15px' }}
            >
              {t('Editar datos personales')}
            </button>
            <button
              type="button"
              onClick={onVolver}
              style={{ padding: '12px 20px', border: `2px solid ${URJC.rojo}`, borderRadius: '8px', background: '#fff', color: URJC.rojo, cursor: 'pointer', fontWeight: 'bold', fontSize: '15px' }}
            >
              {t('Volver al inicio')}
            </button>
          </div>

          {/* HU-16 / SCRUM-94: zona de eliminación de la cuenta */}
          <div style={{ marginTop: '12px', paddingTop: '20px', borderTop: '1px solid #eee', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <h3 style={{ margin: 0, color: URJC.rojo }}>{t('⚠️ Eliminar cuenta')}</h3>
            <p style={{ margin: 0, fontSize: '14px', color: URJC.textoSuave }}>
              {t('Borra tu cuenta y todos tus datos personales de Healthy Life. Esta acción no se puede deshacer.')}
            </p>
            <div>
              <button
                type="button"
                onClick={() => setConfirmandoBorrado(true)}
                style={{ padding: '10px 18px', border: `2px solid ${URJC.rojo}`, borderRadius: '8px', background: URJC.rojoSuave, color: URJC.rojoOscuro, cursor: 'pointer', fontWeight: 'bold', fontSize: '15px' }}
              >
                {t('Eliminar cuenta')}
              </button>
            </div>
          </div>
        </div>
      )}

      {confirmandoBorrado && (
        <DeleteAccountDialog
          colores={URJC}
          language={session.language ?? 'es'}
          onCancel={() => setConfirmandoBorrado(false)}
          onDeleted={onCuentaEliminada}
        />
      )}

      {editandoPerfil && (
      <form onSubmit={handleSave} style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px', maxWidth: '640px', width: '100%', boxSizing: 'border-box', margin: '0 auto' }}>
        <h3 style={{ margin: 0, color: URJC.texto }}>{t('Editar Datos Personales')}</h3>

        {/* Mensajes de feedback */}
        {errorMsg && (
          <div style={{ padding: '10px 14px', background: '#fde8e8', color: '#c8102e', borderRadius: '6px', fontSize: '14px', fontWeight: 'bold' }}>
            {errorMsg}
          </div>
        )}
        {successMsg && (
          <div style={{ padding: '10px 14px', background: '#eaf7ed', color: '#2e7d32', borderRadius: '6px', fontSize: '14px', fontWeight: 'bold' }}>
            {successMsg}
          </div>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <label htmlFor="nombre-input" style={{ fontSize: '14px', fontWeight: 'bold', color: URJC.texto }}>
            {t('Nombre completo:')}
          </label>
          <input
            id="nombre-input"
            type="text"
            value={nombre}
            onChange={(e) => {
              setNombre(e.target.value);
              setErrorMsg('');
              setSuccessMsg('');
            }}
            style={{ padding: '10px', borderRadius: '6px', border: '1px solid #ccc', fontSize: '15px' }}
          />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <label style={{ fontSize: '14px', color: URJC.textoSuave }}>{t('Email (identificador no editable):')}</label>
          <input
            type="email"
            value={session.email}
            disabled
            style={{ padding: '10px', borderRadius: '6px', border: '1px solid #e0e0e0', background: URJC.grisSuave, color: '#777', fontSize: '15px' }}
          />
        </div>

        <fieldset style={{ border: '1px solid #ddd', borderRadius: '10px', padding: '14px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <legend style={{ padding: '0 6px', fontSize: '15px', fontWeight: 'bold', color: URJC.texto }}>
            {t('Visibilidad del perfil')}
          </legend>
          <label style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', cursor: 'pointer' }}>
            <input
              type="radio"
              name="profileVisibility"
              value="public"
              checked={profileVisibility === 'public'}
              onChange={() => setProfileVisibility('public')}
            />
            <span><strong>{t('Público')}</strong><br /><small>{t('Otros usuarios pueden consultar tu perfil completo.')}</small></span>
          </label>
          <label style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', cursor: 'pointer' }}>
            <input
              type="radio"
              name="profileVisibility"
              value="private"
              checked={profileVisibility === 'private'}
              onChange={() => setProfileVisibility('private')}
            />
            <span><strong>{t('Privado')}</strong><br /><small>{t('Otros usuarios solo podrán ver información mínima.')}</small></span>
          </label>
        </fieldset>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '8px' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '15px', fontWeight: 'bold' }}>
            <input
              type="checkbox"
              checked={hasAllergies}
              onChange={(e) => setHasAllergies(e.target.checked)}
            />
            {t('¿Tienes alergias o intolerancias?')}
          </label>
          {hasAllergies && (
            <textarea
              value={allergies}
              onChange={(e) => setAllergies(e.target.value)}
              placeholder={t('Indica tus alergias o intolerancias (ej. Frutos secos, Lactosa)')}
              style={{ padding: '10px', borderRadius: '6px', border: '1px solid #ccc', minHeight: '60px', fontFamily: 'inherit' }}
            />
          )}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '15px', fontWeight: 'bold' }}>
            <input
              type="checkbox"
              checked={hasDietaryPreferences}
              onChange={(e) => setHasDietaryPreferences(e.target.checked)}
            />
            {t('¿Tienes preferencias dietéticas?')}
          </label>
          {hasDietaryPreferences && (
            <textarea
              value={dietaryPreferences}
              onChange={(e) => setDietaryPreferences(e.target.value)}
              placeholder={t('Indica tus preferencias dietéticas (ej. Vegetariano, Vegano)')}
              style={{ padding: '10px', borderRadius: '6px', border: '1px solid #ccc', minHeight: '60px', fontFamily: 'inherit' }}
            />
          )}
        </div>

        {/* Botones de acción */}
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '12px', marginTop: '12px' }}>
          <button
            type="submit"
            style={{
              padding: '12px 20px',
              border: 'none',
              borderRadius: '8px',
              background: URJC.rojo,
              color: '#fff',
              cursor: 'pointer',
              fontWeight: 'bold',
              fontSize: '15px',
            }}
          >
            {t('Guardar Cambios')}
          </button>
          <button
            type="button"
            onClick={() => setEditandoPerfil(false)}
            style={{ padding: '12px 20px', border: `2px solid ${URJC.rojo}`, borderRadius: '8px', background: '#fff', color: URJC.rojo, cursor: 'pointer', fontWeight: 'bold', fontSize: '15px' }}
          >
            {t('Cancelar')}
          </button>
          <button
            type="button"
            onClick={onVolver}
            style={{
              padding: '12px 20px',
              border: `2px solid ${URJC.rojo}`,
              borderRadius: '8px',
              background: '#fff',
              color: URJC.rojo,
              cursor: 'pointer',
              fontWeight: 'bold',
              fontSize: '15px',
            }}
          >
            {t('Volver al inicio')}
          </button>
        </div>
      </form>
      )}
    </section>
  );
}

function esRegistro(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === 'object' && valor !== null && !Array.isArray(valor);
}

function esPerfilVisible(valor: unknown): valor is VisibleProfile {
  return esRegistro(valor) && typeof valor.id_user === 'string' && typeof valor.nombre === 'string';
}

function esRespuestaPerfil(valor: unknown): valor is ProfileLookupResponse {
  return esRegistro(valor)
    && (valor.visibility === 'public' || valor.visibility === 'private')
    && esPerfilVisible(valor.profile);
}

function OtroPerfilView({ language, onVolver }: { language: Language; onVolver: () => void }) {
  const t = (text: string) => translate(text, language);
  const [idUsuario, setIdUsuario] = useState('');
  const [perfil, setPerfil] = useState<ProfileLookupResponse | null>(null);
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);

  const buscarPerfil = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const id = idUsuario.trim();
    setError('');
    setPerfil(null);

    if (!id) {
      setError(t('Introduce el ID del usuario.'));
      return;
    }

    setCargando(true);
    try {
      const response = await fetch(`/api/users/profile?id_user=${encodeURIComponent(id)}`);
      const payload: unknown = await response.json();
      if (!response.ok) {
        const message = esRegistro(payload) && typeof payload.error === 'string'
          ? payload.error
          : 'No se pudo consultar el perfil.';
        setError(t(message));
      } else if (!esRespuestaPerfil(payload)) {
        setError(t('La respuesta del servidor no es válida.'));
      } else {
        setPerfil(payload);
      }
    } catch (requestError) {
      console.error('Error al consultar el perfil de otro usuario:', requestError);
      setError(t('No se pudo contactar con el servidor para consultar el perfil.'));
    } finally {
      setCargando(false);
    }
  };

  const formatValue = (value: unknown): string => {
    if (typeof value === 'string' || typeof value === 'number') return String(value);
    if (typeof value === 'boolean') return t(value ? 'Sí' : 'No');
    return '';
  };

  const profile = perfil?.profile;
  const healthEntries = profile && esRegistro(profile.salud)
    ? Object.entries(profile.salud).filter(([, value]) => formatValue(value) !== '')
    : [];
  const activities = profile
    ? [
        { label: 'Rutinas', values: profile.rutinas },
        { label: 'Eventos', values: profile.eventos },
        { label: 'Comunidades', values: profile.comunidades },
      ].map(({ label, values }) => ({
        label,
        items: Array.isArray(values) ? values.map(formatValue).filter(Boolean) : [],
      })).filter(({ items }) => items.length > 0)
    : [];
  const inicialesPerfil = profile?.nombre
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((parte) => parte[0].toUpperCase())
    .join('');
  const allergyValue = profile?.hasAllergies === false
    ? t('No')
    : profile?.hasAllergies
      ? formatValue(profile.allergies) || t('Sí, sin detallar')
      : '';
  const dietaryValue = profile?.hasDietaryPreferences === false
    ? t('No')
    : profile?.hasDietaryPreferences
      ? formatValue(profile.dietaryPreferences) || t('Sí, sin detallar')
      : '';
  const personalDetails = profile
    ? [
        { label: 'Alergias o intolerancias', icon: '🥜', value: allergyValue },
        { label: 'Preferencias dietéticas', icon: '🥗', value: dietaryValue },
      ].filter(({ value }) => value !== '')
    : [];

  return (
    <section style={tarjeta}>
      <div style={{
        background: `linear-gradient(135deg, ${URJC.rojo}, ${URJC.rojoOscuro})`,
        color: '#fff',
        padding: '24px 28px',
        display: 'flex',
        alignItems: 'center',
        gap: '16px',
      }}>
        <div style={{
          width: '58px',
          height: '58px',
          borderRadius: '50%',
          background: '#fff',
          color: URJC.rojo,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: '28px',
          flexShrink: 0,
        }}>🔎</div>
        <div>
          <div style={{ fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.08em', opacity: 0.85 }}>
            Healthy Life
          </div>
          <h2 style={{ margin: '4px 0 0', fontSize: '23px', color: '#fff' }}>{t('Consultar otro perfil')}</h2>
        </div>
      </div>

      <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '18px' }}>
        <form onSubmit={buscarPerfil} style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'end' }}>
          <label style={{ display: 'flex', flexDirection: 'column', gap: '6px', flex: '1 1 220px', fontWeight: 'bold' }}>
            {t('ID del usuario')}
            <input
              value={idUsuario}
              onChange={(event) => setIdUsuario(event.target.value)}
              aria-label={t('ID del usuario')}
              style={{ padding: '11px 12px', borderRadius: '8px', border: '1px solid #ccc', fontSize: '15px', fontWeight: 'normal' }}
            />
          </label>
          <button type="submit" disabled={cargando} style={{ padding: '12px 20px', border: 'none', borderRadius: '8px', background: URJC.rojo, color: '#fff', cursor: 'pointer', fontWeight: 'bold', fontSize: '15px' }}>
            {cargando ? t('Buscando…') : `🔍 ${t('Buscar perfil')}`}
          </button>
        </form>

        {error && <div role="alert" style={{ padding: '12px 14px', background: URJC.rojoSuave, color: URJC.rojoOscuro, borderRadius: '8px', fontWeight: 'bold' }}>{error}</div>}

        {perfil && (
          <section aria-label={t('Perfil consultado')} style={{ border: '1px solid #eee', borderRadius: '14px', overflow: 'hidden' }}>
            <div style={{
              background: `linear-gradient(135deg, ${URJC.rojo}, ${URJC.rojoOscuro})`,
              color: '#fff',
              padding: '22px 24px',
              display: 'flex',
              alignItems: 'center',
              gap: '16px',
            }}>
              <div style={{
                width: '62px',
                height: '62px',
                borderRadius: '50%',
                background: '#fff',
                color: URJC.rojo,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '22px',
                fontWeight: 'bold',
                flexShrink: 0,
              }}>{inicialesPerfil || 'U'}</div>
              <div>
                <div style={{ fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.08em', opacity: 0.85 }}>
                  {perfil.visibility === 'public' ? `🌐 ${t('Perfil público')}` : `🔒 ${t('Perfil privado')}`}
                </div>
                <h3 style={{ margin: '4px 0 0', color: '#fff', fontSize: '22px' }}>{profile?.nombre}</h3>
              </div>
            </div>

            {perfil.visibility === 'private' ? (
              <div style={{ padding: '22px 24px' }}>
                <div style={{ background: URJC.grisSuave, borderRadius: '12px', padding: '16px', color: URJC.textoSuave }}>
                  🔒 {t('Este perfil es privado. Solo se muestra información básica.')}
                </div>
              </div>
            ) : (
              <div style={{ padding: '22px 24px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
                {personalDetails.length > 0 && (
                  <div>
                    <h4 style={{ margin: '0 0 10px', color: URJC.texto }}>{t('📋 Datos personales')}</h4>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '10px' }}>
                      {personalDetails.map((detail) => (
                        <div key={detail.label} style={{ background: URJC.grisSuave, borderRadius: '12px', padding: '14px' }}>
                          <div style={{ fontSize: '12px', textTransform: 'uppercase', color: URJC.textoSuave, fontWeight: 'bold', marginBottom: '6px' }}>
                            {detail.icon} {t(detail.label)}
                          </div>
                          <div style={{ color: URJC.texto, wordBreak: 'break-word' }}>{detail.value}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {healthEntries.length > 0 && (
                  <div>
                    <h4 style={{ margin: '0 0 10px', color: URJC.texto }}>{t('💚 Datos de salud')}</h4>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '10px' }}>
                      {healthEntries.map(([key, value]) => (
                        <div key={key} style={{ background: URJC.rojoSuave, borderRadius: '12px', padding: '14px' }}>
                          <div style={{ fontSize: '12px', textTransform: 'uppercase', color: URJC.rojoOscuro, fontWeight: 'bold', marginBottom: '6px' }}>{t(key)}</div>
                          <div style={{ fontSize: '20px', fontWeight: 'bold', color: URJC.texto }}>{formatValue(value)}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {activities.length > 0 && (
                  <div>
                    <h4 style={{ margin: '0 0 10px', color: URJC.texto }}>{t('🌟 Actividad')}</h4>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '12px' }}>
                      {activities.map(({ label, items }) => (
                        <div key={label} style={{ border: '1px solid #eee', borderRadius: '12px', padding: '14px' }}>
                          <div style={{ fontSize: '14px', fontWeight: 'bold', color: URJC.rojo, marginBottom: '10px' }}>
                            {label === 'Rutinas' ? '🏃' : label === 'Eventos' ? '📅' : '👥'} {t(label)}
                          </div>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                            {items.map((item, index) => (
                              <span key={`${label}-${index}`} style={{ background: URJC.rojoSuave, color: URJC.rojoOscuro, borderRadius: '999px', padding: '6px 12px', fontSize: '14px' }}>
                                {item}
                              </span>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {personalDetails.length === 0 && healthEntries.length === 0 && activities.length === 0 && (
                  <p>{t('No hay más información disponible para este perfil.')}</p>
                )}
              </div>
            )}
          </section>
        )}

        <button type="button" onClick={onVolver} style={{ padding: '10px 18px', border: `2px solid ${URJC.rojo}`, borderRadius: '8px', background: '#fff', color: URJC.rojo, cursor: 'pointer', fontWeight: 'bold', alignSelf: 'center' }}>
          {t('Volver al inicio')}
        </button>
      </div>
    </section>
  );
}

// HU-10: datos básicos de salud
// HU-10: datos básicos de salud, con las tarjetas y el botón Editar
function SaludView({
  onVolver,
  language,
  unitSystem,
}: {
  onVolver: () => void;
  language: Language;
  unitSystem: UnitSystem;
}) {
  const salud = DATOS_SALUD_EJEMPLO;
  const t = (text: string) => translate(text, language);

  const valorSalud = (clave: ClaveSalud): string | number => {
    if (unitSystem === 'imperial') {
      if (clave === 'peso') return `${Math.round(salud.peso * 2.20462)} lb`;
      if (clave === 'altura') {
        const totalInches = Math.round(salud.altura * 39.3701);
        return `${Math.floor(totalInches / 12)} ft ${totalInches % 12} in`;
      }
      if (clave === 'vasosHoy' || clave === 'objetivoDiario') return `${salud[clave] * 8} fl oz`;
    }

    return salud[clave];
  };

  return (
    <section style={tarjeta}>
      <div
        style={{
          background: `linear-gradient(135deg, ${URJC.rojo}, ${URJC.rojoOscuro})`,
          color: '#fff',
          padding: '28px',
          display: 'flex',
          alignItems: 'center',
          gap: '18px',
        }}
      >
        <div
          style={{
            width: '68px',
            height: '68px',
            borderRadius: '50%',
            background: '#fff',
            color: URJC.rojo,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '30px',
            flexShrink: 0,
          }}
        >
          ♥
        </div>
        <div>
          <div style={{ fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.08em', opacity: 0.85 }}>{t('Mi salud')}</div>
          <h2 style={{ margin: '4px 0 0', fontSize: '24px', color:'#fff' }}>{t('Datos básicos de salud')}</h2>
        </div>
      </div>

      <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <div style={{ display: 'grid', width: '100%', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '12px' }}>
          {CAMPOS_SALUD.map((campo) => (
            <div key={campo.clave} style={{ background: URJC.rojoSuave, borderRadius: '12px', padding: '16px', textAlign: 'center' }}>
              <div style={{ fontSize: '30px', marginBottom: '6px' }}>{campo.icono}</div>
              <div style={{ fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.06em', color: URJC.rojoOscuro, fontWeight: 'bold', marginBottom: '8px' }}>
                {t(campo.etiqueta)}
              </div>
              <div style={{ fontSize: '26px', fontWeight: 'bold', color: URJC.texto }}>
                {valorSalud(campo.clave)}
                {unitSystem === 'metric' && campo.unidad && <span style={{ fontSize: '14px', color: URJC.textoSuave, marginLeft: '4px' }}>{campo.unidad}</span>}
              </div>
            </div>
          ))}
        </div>

      </div>

      <div style={{ padding: '0 24px 24px', display: 'flex', justifyContent: 'center' }}>
        <button
          type="button"
          onClick={onVolver}
          style={{
            padding: '10px 18px',
            border: `2px solid ${URJC.rojo}`,
            borderRadius: '8px',
            background: '#fff',
            color: URJC.rojo,
            cursor: 'pointer',
            fontWeight: 'bold',
          }}
        >
          {t('Volver al inicio')}
        </button>
      </div>
    </section>
  );
}

function PreferenciasView({
  session,
  onSave,
}: {
  session: UserSession;
  onSave: (language: Language, unitSystem: UnitSystem) => Promise<{ success: boolean; message?: string }>;
}) {
  const t = (text: string) => translate(text, session.language ?? 'es');
  const [language, setLanguage] = useState<Language>(session.language ?? 'es');
  const [unitSystem, setUnitSystem] = useState<UnitSystem>(session.unitSystem ?? 'metric');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setLanguage(session.language ?? 'es');
    setUnitSystem(session.unitSystem ?? 'metric');
  }, [session.language, session.unitSystem]);

  const handleSave = async () => {
    setSaving(true);
    setMessage('');
    setError('');
    const result = await onSave(language, unitSystem);
    setSaving(false);
    if (result.success) {
      setMessage(translate('Preferencias guardadas correctamente.', language));
    } else {
      setError(translate(result.message ?? 'No se pudieron guardar las preferencias.', language));
    }
  };

  return (
    <section style={{ ...tarjeta, padding: '28px', display: 'flex', flexDirection: 'column', gap: '20px', textAlign: 'left' }}>
      <h2 style={{ margin: 0 }}>{t('Idioma y unidades')}</h2>
      {message && <p role="status" style={{ color: '#2e7d32', fontWeight: 'bold' }}>{message}</p>}
      {error && <p role="alert" style={{ color: URJC.rojo, fontWeight: 'bold' }}>{error}</p>}
      <label style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontWeight: 'bold' }}>
        {t('Idioma')}
        <select aria-label={t('Idioma')} value={language} onChange={(event) => setLanguage(event.target.value === 'en' ? 'en' : 'es')}>
          <option value="es">Español (ES)</option>
          <option value="en">English (EN)</option>
        </select>
      </label>
      <label style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontWeight: 'bold' }}>
        {t('Unidades')}
        <select aria-label={t('Unidades')} value={unitSystem} onChange={(event) => setUnitSystem(event.target.value === 'imperial' ? 'imperial' : 'metric')}>
          <option value="metric">{t('Métricas (kg, m, vasos)')}</option>
          <option value="imperial">{t('Imperiales (lb, ft/in, fl oz)')}</option>
        </select>
      </label>
      <button type="button" onClick={handleSave} disabled={saving} style={{ padding: '12px 20px', fontWeight: 'bold', alignSelf: 'flex-start' }}>
        {saving ? '…' : t('Guardar preferencias')}
      </button>
    </section>
  );
}

function App() {
  const { session, login, register, logout, verifyEmail, resendVerificationEmail, loadPreferences, updatePreferences } = useAuth();
  const language = session?.language ?? 'es';
  const unitSystem = session?.unitSystem ?? 'metric';
  const t = (text: string) => translate(text, language);

  // Estados para formulario de acceso
  const [isRegister, setIsRegister] = useState(false);
  const [nombre, setNombre] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [hasAllergies, sethasAllergies] = useState(false);
  const [allergies, setAlergias] = useState('');
  const [hasDietaryPreferences, sethasDietaryPreferences] = useState(false);
  const [dietaryPreferences, setPreferenciasDieteticas] = useState('');
  const [aceptaTerminos, setAceptaTerminos] = useState(false);

  // Vista activa dentro de la sesión (inicio, perfil o salud)
  const [vista, setVista] = useState<Vista>('inicio');

  // Estados de feedback y verificación de correo
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [verificationPending, setVerificationPending] = useState(false);
  const [verificationCode, setVerificationCode] = useState('');
  const [preferenceError, setPreferenceError] = useState('');

  const handleOpenPreferences = async () => {
    setPreferenceError('');
    const result = await loadPreferences();
    if (!result.success) setPreferenceError(t(result.message ?? 'No se pudieron consultar las preferencias.'));
    setVista('preferencias');
  };

  const handleToggleLanguage = async (nextLanguage: Language) => {
    setPreferenceError('');
    const result = await updatePreferences({ language: nextLanguage, unitSystem });
    if (!result.success) setPreferenceError(t(result.message ?? 'No se pudieron guardar las preferencias.'));
  };

  const handleSavePreferences = (nextLanguage: Language, nextUnitSystem: UnitSystem) => {
    setPreferenceError('');
    return updatePreferences({ language: nextLanguage, unitSystem: nextUnitSystem });
  };

  const handleEmailVerification = async () => {
    setIsVerifying(true);
    setError('');
    setSuccessMessage('');

    try {
      const result = await verifyEmail(email, verificationCode);

      if (result.success) {
        setSuccessMessage(t('¡Correo confirmado con éxito! Ya puedes iniciar sesión.'));
        setVerificationPending(false);
        setVerificationCode('');
      } else {
        setError(t(result.message ?? 'El código no es válido o ha caducado. Solicita uno nuevo.'));
      }
    } catch {
      setError(t('Ocurrió un error al verificar el código.'));
    } finally {
      setIsVerifying(false);
    }
  };

  const handleResendEmail = async () => {
    if (!email) {
      setError(t('Por favor, introduce tu email para reenviar el código de verificación.'));
      return;
    }
    setError('');
    setSuccessMessage('');

    const result = await resendVerificationEmail(email);
    if (result.success) {
      setSuccessMessage('');
    } else {
      setError(t(result.message ?? 'No se pudo completar la verificación de demostración.'));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMessage('');

    if (isRegister) {
      if (password !== confirmPassword) {
        setError(t('Las contraseñas no coinciden.'));
        return;
      }

      const result = await register({
        nombre,
        email,
        password,
        hasAllergies,
        allergies: hasAllergies ? allergies : '',
        hasDietaryPreferences,
        dietaryPreferences: hasDietaryPreferences ? dietaryPreferences : '',
        aceptaTerminos
      });

      if (!result.success) {
        setError(t(result.message ?? 'Error al crear la cuenta. Inténtalo de nuevo.'));
      } else {
        setSuccessMessage(t('Registro realizado.'));
        setVerificationPending(true);
        setIsRegister(false);
      }
    } else {
      const result = await login(email, password);
      const isSuccess = typeof result === 'boolean' ? result : result.success;

      if (!isSuccess) {
        if (typeof result === 'object' && result.emailNotVerified) {
          setError(t('Debes confirmar tu correo electrónico antes de iniciar sesión.'));
          setVerificationPending(true);
        } else {
          setError(t('Usuario o contraseña incorrectos'));
        }
      }
    }
  };

  const toggleForm = () => {
    setIsRegister(!isRegister);
    setError('');
    setSuccessMessage('');
    setVerificationPending(false);
    setVerificationCode('');
    setNombre('');
    setEmail('');
    setPassword('');
    setConfirmPassword('');
    sethasAllergies(false);
    setAlergias('');
    sethasDietaryPreferences(false);
    setPreferenciasDieteticas('');
    setAceptaTerminos(false);
  };

  const handleLogout = () => {
    logout();
    setError('');
    setSuccessMessage('');
    setNombre('');
    setEmail('');
    setPassword('');
    setConfirmPassword('');
    sethasAllergies(false);
    setAlergias('');
    sethasDietaryPreferences(false);
    setPreferenciasDieteticas('');
    setAceptaTerminos(false);
    setVerificationPending(false);
    setVerificationCode('');
    setVista('inicio');
    setPreferenceError('');
  };

  // ==========================================
  // RENDERIZADO DE VISTA DE RECUPERACIÓN (PRÁCTICA)
  // ==========================================
  if (!session && vista === 'recuperar') {
    return (
      <div style={{ maxWidth: '400px', margin: '60px auto', padding: '20px', fontFamily: 'sans-serif', border: '1px solid #ccc', borderRadius: '8px' }}>
        <h2 style={{ textAlign: 'center' }}>Healthy Life — URJC</h2>
        <RecuperarClaveView
          language={language}
          onVolver={() => {
            setError('');
            setSuccessMessage('');
            setVista('inicio');
          }} 
        />
      </div>
    );
  }

  // Con sesión iniciada
  if (session) {
    return (
      <div style={{ minHeight: '100vh', background: '#f4f5f7', fontFamily: 'sans-serif' }}>
        <header
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '14px 32px',
            background: '#c8102e',
            color: '#fff',
          }}
        >
          <strong style={{ fontSize: '18px' }}>Healthy Life — URJC</strong>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div role="group" aria-label="Language">
              <button type="button" aria-pressed={language === 'es'} onClick={() => handleToggleLanguage('es')} style={{ padding: '7px 9px', opacity: language === 'es' ? 1 : 0.7 }}>ES</button>
              <button type="button" aria-pressed={language === 'en'} onClick={() => handleToggleLanguage('en')} style={{ padding: '7px 9px', opacity: language === 'en' ? 1 : 0.7 }}>EN</button>
            </div>
                        <MainMenu
              onLogout={handleLogout}
              onMiPerfil={() => setVista('perfil')}
              onVerOtroPerfil={() => setVista('perfilAjeno')}
              onDatosSalud={() => setVista('salud')}
              onPreferencias={handleOpenPreferences}
              onCambiarContrasena={() => setVista('cambiarClave')}
              language={language}
            />
          </div>
        </header>

        <main style={{ maxWidth: '720px', margin: '40px auto', padding: '0 16px' }}>
          {preferenceError && <p role="alert" style={{ color: URJC.rojo, marginBottom: '16px' }}>{preferenceError}</p>}
          {vista === 'perfil' && (
            <PerfilView
              session={session}
              onVolver={() => setVista('inicio')}
              // SCRUM-96 (Jaime): tras borrar la cuenta, cerrar sesión y volver al login
              onCuentaEliminada={handleLogout}
            />
          )}
          {vista === 'perfilAjeno' && <OtroPerfilView language={language} onVolver={() => setVista('inicio')} />}
          {vista === 'salud' && <SaludView onVolver={() => setVista('inicio')} language={language} unitSystem={unitSystem} />}
          {vista === 'preferencias' && <PreferenciasView session={session} onSave={handleSavePreferences} />}
          {vista === 'cambiarClave' && <ChangePasswordView language={language} onVolver={() => setVista('inicio')} />}

          {vista === 'inicio' && (
            <section style={{ ...tarjeta, padding: '28px' }}>
              <h2 style={{ marginTop: 0, color: URJC.rojo }}>{t('¡Sesión iniciada!')}</h2>
              <p>{t('Hola,')} <strong>{session.nombre}</strong> ({session.email}).</p>
              <p style={{ fontSize: '14px', color: URJC.textoSuave }}>
                {t('Selecciona')} <strong>"{t('Mi perfil')}"</strong> {t('en el menú desplegable superior para modificar tus datos personales, alergias y preferencias.')}
              </p>
            </section>
          )}
        </main>
      </div>
    );
  }

  return (
    <div className="login-page">
      <aside className="login-brand">
        <div className="login-brand-logo" aria-hidden="true">❤</div>
        <p className="login-brand-name">Healthy Life</p>
        <p className="login-brand-sub">URJC</p>
        <p className="login-brand-text">{t('Tu salud, tus rutinas y tu comunidad universitaria en un solo lugar.')}</p>
      </aside>
      <div className="login-panel">
      <div className="login-form">
      <h2 style={{ textAlign: 'center' }}>Healthy Life — URJC</h2>

      {isVerifying ? (
        <div style={{ textAlign: 'center', padding: '20px' }}>
      <p>{t('Verificando tu código...')}</p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
      <h3>{isRegister ? t('Crear Cuenta') : t('Control de Acceso')}</h3>

          {error && <p style={{ fontSize: '14px', margin: '0', color: '#d9534f' }}>{error}</p>}
          {successMessage && <p style={{ fontSize: '14px', margin: '0', color: '#5cb85c' }}>{successMessage}</p>}

          {verificationPending && (
            <>
              <p>{t('Introduce el código de verificación para')} {email}.</p>
              <input
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                placeholder={t('Código de verificación')}
                value={verificationCode}
                onChange={(event) => setVerificationCode(event.target.value.replace(/\D/g, '').slice(0, 4))}
                aria-label={t('Código de verificación')}
              />
              <button type="button" onClick={handleEmailVerification} disabled={verificationCode.length !== 4}>
                {t('Verificar código')}
              </button>
            </>
          )}

          {verificationPending && (
            <button
              type="button"
              onClick={handleResendEmail}
              style={{ padding: '8px', backgroundColor: '#f0ad4e', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}
            >
              {t('Ver instrucciones de verificación')}
            </button>
          )}

          {isRegister && (
            <input type="text" placeholder={t('Nombre y Apellidos')} value={nombre} onChange={(e) => setNombre(e.target.value)} style={{ padding: '8px' }} required />
          )}

          <input type="email" placeholder="Email" value={email} onChange={(e) => { setEmail(e.target.value); setError(''); }} style={{ padding: '8px' }} required />

          <input type="password" placeholder={t('Contraseña')} value={password} onChange={(e) => { setPassword(e.target.value); setError(''); }} style={{ padding: '8px' }} required />

          {isRegister && (
            <input type="password" placeholder={t('Confirmar Contraseña')} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} style={{ padding: '8px' }} required />
          )}

          {isRegister && (
            <>
              <label className="preference-question">
                <input className="preference-checkbox" type="checkbox" checked={hasAllergies} onChange={(e) => sethasAllergies(e.target.checked)} />
                {t('¿Tienes alergias o intolerancias?')}
              </label>
              {hasAllergies && (
                <textarea className="preference-field" placeholder={t('Indica tus alergias o intolerancias')} value={allergies} onChange={(e) => setAlergias(e.target.value)} required />
              )}

              <label className="preference-question">
                <input className="preference-checkbox" type="checkbox" checked={hasDietaryPreferences} onChange={(e) => sethasDietaryPreferences(e.target.checked)} />
                {t('¿Tienes preferencias dietéticas?')}
              </label>
              {hasDietaryPreferences && (
                <textarea className="preference-field" placeholder={t('Indica tus preferencias dietéticas')} value={dietaryPreferences} onChange={(e) => setPreferenciasDieteticas(e.target.value)} required />
              )}
            </>
          )}

          {isRegister && (
            <label className="preference-question">
              <input
                className="preference-checkbox"
                type="checkbox"
                checked={aceptaTerminos}
                onChange={(e) => {
                  e.currentTarget.setCustomValidity('');
                  setAceptaTerminos(e.target.checked);
                  setError('');
                }}
                onInvalid={(e) => e.currentTarget.setCustomValidity(t('Marca esta casilla para continuar.'))}
                required
              />
              {t('He leído y acepto los términos de uso y la política de privacidad')}
            </label>
          )}

          <button type="submit" style={{ padding: '10px', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}>
            {isRegister ? t('Registrarse') : t('Entrar')}
          </button>

          {/* BOTÓN INTERCEPTOR DE LA HU: Sólo aparece en la vista de Login */}
          {!isRegister && (
            <p 
              onClick={() => {
                setError('');
                setSuccessMessage('');
                setVista('recuperar');
              }} 
              style={{ textAlign: 'center', cursor: 'pointer', fontSize: '14px', color: '#0056b3', textDecoration: 'underline', margin: '4px 0 0' }}
            >
              {t('¿Olvidaste tu contraseña?')}
            </p>
          )}

          <p onClick={toggleForm} style={{ textAlign: 'center', cursor: 'pointer', fontSize: '14px', marginTop: '10px', textDecoration: 'underline' }}>
            {isRegister ? t('¿Ya tienes cuenta? Inicia sesión') : t('¿No tienes cuenta? Regístrate')}
          </p>
        </form>
      )}
      </div>
      </div>
    </div>
  );
}

// ==========================================
// NUEVO COMPONENTE AUXILIAR PARA LA HU DE RECUPERACIÓN
// ==========================================
function RecuperarClaveView({ onVolver, language }: { onVolver: () => void; language: Language }) {
  const t = (text: string) => translate(text, language);
  const [email, setEmail] = useState('');
  const [enviado, setEnviado] = useState(false);

  const manejarEnvio = (e: React.FormEvent) => {
    e.preventDefault();
    // Simulación por consola obligatoria de la práctica académica
    console.log(`[SIMULACIÓN SMTP] Enviando email a: ${email}`);
    console.log(`[SIMULACIÓN SMTP] URL generada: http://localhost:5173/reset?email=${encodeURIComponent(email)}`);
    setEnviado(true);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '12px' }}>
      <h3>{t('Recuperar Contraseña')}</h3>
      {!enviado ? (
        <form onSubmit={manejarEnvio} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <p style={{ margin: 0, fontSize: '14px', color: '#555', lineHeight: '1.4' }}>
            {t('Introduce tu dirección de correo electrónico para recibir un enlace de restablecimiento de contraseña.')}
          </p>
          <input
            type="email"
            placeholder={t('Introduce tu Email')}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            style={{ padding: '8px' }}
            required
          />
          <button type="submit" style={{ padding: '10px', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold', backgroundColor: '#c8102e', color: '#fff' }}>
            {t('Enviar enlace')}
          </button>
        </form>
      ) : (
        /* Cumple con el criterio de seguridad de tu imagen de no revelar si existe el correo */
        <div style={{ padding: '10px', backgroundColor: '#fdecef', borderRadius: '4px', borderLeft: '4px solid #c8102e' }}>
          <p style={{ margin: 0, fontSize: '14px', color: '#c8102e', fontWeight: 'bold' }}>
            {t('Si el correo está registrado, recibirás un enlace temporal para cambiar la clave.')}
          </p>
        </div>
      )}
      <p onClick={onVolver} style={{ textAlign: 'center', cursor: 'pointer', fontSize: '14px', marginTop: '10px', textDecoration: 'underline', color: '#555' }}>
        {t('Volver al Control de Acceso')}
      </p>
    </div>
  );
}

export default App;