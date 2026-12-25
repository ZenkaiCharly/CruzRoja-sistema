import api from './client';

export const listarUsuarios = () => api.get('/usuarios').then((r) => r.data);
export const obtenerUsuario = (id) => api.get(`/usuarios/${id}`).then((r) => r.data);
export const crearUsuario = (data) => api.post('/usuarios', data).then((r) => r.data);
export const actualizarUsuario = (id, data) => api.put(`/usuarios/${id}`, data).then((r) => r.data);
export const cambiarContrasena = (id, contrasena) =>
  api.put(`/usuarios/${id}/contrasena`, { contrasena }).then((r) => r.data);
export const asignarRoles = (id, rol_ids) => api.put(`/usuarios/${id}/roles`, { rol_ids }).then((r) => r.data);
export const eliminarUsuario = (id) => api.delete(`/usuarios/${id}`).then((r) => r.data);
