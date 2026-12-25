import api from './client';

export const listarRoles = () => api.get('/roles').then((r) => r.data);
export const crearRol = (data) => api.post('/roles', data).then((r) => r.data);
export const actualizarRol = (id, data) => api.put(`/roles/${id}`, data).then((r) => r.data);
export const eliminarRol = (id) => api.delete(`/roles/${id}`).then((r) => r.data);

export const obtenerPermisosRol = (id) => api.get(`/roles/${id}/permisos`).then((r) => r.data);
export const guardarPermisosRol = (id, permisos) => api.put(`/roles/${id}/permisos`, permisos).then((r) => r.data);
