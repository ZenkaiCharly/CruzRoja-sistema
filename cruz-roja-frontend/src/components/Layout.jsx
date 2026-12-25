import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Icon from './Icon';

const ENLACES_FIJOS = [{ nombre: 'Inicio', ruta: '/', icono: 'dashboard' }];

export default function Layout() {
  const { usuario, menu, cerrarSesion } = useAuth();
  const navigate = useNavigate();
  const [sidebarAbierta, setSidebarAbierta] = useState(() => localStorage.getItem('cr_sidebar') !== 'cerrada');

  const salir = () => {
    cerrarSesion();
    navigate('/login');
  };

  const alternarSidebar = () => {
    setSidebarAbierta((abierta) => {
      const siguiente = !abierta;
      localStorage.setItem('cr_sidebar', siguiente ? 'abierta' : 'cerrada');
      return siguiente;
    });
  };

  const enlaces = [...ENLACES_FIJOS, ...menu.map((v) => ({ nombre: v.nombre, ruta: v.ruta, icono: v.icono }))];

  return (
    <div className={`app-shell ${sidebarAbierta ? 'sidebar-open' : 'sidebar-collapsed'}`}>
      <aside className="sidebar">
        <div className="sidebar-brand">
          <div className="sidebar-brand-row">
            <div className="brand-mark">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round">
                <path d="M12 5v14M5 12h14" />
              </svg>
            </div>

            <div className="sidebar-title">
              <div className="sidebar-title-main">Cruz Roja</div>
              <div className="sidebar-title-sub">EXPEDIENTE DIGITAL</div>
            </div>

            <button
              className="sidebar-toggle sidebar-toggle-inside"
              type="button"
              onClick={alternarSidebar}
              aria-label={sidebarAbierta ? 'Ocultar navegacion' : 'Mostrar navegacion'}
              title={sidebarAbierta ? 'Ocultar navegacion' : 'Mostrar navegacion'}
            >
              <Icon name={sidebarAbierta ? 'collapse' : 'expand'} size={17} />
            </button>
          </div>

          <svg className="pulse-line sidebar-pulse" viewBox="0 0 220 20">
            <path d="M0 10 L60 10 L72 2 L84 18 L96 10 L220 10" />
          </svg>
        </div>

        <nav className="sidebar-nav">
          {enlaces.map((item) => (
            <NavLink key={item.ruta} to={item.ruta} end={item.ruta === '/'} className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`} title={item.nombre}>
              <Icon name={item.icono} size={18} />
              <span className="sidebar-link-text">{item.nombre}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-user">
          <div className="sidebar-user-name">{usuario?.nombre_usuario}</div>
          <div className="sidebar-user-role">{usuario?.roles?.join(', ') || 'Sin rol asignado'}</div>
          <button className="btn btn-secondary btn-sm sidebar-logout" onClick={salir} title="Cerrar sesion">
            <Icon name="logout" size={15} />
            <span className="sidebar-link-text">Cerrar sesion</span>
          </button>
        </div>
      </aside>

      {sidebarAbierta && <button className="sidebar-backdrop" type="button" aria-label="Cerrar navegacion" onClick={alternarSidebar} />}

      <main className="app-main">
        <button
          className="sidebar-toggle main-sidebar-toggle"
          type="button"
          onClick={alternarSidebar}
          aria-label={sidebarAbierta ? 'Ocultar navegacion' : 'Mostrar navegacion'}
          title={sidebarAbierta ? 'Ocultar navegacion' : 'Mostrar navegacion'}
        >
          <Icon name="menu" size={18} />
        </button>
        <Outlet />
      </main>
    </div>
  );
}
