// Respaldo de datos y documentos. Solo para el rol Administrador.
const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');
const { verificarToken } = require('../middleware/auth');
const almacenamiento = require('../config/almacenamiento');
const { registrarBitacora } = require('../utils/bitacora');

router.use(verificarToken, (req, res, next) => (req.user.roles.includes('Administrador')
  ? next()
  : res.status(403).json({ error: 'Solo un administrador puede descargar respaldos.' })));

async function listarTablas() {
  const { rows } = await pool.query(
    `SELECT table_schema || '.' || table_name AS nombre FROM information_schema.tables
      WHERE table_type = 'BASE TABLE' AND table_schema IN ('seguridad', 'expediente', 'inventario', 'limpieza')
      ORDER BY 1`
  );
  return rows.map((r) => r.nombre);
}

const desde = (req) => Math.max(0, Number.parseInt(req.query.desde, 10) || 0);

router.get('/', asyncHandler(async (req, res) => {
  await registrarBitacora({ usuarioId: req.user.id, accion: 'RESPALDO' });
  res.json({ tablas: await listarTablas() });
}));

// Por bloques: Vercel limita el tamaño de cada respuesta.
router.get('/tablas/:nombre', asyncHandler(async (req, res) => {
  const { nombre } = req.params;
  // El nombre solo se usa en el SQL si coincide con una tabla real.
  if (!(await listarTablas()).includes(nombre)) return res.status(404).json({ error: 'Tabla no encontrada.' });
  const { rows } = await pool.query(`SELECT * FROM ${nombre} ORDER BY ctid LIMIT 500 OFFSET $1`, [desde(req)]);
  res.json(rows.map(({ contrasena_hash, ...fila }) => fila));
}));

router.get('/documentos', asyncHandler(async (req, res) => {
  const { rows } = await pool.query(
    `SELECT id, persona_id, nombre_archivo, ruta_archivo FROM expediente.documentos ORDER BY id LIMIT 100 OFFSET $1`,
    [desde(req)]
  );
  res.json(await Promise.all(rows.map(async (d) => ({
    archivo: `${d.persona_id}_${d.id}_${d.nombre_archivo}`,
    url: await almacenamiento.urlDescarga(d.ruta_archivo, d.nombre_archivo, 'application/octet-stream'),
  }))));
}));

module.exports = router;
