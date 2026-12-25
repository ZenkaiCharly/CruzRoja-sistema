import api from './client';

export const listarInventario = (params = {}) => api.get('/inventario', { params }).then((r) => r.data);
export const obtenerItemInventario = (id) => api.get(`/inventario/${id}`).then((r) => r.data);
export const crearItemInventario = (data) => api.post('/inventario', data).then((r) => r.data);
export const actualizarItemInventario = (id, data) => api.put(`/inventario/${id}`, data).then((r) => r.data);
export const eliminarItemInventario = (id) => api.delete(`/inventario/${id}`).then((r) => r.data);

export const listarMovimientos = (inventarioId) =>
  api.get(`/inventario/${inventarioId}/movimientos`).then((r) => r.data);

export const registrarMovimiento = (inventarioId, data) =>
  api.post(`/inventario/${inventarioId}/movimientos`, data).then((r) => r.data);
