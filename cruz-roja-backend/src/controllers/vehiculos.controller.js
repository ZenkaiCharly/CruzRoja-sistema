const pool = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');

// GET /api/vehiculos
const listar = asyncHandler(async (req, res) => {
  const { rows } = await pool.query(
    `SELECT v.*,
            (SELECT count(*) FROM inventario.inventario i WHERE i.vehiculo_id = v.id AND i.activo = TRUE) AS total_articulos
       FROM inventario.vehiculos v
      ORDER BY v.tipo, v.nombre`
  );
  res.json(rows);
});

// GET /api/vehiculos/:id
const obtener = asyncHandler(async (req, res) => {
  const { rows } = await pool.query(`SELECT * FROM inventario.vehiculos WHERE id = $1`, [req.params.id]);
  if (rows.length === 0) return res.status(404).json({ error: 'Vehículo no encontrado.' });
  res.json(rows[0]);
});

// POST /api/vehiculos
const crear = asyncHandler(async (req, res) => {
  const { codigo, nombre, tipo, placa, marca, modelo, anio } = req.body;
  if (!codigo || !nombre) return res.status(400).json({ error: 'codigo y nombre son requeridos.' });

  const { rows } = await pool.query(
    `INSERT INTO inventario.vehiculos (codigo, nombre, tipo, placa, marca, modelo, anio)
     VALUES ($1, $2, COALESCE($3, 'Ambulancia'), $4, $5, $6, $7) RETURNING *`,
    [codigo, nombre, tipo, placa || null, marca || null, modelo || null, anio || null]
  );
  res.status(201).json(rows[0]);
});

// PUT /api/vehiculos/:id
const actualizar = asyncHandler(async (req, res) => {
  const campos = ['codigo', 'nombre', 'tipo', 'placa', 'marca', 'modelo', 'anio', 'activo'];
  const columnas = campos.filter((c) => c in req.body);
  if (columnas.length === 0) return res.status(400).json({ error: 'No se enviaron campos para actualizar.' });

  const sets = columnas.map((c, i) => `${c} = $${i + 1}`).join(', ');
  const valores = columnas.map((c) => req.body[c]);

  const { rows } = await pool.query(
    `UPDATE inventario.vehiculos SET ${sets} WHERE id = $${columnas.length + 1} RETURNING *`,
    [...valores, req.params.id]
  );
  if (rows.length === 0) return res.status(404).json({ error: 'Vehículo no encontrado.' });
  res.json(rows[0]);
});

// DELETE /api/vehiculos/:id  -> baja lógica
const eliminar = asyncHandler(async (req, res) => {
  const { rows } = await pool.query(
    `UPDATE inventario.vehiculos SET activo = FALSE WHERE id = $1 RETURNING id`,
    [req.params.id]
  );
  if (rows.length === 0) return res.status(404).json({ error: 'Vehículo no encontrado.' });
  res.json({ mensaje: 'Vehículo desactivado correctamente.' });
});

module.exports = { listar, obtener, crear, actualizar, eliminar };
