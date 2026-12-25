import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import * as authApi from '../api/auth';

const AuthContext = createContext(null);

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

  const iniciarSesion = async (nombre_usuario, contrasena) => {
    const { token, usuario: datosUsuario } = await authApi.login(nombre_usuario, contrasena);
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
