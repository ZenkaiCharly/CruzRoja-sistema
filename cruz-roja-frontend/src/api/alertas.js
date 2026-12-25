import api from './client';

export const obtenerResumenAlertas = () => api.get('/alertas/resumen').then((r) => r.data);
