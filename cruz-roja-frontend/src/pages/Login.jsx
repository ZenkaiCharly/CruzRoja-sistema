import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Captcha, { CLAVE_CAPTCHA } from '../components/Captcha';

export default function Login() {
  const { iniciarSesion } = useAuth();
  const navigate = useNavigate();
  const [nombre_usuario, setUsuario] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [captcha, setCaptcha] = useState('');
  const [intento, setIntento] = useState(0); // cada token sirve una sola vez

  const manejarSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setEnviando(true);
    try {
      await iniciarSesion(nombre_usuario, contrasena, captcha);
      navigate('/');
    } catch (err) {
      setError(err?.response?.data?.error || 'No se pudo iniciar sesión.');
      setCaptcha('');
      setIntento((n) => n + 1);
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'var(--rc-ink)',
        padding: 20,
      }}
    >
      <div className="card" style={{ width: '100%', maxWidth: 380, padding: '36px 32px', background: 'var(--rc-paper)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: 8,
              background: 'var(--rc-red)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round">
              <path d="M12 5v14M5 12h14" />
            </svg>
          </div>
          <h1 style={{ fontSize: 19 }}>Cruz Roja</h1>
        </div>
        <p className="text-muted" style={{ fontSize: 13, marginBottom: 22 }}>
          Expediente Digital — acceso interno
        </p>

        <svg className="pulse-line" viewBox="0 0 220 20" style={{ marginBottom: 22 }}>
          <path d="M0 10 L60 10 L72 2 L84 18 L96 10 L220 10" />
        </svg>

        <form onSubmit={manejarSubmit}>
          <div className="field">
            <label htmlFor="usuario">Usuario</label>
            <input
              id="usuario"
              type="text"
              autoComplete="username"
              value={nombre_usuario}
              onChange={(e) => setUsuario(e.target.value)}
              required
              autoFocus
            />
          </div>
          <div className="field">
            <label htmlFor="contrasena">Contraseña</label>
            <input
              id="contrasena"
              type="password"
              autoComplete="current-password"
              value={contrasena}
              onChange={(e) => setContrasena(e.target.value)}
              required
            />
          </div>

          <Captcha key={intento} onToken={setCaptcha} />

          {error && <p className="error-text">{error}</p>}

          <button type="submit" className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', marginTop: 6 }} disabled={enviando || (Boolean(CLAVE_CAPTCHA) && !captcha)}>
            {enviando ? 'Ingresando…' : 'Ingresar'}
          </button>
        </form>
      </div>
    </div>
  );
}
