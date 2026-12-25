// Configura columnas de tabla y campos de formulario para cada sub-recurso
// del expediente de una persona. Centralizarlo acá evita repetir la misma
// estructura (tabla + formulario + alta + baja) ocho veces.
import { abrirDocumentoPdf } from '../../api/personas';

export const CONFIG_CONTACTOS = {
  recurso: 'contactos',
  tituloSingular: 'Contacto',
  puedeEliminar: true,
  columnas: [
    { clave: 'nombre', encabezado: 'Nombre' },
    { clave: 'parentesco', encabezado: 'Parentesco' },
    { clave: 'telefono', encabezado: 'Teléfono' },
  ],
  campos: [
    { name: 'nombre', label: 'Nombre completo', type: 'text', required: true, span: 2 },
    { name: 'parentesco', label: 'Parentesco', type: 'text', required: true },
    { name: 'telefono', label: 'Teléfono', type: 'text', required: true },
  ],
};

function columnaPdf(fila) {
  if (!fila.ruta_archivo || !fila.documento_id) return <span className="text-muted">Sin PDF</span>;
  return (
    <button type="button" className="btn-link" onClick={() => abrirDocumentoPdf(fila.persona_id, fila.documento_id)}>
      Ver PDF
    </button>
  );
}

export const CONFIG_LICENCIAS = {
  recurso: 'licencias',
  tituloSingular: 'Licencia',
  puedeEliminar: true,
  tipoDocumentoNombre: 'Licencia de Conducir',
  columnas: [
    { clave: 'tipo_licencia', encabezado: 'Tipo' },
    { clave: 'numero_licencia', encabezado: 'Número' },
    { clave: 'fecha_emision', encabezado: 'Emisión' },
    {
      clave: 'fecha_vencimiento',
      encabezado: 'Vencimiento',
      render: (f) => {
        const dias = Math.ceil((new Date(f.fecha_vencimiento) - new Date()) / 86400000);
        const cerca = dias <= 30;
        return <span className={cerca ? 'badge badge-warning' : undefined}>{f.fecha_vencimiento}</span>;
      },
    },
    { clave: 'ruta_archivo', encabezado: 'PDF', render: columnaPdf },
  ],
  campos: [
    { name: 'tipo_licencia_id', label: 'Tipo de licencia', type: 'catalogo', catalogo: 'tipos-licencia', catalogoEtiqueta: 'codigo', required: true },
    { name: 'numero_licencia', label: 'Número de licencia', type: 'text', required: true },
    { name: 'fecha_emision', label: 'Fecha de emisión', type: 'date', required: true },
    { name: 'fecha_vencimiento', label: 'Fecha de vencimiento', type: 'date', required: true },
    { name: 'archivo', label: 'Copia de la licencia en PDF (opcional)', type: 'file', span: 2 },
  ],
};

export const CONFIG_CAPACITACIONES = {
  recurso: 'capacitaciones',
  tituloSingular: 'Capacitación',
  puedeEliminar: true,
  tipoDocumentoNombre: 'Título de Capacitación',
  columnas: [
    { clave: 'capacitacion', encabezado: 'Capacitación' },
    { clave: 'institucion', encabezado: 'Institución' },
    { clave: 'fecha_realizada', encabezado: 'Realizada' },
    { clave: 'fecha_vencimiento', encabezado: 'Vence', render: (f) => f.fecha_vencimiento || 'No vence' },
    { clave: 'ruta_archivo', encabezado: 'Título (PDF)', render: columnaPdf },
  ],
  campos: [
    { name: 'capacitacion_id', label: 'Capacitación', type: 'catalogo', catalogo: 'capacitaciones', required: true, span: 2 },
    { name: 'institucion', label: 'Institución que impartió', type: 'text' },
    { name: 'fecha_realizada', label: 'Fecha realizada', type: 'date', required: true },
    { name: 'archivo', label: 'Título / certificado en PDF (opcional)', type: 'file', span: 2 },
  ],
};

export const CONFIG_INCAPACIDADES = {
  recurso: 'incapacidades',
  tituloSingular: 'Incapacidad',
  puedeEliminar: false,
  tipoDocumentoNombre: 'Incapacidad',
  columnas: [
    { clave: 'fecha_inicio', encabezado: 'Inicio' },
    { clave: 'fecha_fin', encabezado: 'Fin' },
    { clave: 'motivo', encabezado: 'Motivo' },
    { clave: 'ruta_archivo', encabezado: 'PDF', render: columnaPdf },
  ],
  campos: [
    { name: 'fecha_inicio', label: 'Fecha de inicio', type: 'date', required: true },
    { name: 'fecha_fin', label: 'Fecha de fin', type: 'date', required: true },
    { name: 'motivo', label: 'Motivo', type: 'textarea', span: 2 },
    { name: 'archivo', label: 'Documento de incapacidad en PDF (opcional)', type: 'file', span: 2 },
  ],
};

export const CONFIG_EVALUACIONES = {
  recurso: 'evaluaciones',
  tituloSingular: 'Evaluación',
  puedeEliminar: false,
  columnas: [
    { clave: 'fecha_evaluacion', encabezado: 'Fecha' },
    { clave: 'puntaje', encabezado: 'Puntaje' },
    { clave: 'comentarios', encabezado: 'Comentarios' },
  ],
  campos: [
    { name: 'fecha_evaluacion', label: 'Fecha de evaluación', type: 'date', required: true },
    { name: 'puntaje', label: 'Puntaje (0-100)', type: 'number', min: 0 },
    { name: 'comentarios', label: 'Comentarios', type: 'textarea', span: 2 },
  ],
};

export const CONFIG_RECONOCIMIENTOS = {
  recurso: 'reconocimientos',
  tituloSingular: 'Reconocimiento',
  puedeEliminar: false,
  columnas: [
    { clave: 'tipo_reconocimiento', encabezado: 'Tipo' },
    { clave: 'descripcion', encabezado: 'Descripción' },
    { clave: 'fecha', encabezado: 'Fecha' },
  ],
  campos: [
    { name: 'tipo_reconocimiento_id', label: 'Tipo de reconocimiento', type: 'catalogo', catalogo: 'tipos-reconocimiento', required: true },
    { name: 'fecha', label: 'Fecha', type: 'date', required: true },
    { name: 'descripcion', label: 'Descripción', type: 'textarea', required: true, span: 2 },
  ],
};

export const CONFIG_INCIDENTES = {
  recurso: 'incidentes',
  tituloSingular: 'Incidente',
  puedeEliminar: false,
  columnas: [
    { clave: 'tipo_incidente', encabezado: 'Tipo' },
    { clave: 'descripcion', encabezado: 'Descripción' },
    { clave: 'fecha', encabezado: 'Fecha' },
    { clave: 'resolucion', encabezado: 'Resolución', render: (f) => f.resolucion || '—' },
  ],
  campos: [
    { name: 'tipo_incidente_id', label: 'Tipo de incidente', type: 'catalogo', catalogo: 'tipos-incidente', required: true },
    { name: 'fecha', label: 'Fecha', type: 'date', required: true },
    { name: 'descripcion', label: 'Descripción', type: 'textarea', required: true, span: 2 },
    { name: 'resolucion', label: 'Resolución', type: 'textarea', span: 2 },
  ],
};
