const pool = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');

// GET /api/ventanas
const listar = asyncHandler(async (req, res) => {
  const { rows } = await pool.query(
    `SELECT id, nombre, ruta, icono, ventana_padre_id, orden, activo
       FROM seguridad.ventanas ORDER BY orden`
  );
  res.json(rows);
});

// POST /api/ventanas
const crear = asyncHandler(async (req, res) => {
  const { nombre, ruta, icono, ventana_padre_id, orden } = req.body;
  if (!nombre || !ruta) {
    return res.status(400).json({ error: 'nombre y ruta son requeridos.' });
  }
  const { rows } = await pool.query(
    `INSERT INTO seguridad.ventanas (nombre, ruta, icono, ventana_padre_id, orden)
     VALUES ($1, $2, $3, $4, COALESCE($5, 0)) RETURNING *`,
    [nombre, ruta, icono || null, ventana_padre_id || null, orden]
  );
  res.status(201).json(rows[0]);
});

// PUT /api/ventanas/:id
const actualizar = asyncHandler(async (req, res) => {
  const { nombre, ruta, icono, ventana_padre_id, orden, activo } = req.body;
  const { rows } = await pool.query(
    `UPDATE seguridad.ventanas
        SET nombre = COALESCE($1, nombre),
            ruta = COALESCE($2, ruta),
            icono = COALESCE($3, icono),
            ventana_padre_id = COALESCE($4, ventana_padre_id),
            orden = COALESCE($5, orden),
            activo = COALESCE($6, activo)
      WHERE id = $7 RETURNING *`,
    [nombre, ruta, icono, ventana_padre_id, orden, activo, req.params.id]
  );
  if (rows.length === 0) return res.status(404).json({ error: 'Ventana no encontrada.' });
  res.json(rows[0]);
});

// DELETE /api/ventanas/:id
const eliminar = asyncHandler(async (req, res) => {
  await pool.query(`DELETE FROM seguridad.ventanas WHERE id = $1`, [req.params.id]);
  res.json({ mensaje: 'Ventana eliminada correctamente.' });
});

module.exports = { listar, crear, actualizar, eliminar };
