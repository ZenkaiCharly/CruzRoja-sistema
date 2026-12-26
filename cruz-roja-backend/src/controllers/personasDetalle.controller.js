const pool = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');
const { randomUUID } = require('node:crypto');
const almacenamiento = require('../config/almacenamiento');
const { registrarBitacora } = require('../utils/bitacora');

const TIPOS = {
  'application/pdf': { ext: 'pdf', firma: Buffer.from('%PDF-') },
  'image/jpeg': { ext: 'jpg', firma: Buffer.from([0xff, 0xd8, 0xff]) },
};
const MAXIMO_BYTES = 10 * 1024 * 1024;
const mimeDeClave = (clave) => (clave.endsWith('.jpg') ? 'image/jpeg' : 'application/pdf');

async function hayEspacio(tamano) {
  const { rows } = await pool.query(`SELECT COALESCE(SUM(tamano_bytes), 0) AS total FROM expediente.documentos`);
  return Number(rows[0]?.total || 0) + tamano <= almacenamiento.LIMITE_BYTES;
}
const SIN_ESPACIO = 'No queda espacio para documentos. Eliminá documentos antes de subir otros.';

function nombreSeguro(nombre) {
  return String(nombre || '').replace(/["\r\n]/g, '').trim().slice(0, 200) || 'documento';
}

/* ============================ CONTACTOS DE EMERGENCIA ============================ */

const listarContactos = asyncHandler(async (req, res) => {
  const { rows } = await pool.query(
    `SELECT * FROM expediente.contactos_emergencia WHERE persona_id = $1 ORDER BY id`,
    [req.params.personaId]
  );
  res.json(rows);
});

const crearContacto = asyncHandler(async (req, res) => {
  const { nombre, parentesco, telefono } = req.body;
  if (!nombre || !parentesco || !telefono) {
    return res.status(400).json({ error: 'nombre, parentesco y telefono son requeridos.' });
  }
  const { rows } = await pool.query(
    `INSERT INTO expediente.contactos_emergencia (persona_id, nombre, parentesco, telefono)
     VALUES ($1, $2, $3, $4) RETURNING *`,
    [req.params.personaId, nombre, parentesco, telefono]
  );
  res.status(201).json(rows[0]);
});

const eliminarContacto = asyncHandler(async (req, res) => {
  await pool.query(`DELETE FROM expediente.contactos_emergencia WHERE id = $1 AND persona_id = $2`, [
    req.params.id,
    req.params.personaId,
  ]);
  res.json({ mensaje: 'Contacto eliminado correctamente.' });
});

/* ================================== DOCUMENTOS (PDF) ================================== */

const listarDocumentos = asyncHandler(async (req, res) => {
  const { rows } = await pool.query(
    `SELECT d.*, td.nombre AS tipo_documento
       FROM expediente.documentos d
       JOIN expediente.tipos_documento td ON td.id = d.tipo_documento_id
      WHERE d.persona_id = $1
      ORDER BY d.fecha_carga DESC`,
    [req.params.personaId]
  );
  res.json(rows);
});

// Paso 1: entrega un enlace firmado para que el navegador suba el archivo a R2.
const prepararSubida = asyncHandler(async (req, res) => {
  const { tipo_mime, tamano } = req.body;
  const tipo = Object.hasOwn(TIPOS, tipo_mime) ? TIPOS[tipo_mime] : null;
  if (!tipo) return res.status(400).json({ error: 'Solo se permiten archivos PDF o imágenes JPG.' });
  if (!/^\d+$/.test(req.params.personaId)) return res.status(400).json({ error: 'Persona inválida.' });
  if (!Number.isInteger(tamano) || tamano < 1) return res.status(400).json({ error: 'Tamaño de archivo inválido.' });
  if (tamano > MAXIMO_BYTES) return res.status(413).json({ error: 'El archivo supera los 10 MB.' });
  if (!(await hayEspacio(tamano))) return res.status(507).json({ error: SIN_ESPACIO });

  const clave = `${req.params.personaId}-${randomUUID()}.${tipo.ext}`;
  res.json({ clave, url: await almacenamiento.urlSubida(clave, tipo_mime, tamano) });
});

// Paso 2: verifica lo que quedó en R2 y recién entonces lo registra.
const subirDocumento = asyncHandler(async (req, res) => {
  const { tipo_documento_id, nota, clave, nombre_archivo } = req.body;
  const formato = new RegExp(`^${Number(req.params.personaId)}-[0-9a-f-]{36}\\.(pdf|jpg)$`);
  if (typeof clave !== 'string' || !formato.test(clave)) return res.status(400).json({ error: 'Archivo inválido.' });

  const repetido = await pool.query(`SELECT 1 FROM expediente.documentos WHERE ruta_archivo = $1`, [clave]);
  if (repetido.rows.length > 0) return res.status(409).json({ error: 'El archivo ya está registrado.' });

  const rechazar = async (status, error) => {
    await almacenamiento.borrar(clave);
    return res.status(status).json({ error });
  };
  if (!tipo_documento_id) return rechazar(400, 'tipo_documento_id es requerido.');

  const objeto = await almacenamiento.inspeccionar(clave);
  if (!objeto) return res.status(400).json({ error: 'El archivo no llegó al almacenamiento.' });
  const { firma } = TIPOS[mimeDeClave(clave)];
  if (objeto.tamano > MAXIMO_BYTES || !objeto.inicio.subarray(0, firma.length).equals(firma)) {
    return rechazar(400, 'El archivo no es un PDF o una imagen válida.');
  }
  if (!(await hayEspacio(objeto.tamano))) return rechazar(507, SIN_ESPACIO);

  try {
    const { rows } = await pool.query(
      `INSERT INTO expediente.documentos
          (persona_id, tipo_documento_id, nombre_archivo, ruta_archivo, subido_por_usuario_id, nota, tamano_bytes)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [req.params.personaId, tipo_documento_id, nombreSeguro(nombre_archivo), clave, req.user.id, nota || null, objeto.tamano]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    await almacenamiento.borrar(clave);
    throw err;
  }
});

const descargarDocumento = asyncHandler(async (req, res) => {
  const { rows } = await pool.query(
    `SELECT id, nombre_archivo, ruta_archivo
       FROM expediente.documentos
      WHERE id = $1 AND persona_id = $2`,
    [req.params.id, req.params.personaId]
  );
  if (rows.length === 0) return res.status(404).json({ error: 'Documento no encontrado.' });

  const { ruta_archivo: clave, nombre_archivo: nombre } = rows[0];
  await registrarBitacora({
    usuarioId: req.user.id, accion: 'DESCARGA_DOC', tablaAfectada: 'expediente.documentos', registroId: rows[0].id,
  });
  res.json({ url: await almacenamiento.urlDescarga(clave, nombreSeguro(nombre), mimeDeClave(clave)) });
});

const eliminarDocumento = asyncHandler(async (req, res) => {
  const { rows } = await pool.query(`DELETE FROM expediente.documentos WHERE id = $1 AND persona_id = $2 RETURNING ruta_archivo`, [
    req.params.id,
    req.params.personaId,
  ]);
  if (rows.length > 0) await almacenamiento.borrar(rows[0].ruta_archivo);
  res.json({ mensaje: 'Documento eliminado correctamente.' });
});

/* ================================ LICENCIAS DE CONDUCIR ================================ */

const listarLicencias = asyncHandler(async (req, res) => {
  const { rows } = await pool.query(
    `SELECT l.*, tl.codigo AS tipo_licencia, d.nombre_archivo, d.ruta_archivo
       FROM expediente.licencias_conducir l
       JOIN expediente.tipos_licencia tl ON tl.id = l.tipo_licencia_id
       LEFT JOIN expediente.documentos d ON d.id = l.documento_id
      WHERE l.persona_id = $1
      ORDER BY l.fecha_vencimiento`,
    [req.params.personaId]
  );
  res.json(rows);
});

const crearLicencia = asyncHandler(async (req, res) => {
  const { tipo_licencia_id, numero_licencia, fecha_emision, fecha_vencimiento, documento_id } = req.body;
  if (!tipo_licencia_id || !numero_licencia || !fecha_emision || !fecha_vencimiento) {
    return res.status(400).json({ error: 'tipo_licencia_id, numero_licencia, fecha_emision y fecha_vencimiento son requeridos.' });
  }
  const { rows } = await pool.query(
    `INSERT INTO expediente.licencias_conducir
        (persona_id, tipo_licencia_id, numero_licencia, fecha_emision, fecha_vencimiento, documento_id)
     VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
    [req.params.personaId, tipo_licencia_id, numero_licencia, fecha_emision, fecha_vencimiento, documento_id || null]
  );
  res.status(201).json(rows[0]);
});

const eliminarLicencia = asyncHandler(async (req, res) => {
  await pool.query(`DELETE FROM expediente.licencias_conducir WHERE id = $1 AND persona_id = $2`, [
    req.params.id,
    req.params.personaId,
  ]);
  res.json({ mensaje: 'Licencia eliminada correctamente.' });
});

/* =================================== CAPACITACIONES =================================== */

const listarCapacitaciones = asyncHandler(async (req, res) => {
  const { rows } = await pool.query(
    `SELECT pc.*, cc.nombre AS capacitacion, cc.vigencia_meses, d.nombre_archivo, d.ruta_archivo
       FROM expediente.persona_capacitaciones pc
       JOIN expediente.catalogo_capacitaciones cc ON cc.id = pc.capacitacion_id
       LEFT JOIN expediente.documentos d ON d.id = pc.documento_id
      WHERE pc.persona_id = $1
      ORDER BY pc.fecha_realizada DESC`,
    [req.params.personaId]
  );
  res.json(rows);
});

// Calcula fecha_vencimiento automáticamente si la capacitación requiere recertificación
const crearCapacitacion = asyncHandler(async (req, res) => {
  const { capacitacion_id, institucion, fecha_realizada, documento_id } = req.body;
  if (!capacitacion_id || !fecha_realizada) {
    return res.status(400).json({ error: 'capacitacion_id y fecha_realizada son requeridos.' });
  }

  const { rows: catRows } = await pool.query(
    `SELECT vigencia_meses FROM expediente.catalogo_capacitaciones WHERE id = $1`,
    [capacitacion_id]
  );
  if (catRows.length === 0) return res.status(404).json({ error: 'Capacitación no encontrada en el catálogo.' });

  const vigenciaMeses = catRows[0].vigencia_meses;

  const { rows } = await pool.query(
    `INSERT INTO expediente.persona_capacitaciones
        (persona_id, capacitacion_id, institucion, fecha_realizada, fecha_vencimiento, documento_id)
     VALUES ($1, $2, $3, $4,
             CASE WHEN $5::INT IS NOT NULL THEN ($4::DATE + ($5::INT || ' months')::INTERVAL)::DATE ELSE NULL END,
             $6)
     RETURNING *`,
    [req.params.personaId, capacitacion_id, institucion || null, fecha_realizada, vigenciaMeses, documento_id || null]
  );
  res.status(201).json(rows[0]);
});

const eliminarCapacitacion = asyncHandler(async (req, res) => {
  await pool.query(`DELETE FROM expediente.persona_capacitaciones WHERE id = $1 AND persona_id = $2`, [
    req.params.id,
    req.params.personaId,
  ]);
  res.json({ mensaje: 'Capacitación eliminada correctamente.' });
});

/* ===================================== INCAPACIDADES ===================================== */

const listarIncapacidades = asyncHandler(async (req, res) => {
  const { rows } = await pool.query(
    `SELECT i.*, d.nombre_archivo, d.ruta_archivo
       FROM expediente.incapacidades i
       LEFT JOIN expediente.documentos d ON d.id = i.documento_id
      WHERE i.persona_id = $1
      ORDER BY i.fecha_inicio DESC`,
    [req.params.personaId]
  );
  res.json(rows);
});

const crearIncapacidad = asyncHandler(async (req, res) => {
  const { fecha_inicio, fecha_fin, motivo, documento_id } = req.body;
  if (!fecha_inicio || !fecha_fin) {
    return res.status(400).json({ error: 'fecha_inicio y fecha_fin son requeridos.' });
  }
  const { rows } = await pool.query(
    `INSERT INTO expediente.incapacidades (persona_id, fecha_inicio, fecha_fin, motivo, documento_id)
     VALUES ($1, $2, $3, $4, $5) RETURNING *`,
    [req.params.personaId, fecha_inicio, fecha_fin, motivo || null, documento_id || null]
  );
  res.status(201).json(rows[0]);
});

/* ================================ EVALUACIONES DE DESEMPEÑO ================================ */

const listarEvaluaciones = asyncHandler(async (req, res) => {
  const { rows } = await pool.query(
    `SELECT * FROM expediente.evaluaciones_desempeno WHERE persona_id = $1 ORDER BY fecha_evaluacion DESC`,
    [req.params.personaId]
  );
  res.json(rows);
});

const crearEvaluacion = asyncHandler(async (req, res) => {
  const { fecha_evaluacion, puntaje, comentarios } = req.body;
  if (!fecha_evaluacion) return res.status(400).json({ error: 'fecha_evaluacion es requerida.' });

  const { rows } = await pool.query(
    `INSERT INTO expediente.evaluaciones_desempeno
        (persona_id, evaluador_usuario_id, fecha_evaluacion, puntaje, comentarios)
     VALUES ($1, $2, $3, $4, $5) RETURNING *`,
    [req.params.personaId, req.user.id, fecha_evaluacion, puntaje || null, comentarios || null]
  );
  res.status(201).json(rows[0]);
});

/* ============================ RECONOCIMIENTOS Y CONDECORACIONES ============================ */

const listarReconocimientos = asyncHandler(async (req, res) => {
  const { rows } = await pool.query(
    `SELECT r.*, tr.nombre AS tipo_reconocimiento
       FROM expediente.reconocimientos r
       JOIN expediente.tipos_reconocimiento tr ON tr.id = r.tipo_reconocimiento_id
      WHERE r.persona_id = $1
      ORDER BY r.fecha DESC`,
    [req.params.personaId]
  );
  res.json(rows);
});

const crearReconocimiento = asyncHandler(async (req, res) => {
  const { tipo_reconocimiento_id, descripcion, fecha } = req.body;
  if (!tipo_reconocimiento_id || !descripcion || !fecha) {
    return res.status(400).json({ error: 'tipo_reconocimiento_id, descripcion y fecha son requeridos.' });
  }
  const { rows } = await pool.query(
    `INSERT INTO expediente.reconocimientos (persona_id, tipo_reconocimiento_id, descripcion, fecha)
     VALUES ($1, $2, $3, $4) RETURNING *`,
    [req.params.personaId, tipo_reconocimiento_id, descripcion, fecha]
  );
  res.status(201).json(rows[0]);
});

/* ============================ INCIDENTES / APERCIBIMIENTOS ============================ */

const listarIncidentes = asyncHandler(async (req, res) => {
  const { rows } = await pool.query(
    `SELECT i.*, ti.nombre AS tipo_incidente
       FROM expediente.incidentes_disciplinarios i
       JOIN expediente.tipos_incidente ti ON ti.id = i.tipo_incidente_id
      WHERE i.persona_id = $1
      ORDER BY i.fecha DESC`,
    [req.params.personaId]
  );
  res.json(rows);
});

const crearIncidente = asyncHandler(async (req, res) => {
  const { tipo_incidente_id, descripcion, fecha, resolucion } = req.body;
  if (!tipo_incidente_id || !descripcion || !fecha) {
    return res.status(400).json({ error: 'tipo_incidente_id, descripcion y fecha son requeridos.' });
  }
  const { rows } = await pool.query(
    `INSERT INTO expediente.incidentes_disciplinarios (persona_id, tipo_incidente_id, descripcion, fecha, resolucion)
     VALUES ($1, $2, $3, $4, $5) RETURNING *`,
    [req.params.personaId, tipo_incidente_id, descripcion, fecha, resolucion || null]
  );
  res.status(201).json(rows[0]);
});

module.exports = {
  listarContactos, crearContacto, eliminarContacto,
  listarDocumentos, prepararSubida, subirDocumento, descargarDocumento, eliminarDocumento,
  listarLicencias, crearLicencia, eliminarLicencia,
  listarCapacitaciones, crearCapacitacion, eliminarCapacitacion,
  listarIncapacidades, crearIncapacidad,
  listarEvaluaciones, crearEvaluacion,
  listarReconocimientos, crearReconocimiento,
  listarIncidentes, crearIncidente,
};
