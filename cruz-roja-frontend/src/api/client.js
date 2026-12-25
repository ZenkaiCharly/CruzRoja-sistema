import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || (import.meta.env.PROD ? '/api' : 'http://localhost:4000/api');

const api = axios.create({ baseURL: API_URL, timeout: 60000 });

// Agrega el token JWT a cada petición, si existe.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('cr_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Si el token expiró o es inválido, limpia la sesión y manda al login.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('cr_token');
      localStorage.removeItem('cr_usuario');
      if (!window.location.pathname.startsWith('/login')) {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// Extrae un mensaje de error legible desde cualquier respuesta del backend.
export function mensajeError(err, fallback = 'Ocurrió un error inesperado.') {
  return err?.response?.data?.error || err?.message || fallback;
}

export default api;
