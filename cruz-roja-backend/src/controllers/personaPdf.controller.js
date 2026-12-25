const PDFDocument = require('pdfkit');
const pool = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');

function seccion(doc, titulo) {
  doc.moveDown(0.8);
  doc.fontSize(13).fillColor('#c8102e').font('Helvetica-Bold').text(titulo);
  doc.moveTo(doc.x, doc.y + 2).lineTo(545, doc.y + 2).strokeColor('#c8102e').stroke();
  doc.moveDown(0.4);
  doc.fillColor('#1c1b1f').font('Helvetica').fontSize(10);
}

function fila(doc, etiqueta, valor) {
  doc.font('Helvetica-Bold').text(`${etiqueta}: `, { continued: true }).font('Helvetica').text(valor || '—');
}

function tablaSimple(doc, filas, columnas) {
  if (filas.length === 0) {
    doc.font('Helvetica-Oblique').fillColor('#726f68').text('Sin registros.');
    doc.fillColor('#1c1b1f').font('Helvetica');
    return;
  }
  filas.forEach((f) => {
    const linea = columnas.map((c) => `${c.etiqueta}: ${f[c.campo] ?? '—'}`).join('   |   ');
    doc.text(`• ${linea}`);
  });
}

// GET /api/personas/:personaId/pdf
const generarPdf = asyncHandler(async (req, res) => {
  const personaId = req.params.personaId;

  const { rows: personaRows } = await pool.query(
    `SELECT p.*, tp.nombre AS tipo_persona, ne.nombre AS escolaridad, pu.nombre AS puesto,
            sv.nombre AS seccion_voluntariado, ep.nombre AS estado
       FROM expediente.personas p
       LEFT JOIN expediente.tipos_persona tp ON tp.id = p.tipo_persona_id
       LEFT JOIN expediente.niveles_escolaridad ne ON ne.id = p.escolaridad_id
       LEFT JOIN expediente.puestos pu ON pu.id = p.puesto_id
       LEFT JOIN expediente.secciones_voluntariado sv ON sv.id = p.seccion_voluntariado_id
       LEFT JOIN expediente.estados_persona ep ON ep.id = p.estado_id
      WHERE p.id = $1`,
    [personaId]
  );

  if (personaRows.length === 0) return res.status(404).json({ error: 'Persona no encontrada.' });
  const persona = personaRows[0];

  const [contactos, licencias, capacitaciones, incapacidades, evaluaciones, reconocimientos, incidentes] = await Promise.all([
    pool.query(`SELECT * FROM expediente.contactos_emergencia WHERE persona_id = $1`, [personaId]),
    pool.query(
      `SELECT l.*, tl.codigo AS tipo_licencia FROM expediente.licencias_conducir l
        JOIN expediente.tipos_licencia tl ON tl.id = l.tipo_licencia_id WHERE l.persona_id = $1`,
      [personaId]
    ),
    pool.query(
      `SELECT pc.*, cc.nombre AS capacitacion FROM expediente.persona_capacitaciones pc
        JOIN expediente.catalogo_capacitaciones cc ON cc.id = pc.capacitacion_id WHERE pc.persona_id = $1`,
      [personaId]
    ),
    pool.query(`SELECT * FROM expediente.incapacidades WHERE persona_id = $1`, [personaId]),
    pool.query(`SELECT * FROM expediente.evaluaciones_desempeno WHERE persona_id = $1`, [personaId]),
    pool.query(
      `SELECT r.*, tr.nombre AS tipo_reconocimiento FROM expediente.reconocimientos r
        JOIN expediente.tipos_reconocimiento tr ON tr.id = r.tipo_reconocimiento_id WHERE r.persona_id = $1`,
      [personaId]
    ),
    pool.query(
      `SELECT i.*, ti.nombre AS tipo_incidente FROM expediente.incidentes_disciplinarios i
        JOIN expediente.tipos_incidente ti ON ti.id = i.tipo_incidente_id WHERE i.persona_id = $1`,
      [personaId]
    ),
  ]);

  const doc = new PDFDocument({ margin: 40, size: 'A4' });

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="expediente-${persona.codigo}.pdf"`);
  doc.pipe(res);

  // Encabezado
  doc.rect(0, 0, 595, 70).fill('#c8102e');
  doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(18).text('Cruz Roja — Expediente Digital', 40, 25);
  doc.fontSize(10).font('Helvetica').text('Documento generado por el sistema', 40, 48);
  doc.fillColor('#1c1b1f').moveDown(3);

  doc.font('Helvetica-Bold').fontSize(16).text(`${persona.nombre} ${persona.apellido1} ${persona.apellido2 || ''}`.trim());
  doc.font('Helvetica').fontSize(10).fillColor('#726f68').text(`${persona.tipo_persona} · Código ${persona.codigo} · Estado: ${persona.estado}`);
  doc.fillColor('#1c1b1f');

  seccion(doc, 'Datos personales y de contacto');
  fila(doc, 'Cédula', persona.cedula);
  fila(doc, 'Fecha de nacimiento', persona.fecha_nacimiento?.toISOString?.().slice(0, 10) || persona.fecha_nacimiento);
  fila(doc, 'Dirección', persona.direccion_exacta);
  fila(doc, 'Teléfono principal', persona.telefono_principal);
  fila(doc, 'Teléfono alternativo', persona.telefono_alternativo);
  fila(doc, 'Correo personal', persona.correo_personal);
  fila(doc, 'Correo institucional', persona.correo_institucional);
  fila(doc, 'Escolaridad', persona.escolaridad);
  fila(doc, 'Ocupación', persona.ocupacion);

  seccion(doc, 'Datos institucionales');
  fila(doc, 'Puesto', persona.puesto);
  fila(doc, 'Sección de voluntariado', persona.seccion_voluntariado);
  fila(doc, 'Fecha de ingreso', persona.fecha_ingreso?.toISOString?.().slice(0, 10) || persona.fecha_ingreso);
  fila(doc, 'Fecha de salida', persona.fecha_salida ? (persona.fecha_salida.toISOString?.().slice(0, 10) || persona.fecha_salida) : 'N/A');
  fila(doc, 'Mes de vacaciones', persona.mes_vacaciones);
  fila(doc, 'Permiso vehículo de emergencia', persona.permiso_vehiculo_emergencia ? 'Sí' : 'No');

  seccion(doc, 'Contactos de emergencia');
  tablaSimple(doc, contactos.rows, [
    { etiqueta: 'Nombre', campo: 'nombre' },
    { etiqueta: 'Parentesco', campo: 'parentesco' },
    { etiqueta: 'Teléfono', campo: 'telefono' },
  ]);

  seccion(doc, 'Licencias de conducir');
  tablaSimple(doc, licencias.rows, [
    { etiqueta: 'Tipo', campo: 'tipo_licencia' },
    { etiqueta: 'Número', campo: 'numero_licencia' },
    { etiqueta: 'Vence', campo: 'fecha_vencimiento' },
  ]);

  seccion(doc, 'Capacitaciones');
  tablaSimple(doc, capacitaciones.rows, [
    { etiqueta: 'Capacitación', campo: 'capacitacion' },
    { etiqueta: 'Realizada', campo: 'fecha_realizada' },
    { etiqueta: 'Vence', campo: 'fecha_vencimiento' },
  ]);

  seccion(doc, 'Incapacidades');
  tablaSimple(doc, incapacidades.rows, [
    { etiqueta: 'Inicio', campo: 'fecha_inicio' },
    { etiqueta: 'Fin', campo: 'fecha_fin' },
    { etiqueta: 'Motivo', campo: 'motivo' },
  ]);

  seccion(doc, 'Evaluaciones de desempeño');
  tablaSimple(doc, evaluaciones.rows, [
    { etiqueta: 'Fecha', campo: 'fecha_evaluacion' },
    { etiqueta: 'Puntaje', campo: 'puntaje' },
    { etiqueta: 'Comentarios', campo: 'comentarios' },
  ]);

  seccion(doc, 'Reconocimientos');
  tablaSimple(doc, reconocimientos.rows, [
    { etiqueta: 'Tipo', campo: 'tipo_reconocimiento' },
    { etiqueta: 'Descripción', campo: 'descripcion' },
    { etiqueta: 'Fecha', campo: 'fecha' },
  ]);

  seccion(doc, 'Incidentes disciplinarios');
  tablaSimple(doc, incidentes.rows, [
    { etiqueta: 'Tipo', campo: 'tipo_incidente' },
    { etiqueta: 'Descripción', campo: 'descripcion' },
    { etiqueta: 'Fecha', campo: 'fecha' },
  ]);

  doc.moveDown(1.5);
  doc.fontSize(8).fillColor('#726f68').text(`Generado el ${new Date().toLocaleString('es-CR')}`, { align: 'right' });

  doc.end();
});

module.exports = { generarPdf };
