import api from './client';

export const listarInventarioLimpieza = (params = {}) =>
  api.get('/limpieza/inventario', { params }).then((r) => r.data);
export const crearInventarioLimpieza = (data) => api.post('/limpieza/inventario', data).then((r) => r.data);
export const actualizarInventarioLimpieza = (id, data) => api.put(`/limpieza/inventario/${id}`, data).then((r) => r.data);
export const eliminarInventarioLimpieza = (id) => api.delete(`/limpieza/inventario/${id}`).then((r) => r.data);

export const obtenerResumenLimpieza = (params = {}) =>
  api.get('/limpieza/resumen', { params }).then((r) => r.data);

export const listarAsignacionesLimpieza = (params = {}) =>
  api.get('/limpieza/asignaciones', { params }).then((r) => r.data);
export const crearAsignacionLimpieza = (data) => api.post('/limpieza/asignaciones', data).then((r) => r.data);
export const actualizarAsignacionLimpieza = (id, data) => api.put(`/limpieza/asignaciones/${id}`, data).then((r) => r.data);
export const eliminarAsignacionLimpieza = (id) => api.delete(`/limpieza/asignaciones/${id}`).then((r) => r.data);

export const listarReportesLimpieza = (params = {}) =>
  api.get('/limpieza/reportes', { params }).then((r) => r.data);
export const crearReporteLimpieza = (data) => api.post('/limpieza/reportes', data).then((r) => r.data);
export const actualizarReporteLimpieza = (id, data) => api.put(`/limpieza/reportes/${id}`, data).then((r) => r.data);
export const eliminarReporteLimpieza = (id) => api.delete(`/limpieza/reportes/${id}`).then((r) => r.data);
