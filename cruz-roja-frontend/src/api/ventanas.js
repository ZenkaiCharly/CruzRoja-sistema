import api from './client';

export const listarVentanas = () => api.get('/ventanas').then((r) => r.data);
export const crearVentana = (data) => api.post('/ventanas', data).then((r) => r.data);
export const actualizarVentana = (id, data) => api.put(`/ventanas/${id}`, data).then((r) => r.data);
export const eliminarVentana = (id) => api.delete(`/ventanas/${id}`).then((r) => r.data);
