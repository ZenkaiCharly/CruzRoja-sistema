import api from './client';

export const login = (nombre_usuario, contrasena, captcha) =>
  api.post('/auth/login', { nombre_usuario, contrasena, captcha }).then((r) => r.data);

export const obtenerPerfil = () => api.get('/auth/me').then((r) => r.data);

export const obtenerMenu = () => api.get('/auth/menu').then((r) => r.data);
