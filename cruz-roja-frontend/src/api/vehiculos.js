import api from './client';

export const listarVehiculos = () => api.get('/vehiculos').then((r) => r.data);
export const obtenerVehiculo = (id) => api.get(`/vehiculos/${id}`).then((r) => r.data);
export const crearVehiculo = (data) => api.post('/vehiculos', data).then((r) => r.data);
export const actualizarVehiculo = (id, data) => api.put(`/vehiculos/${id}`, data).then((r) => r.data);
export const eliminarVehiculo = (id) => api.delete(`/vehiculos/${id}`).then((r) => r.data);
