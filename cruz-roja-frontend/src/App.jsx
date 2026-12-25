import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';
import Spinner from './components/Spinner';

import Login from './pages/Login';

const Dashboard = lazy(() => import('./pages/Dashboard'));
const PersonasList = lazy(() => import('./pages/personas/PersonasList'));
const PersonaDetalle = lazy(() => import('./pages/personas/PersonaDetalle'));
const InventarioList = lazy(() => import('./pages/inventario/InventarioList'));
const InventarioDetalle = lazy(() => import('./pages/inventario/InventarioDetalle'));
const UsuariosList = lazy(() => import('./pages/usuarios/UsuariosList'));
const RolesList = lazy(() => import('./pages/roles/RolesList'));
const VentanasList = lazy(() => import('./pages/ventanas/VentanasList'));
const CatalogosManager = lazy(() => import('./pages/catalogos/CatalogosManager'));
const VehiculosList = lazy(() => import('./pages/vehiculos/VehiculosList'));
const Reportes = lazy(() => import('./pages/reportes/Reportes'));
const AuditoriaList = lazy(() => import('./pages/auditoria/AuditoriaList'));
const LimpiezaInventario = lazy(() => import('./pages/limpieza/LimpiezaInventario'));
const LimpiezaReportes = lazy(() => import('./pages/limpieza/LimpiezaReportes'));

function CargandoRuta() {
  return (
    <div style={{ display: 'flex', minHeight: '55vh', alignItems: 'center', justifyContent: 'center' }}>
      <Spinner etiqueta="Cargando modulo..." />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <Suspense fallback={<CargandoRuta />}>
            <Routes>
              <Route path="/login" element={<Login />} />

              <Route
                path="/"
                element={
                  <ProtectedRoute>
                    <Layout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<Dashboard />} />
                <Route path="personas" element={<PersonasList />} />
                <Route path="personas/:id" element={<PersonaDetalle />} />
                <Route path="inventario" element={<InventarioList />} />
                <Route path="inventario/:id" element={<InventarioDetalle />} />
                <Route path="usuarios" element={<UsuariosList />} />
                <Route path="roles" element={<RolesList />} />
                <Route path="ventanas" element={<VentanasList />} />
                <Route path="catalogos" element={<CatalogosManager />} />
                <Route path="vehiculos" element={<VehiculosList />} />
                <Route path="limpieza-inventario" element={<LimpiezaInventario />} />
                <Route path="limpieza-reportes" element={<LimpiezaReportes />} />
                <Route path="reportes" element={<Reportes />} />
                <Route path="auditoria" element={<AuditoriaList />} />
              </Route>
            </Routes>
          </Suspense>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
