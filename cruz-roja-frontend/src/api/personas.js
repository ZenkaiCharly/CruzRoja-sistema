import api from './client';
import { comprimirImagen } from './comprimir';

export const listarPersonas = (params = {}) => api.get('/personas', { params }).then((r) => r.data);
export const obtenerPersona = (id) => api.get(`/personas/${id}`).then((r) => r.data);
export const crearPersona = (data) => api.post('/personas', data).then((r) => r.data);
export const actualizarPersona = (id, data) => api.put(`/personas/${id}`, data).then((r) => r.data);
export const eliminarPersona = (id) => api.delete(`/personas/${id}`).then((r) => r.data);

/**
 * Sub-recursos anidados de una persona: contactos, documentos, licencias,
 * capacitaciones, incapacidades, evaluaciones, reconocimientos, incidentes.
 * Todos siguen el mismo patrón REST bajo /personas/:personaId/<recurso>,
 * así que se maneja con un solo set de funciones genéricas.
 */
export const listarSubrecurso = (personaId, recurso) =>
  api.get(`/personas/${personaId}/${recurso}`).then((r) => r.data);

export const crearSubrecurso = (personaId, recurso, data) =>
  api.post(`/personas/${personaId}/${recurso}`, data).then((r) => r.data);

export const eliminarSubrecurso = (personaId, recurso, id) =>
  api.delete(`/personas/${personaId}/${recurso}/${id}`).then((r) => r.data);

// El archivo sube directo a R2 con un enlace firmado; después se registra en la API.
export const subirDocumento = async (personaId, { tipo_documento_id, nota, archivo }) => {
  const final = await comprimirImagen(archivo);
  if (final.size > 10 * 1024 * 1024) throw new Error('El archivo supera los 10 MB.');
  const ruta = `/personas/${personaId}/documentos`;
  const { data } = await api.post(`${ruta}/subida`, { tipo_mime: final.type, tamano: final.size });
  const res = await fetch(data.url, { method: 'PUT', headers: { 'Content-Type': final.type }, body: final });
  if (!res.ok) throw new Error('No se pudo subir el archivo al almacenamiento.');
  const registro = { tipo_documento_id, nota, clave: data.clave, nombre_archivo: final.name };
  return api.post(ruta, registro).then((r) => r.data);
};

export const abrirDocumentoPdf = async (personaId, documentoId) => {
  const { data } = await api.get(`/personas/${personaId}/documentos/${documentoId}/archivo`);
  const enlace = document.createElement('a');
  enlace.href = data.url;
  enlace.target = '_blank';
  enlace.rel = 'noreferrer';
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();
};

// Descarga el expediente completo en PDF y dispara la descarga en el navegador.
export const descargarExpedientePdf = async (personaId, nombreArchivo) => {
  const respuesta = await api.get(`/personas/${personaId}/pdf`, { responseType: 'blob' });
  const url = window.URL.createObjectURL(new Blob([respuesta.data], { type: 'application/pdf' }));
  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = nombreArchivo || 'expediente.pdf';
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();
  window.URL.revokeObjectURL(url);
};

// Descarga la plantilla Excel de importación.
export const descargarPlantillaExcel = async () => {
  const respuesta = await api.get('/personas/importar/plantilla', { responseType: 'blob' });
  const url = window.URL.createObjectURL(new Blob([respuesta.data]));
  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = 'plantilla-personas.xlsx';
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();
  window.URL.revokeObjectURL(url);
};

// Sube un Excel con varias personas para crearlas en lote.
export const importarPersonasExcel = (archivo) => {
  const form = new FormData();
  form.append('archivo', archivo);
  return api.post('/personas/importar', form).then((r) => r.data);
};
