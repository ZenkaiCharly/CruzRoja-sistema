import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import * as authApi from '../api/auth';

const AuthContext = createContext(null);

const INACTIVIDAD_MS = 15 * 60 * 1000;
const marcarActividad = () => localStorage.setItem('cr_actividad', String(Date.now()));
const sesionVencida = () => Date.now() - Number(localStorage.getItem('cr_actividad') || Date.now()) > INACTIVIDAD_MS;

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('cr_usuario') || 'null');
    } catch {
      localStorage.removeItem('cr_usuario');
      return null;
    }
  });
  const [menu, setMenu] = useState([]);
  const [cargando, setCargando] = useState(true);

  const cargarMenu = useCallback(async () => {
    try {
      const items = await authApi.obtenerMenu();
      setMenu(items);
    } catch {
      setMenu([]);
    }
  }, []);

  useEffect(() => {
    let activo = true;
    if (sesionVencida()) localStorage.removeItem('cr_token');
    const token = localStorage.getItem('cr_token');
    if (token) {
      Promise.all([authApi.obtenerPerfil(), authApi.obtenerMenu()])
        .then(([perfil, items]) => {
          if (!activo) return;
          setUsuario(perfil);
          localStorage.setItem('cr_usuario', JSON.stringify(perfil));
          setMenu(items);
        })
        .catch(() => {
          if (!activo) return;
          localStorage.removeItem('cr_token');
          localStorage.removeItem('cr_usuario');
          setUsuario(null);
          setMenu([]);
        })
        .finally(() => { if (activo) setCargando(false); });
    } else {
      setUsuario(null);
      setCargando(false);
    }
    return () => { activo = false; };
  }, []);

  // La marca vive en localStorage para que cuente la actividad de cualquier pestaña.
  useEffect(() => {
    if (!usuario) return undefined;
    marcarActividad();
    const eventos = ['pointerdown', 'keydown', 'scroll', 'mousemove'];
    const registrar = () => { if (!sesionVencida()) marcarActividad(); };
    eventos.forEach((e) => window.addEventListener(e, registrar, { passive: true, capture: true }));
    const revision = setInterval(() => {
      if (!sesionVencida()) return;
      localStorage.removeItem('cr_token');
      localStorage.removeItem('cr_usuario');
      window.location.assign('/login');
    }, 30000);
    return () => {
      clearInterval(revision);
      eventos.forEach((e) => window.removeEventListener(e, registrar, { capture: true }));
    };
  }, [usuario]);

  const iniciarSesion = async (nombre_usuario, contrasena, captcha) => {
    const { token, usuario: datosUsuario } = await authApi.login(nombre_usuario, contrasena, captcha);
    marcarActividad();
    localStorage.setItem('cr_token', token);
    localStorage.setItem('cr_usuario', JSON.stringify(datosUsuario));
    setUsuario(datosUsuario);
    await cargarMenu();
    return datosUsuario;
  };

  const cerrarSesion = () => {
    localStorage.removeItem('cr_token');
    localStorage.removeItem('cr_usuario');
    setUsuario(null);
    setMenu([]);
  };

  const tieneRol = (nombreRol) => usuario?.roles?.includes(nombreRol);

  return (
    <AuthContext.Provider value={{ usuario, menu, cargando, iniciarSesion, cerrarSesion, tieneRol }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
