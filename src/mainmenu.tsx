import { useState } from 'react';
import type { Language } from './context/AuthContext';
import { translate } from './i18n';

interface MainMenuProps {
  onLogout: () => void;
  onMiPerfil: () => void;
  onVerOtroPerfil: () => void;
  onDatosSalud: () => void;
  onPreferencias: () => void;
  onCambiarContrasena: () => void;
  language: Language;
}


// Desplegable "Mi cuenta", arriba a la derecha, con perfil (HU-08) y datos de salud (HU-10)
function MainMenu({
  onLogout,
  onMiPerfil,
  onVerOtroPerfil,
  onDatosSalud,
  onPreferencias,
  onCambiarContrasena,
  language,
}: MainMenuProps) {

  const [abierto, setAbierto] = useState(false);
  const t = (text: string) => translate(text, language);

  const elegirPerfil = () => {
    onMiPerfil();
    setAbierto(false);
  };

  const elegirSalud = () => {
    onDatosSalud();
    setAbierto(false);
  };

  const elegirPreferencias = () => {
    onPreferencias();
    setAbierto(false);
  };

  const opcion = {
    display: 'block',
    width: '100%',
    padding: '10px 14px',
    border: 'none',
    background: 'none',
    textAlign: 'left' as const,
    cursor: 'pointer',
    fontSize: '15px',
    color: '#222',
  };

  return (
    <div style={{ position: 'relative' }}>
      <button
        type="button"
        onClick={() => setAbierto(!abierto)}
        aria-expanded={abierto}
        style={{
          padding: '8px 14px',
          border: '1px solid #fff',
          borderRadius: '6px',
          background: 'transparent',
          color: '#fff',
          cursor: 'pointer',
          fontWeight: 'bold',
        }}
      >
        {t('Mi cuenta')} ▾
      </button>

      {abierto && (
        <div
          style={{
            position: 'absolute',
            top: '100%',
            right: 0,
            marginTop: '6px',
            minWidth: '200px',
            background: '#fff',
            border: '1px solid #ddd',
            borderRadius: '8px',
            boxShadow: '0 6px 18px rgba(0,0,0,0.15)',
            overflow: 'hidden',
            zIndex: 10,
          }}
        >
          <button type="button" onClick={elegirPerfil} style={opcion}>
            {t('Mi perfil')}
          </button>
          <button type="button" onClick={() => { onVerOtroPerfil(); setAbierto(false); }} style={opcion}>
            {t('Ver otro perfil')}
          </button>
          <button type="button" onClick={elegirSalud} style={opcion}>
            {t('Datos básicos de salud')}
          </button>
                    <button type="button" onClick={elegirPreferencias} style={opcion}>
            {t('Idioma y unidades')}
          </button>
          <button type="button" onClick={() => { onCambiarContrasena(); setAbierto(false); }} style={opcion}>
            {t('Cambiar contraseña')}
          </button>
          <div style={{ height: '1px', background: '#eee' }} />
          <button type="button" onClick={onLogout} style={{ ...opcion, color: '#c8102e' }}>
            {t('Cerrar sesión')}
          </button>
        </div>
      )}
    </div>
  );
}

export default MainMenu;
