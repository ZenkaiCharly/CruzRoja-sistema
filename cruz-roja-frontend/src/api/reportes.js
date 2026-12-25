import api from './client';

export const obtenerResumenReportes = () => api.get('/reportes/resumen').then((r) => r.data);

export const listarBitacora = (params = {}) => api.get('/bitacora', { params }).then((r) => r.data);
