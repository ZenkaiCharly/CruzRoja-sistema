import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Spinner from './Spinner';
import EmptyState from './EmptyState';

export default function ProtectedRoute({ children }) {
  const { usuario, menu, cargando } = useAuth();
  const { pathname } = useLocation();

  if (cargando) {
    return (
      <div style={{ display: 'flex', minHeight: '100vh', alignItems: 'center', justifyContent: 'center' }}>
        <Spinner etiqueta="Verificando sesión…" />
      </div>
    );
  }

  if (!usuario) {
    return <Navigate to="/login" replace />;
  }

  if (pathname !== '/' && !menu.some((item) => pathname === item.ruta || pathname.startsWith(`${item.ruta}/`))) {
    return <EmptyState titulo="Acceso restringido" descripcion="Tu cuenta no tiene acceso a este modulo." />;
  }

  return children;
}
