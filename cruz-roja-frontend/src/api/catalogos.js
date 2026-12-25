import api from './client';

export const CATALOGOS = [
  { clave: 'tipos-persona', etiqueta: 'Tipos de persona', columnas: ['nombre'] },
  { clave: 'niveles-escolaridad', etiqueta: 'Niveles de escolaridad', columnas: ['nombre'] },
  { clave: 'puestos', etiqueta: 'Puestos (Permanentes)', columnas: ['nombre'] },
  { clave: 'secciones-voluntariado', etiqueta: 'Secciones de voluntariado', columnas: ['nombre'] },
  { clave: 'estados-persona', etiqueta: 'Estados de persona', columnas: ['nombre'] },
  { clave: 'tipos-licencia', etiqueta: 'Tipos de licencia', columnas: ['codigo'] },
  { clave: 'tipos-documento', etiqueta: 'Tipos de documento', columnas: ['nombre'] },
  { clave: 'tipos-reconocimiento', etiqueta: 'Tipos de reconocimiento', columnas: ['nombre'] },
  { clave: 'tipos-incidente', etiqueta: 'Tipos de incidente', columnas: ['nombre'] },
  { clave: 'tipos-alerta', etiqueta: 'Tipos de alerta', columnas: ['nombre'] },
  {
    clave: 'capacitaciones',
    etiqueta: 'Capacitaciones',
    columnas: ['nombre', 'descripcion', 'requiere_recertificacion', 'vigencia_meses'],
  },
  { clave: 'categorias-inventario', etiqueta: 'Categorías de inventario', columnas: ['nombre'] },
  {
    clave: 'proveedores',
    etiqueta: 'Proveedores',
    columnas: ['nombre', 'telefono', 'correo', 'direccion', 'activo'],
  },
  { clave: 'tipos-movimiento-inventario', etiqueta: 'Tipos de movimiento', columnas: ['nombre'] },
];

export const listarCatalogo = (clave) => api.get(`/catalogos/${clave}`).then((r) => r.data);
export const crearItemCatalogo = (clave, data) => api.post(`/catalogos/${clave}`, data).then((r) => r.data);
export const actualizarItemCatalogo = (clave, id, data) =>
  api.put(`/catalogos/${clave}/${id}`, data).then((r) => r.data);
export const eliminarItemCatalogo = (clave, id) => api.delete(`/catalogos/${clave}/${id}`).then((r) => r.data);
