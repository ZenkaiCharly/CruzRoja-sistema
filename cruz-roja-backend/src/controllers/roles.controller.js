const pool = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');

// GET /api/roles
const listar = asyncHandler(async (req, res) => {
  const { rows } = await pool.query(
    `SELECT id, nombre, descripcion, activo FROM seguridad.roles ORDER BY nombre`
  );
  res.json(rows);
});

// POST /api/roles
const crear = asyncHandler(async (req, res) => {
  const { nombre, descripcion } = req.body;
  if (!nombre) return res.status(400).json({ error: 'nombre es requerido.' });

  const { rows } = await pool.query(
    `INSERT INTO seguridad.roles (nombre, descripcion) VALUES ($1, $2) RETURNING *`,
    [nombre, descripcion || null]
  );
  res.status(201).json(rows[0]);
});

// PUT /api/roles/:id
const actualizar = asyncHandler(async (req, res) => {
  const { nombre, descripcion, activo } = req.body;
  const { rows } = await pool.query(
    `UPDATE seguridad.roles
        SET nombre = COALESCE($1, nombre),
            descripcion = COALESCE($2, descripcion),
            activo = COALESCE($3, activo)
      WHERE id = $4 RETURNING *`,
    [nombre, descripcion, activo, req.params.id]
  );
  if (rows.length === 0) return res.status(404).json({ error: 'Rol no encontrado.' });
  res.json(rows[0]);
});

// DELETE /api/roles/:id
const eliminar = asyncHandler(async (req, res) => {
  await pool.query(`DELETE FROM seguridad.roles WHERE id = $1`, [req.params.id]);
  res.json({ mensaje: 'Rol eliminado correctamente.' });
});

// GET /api/roles/:id/permisos  -> permisos del rol sobre cada ventana
const obtenerPermisos = asyncHandler(async (req, res) => {
  const { rows } = await pool.query(
    `SELECT v.id AS ventana_id, v.nombre AS ventana, v.ruta,
            COALESCE(rv.puede_ver, FALSE)      AS puede_ver,
            COALESCE(rv.puede_crear, FALSE)    AS puede_crear,
            COALESCE(rv.puede_editar, FALSE)   AS puede_editar,
            COALESCE(rv.puede_eliminar, FALSE) AS puede_eliminar
       FROM seguridad.ventanas v
       LEFT JOIN seguridad.roles_ventanas rv
              ON rv.ventana_id = v.id AND rv.rol_id = $1
      ORDER BY v.orden`,
    [req.params.id]
  );
  res.json(rows);
});

// PUT /api/roles/:id/permisos  -> guarda (upsert) el set completo de permisos del rol
// body: [{ ventana_id, puede_ver, puede_crear, puede_editar, puede_eliminar }, ...]
const guardarPermisos = asyncHandler(async (req, res) => {
  const permisos = req.body;
  if (!Array.isArray(permisos)) {
    return res.status(400).json({ error: 'Se espera un arreglo de permisos.' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    for (const p of permisos) {
      await client.query(
        `INSERT INTO seguridad.roles_ventanas (rol_id, ventana_id, puede_ver, puede_crear, puede_editar, puede_eliminar)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (rol_id, ventana_id)
         DO UPDATE SET puede_ver = $3, puede_crear = $4, puede_editar = $5, puede_eliminar = $6`,
        [req.params.id, p.ventana_id, !!p.puede_ver, !!p.puede_crear, !!p.puede_editar, !!p.puede_eliminar]
      );
    }
    await client.query('COMMIT');
    res.json({ mensaje: 'Permisos actualizados correctamente.' });
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
});

module.exports = { listar, crear, actualizar, eliminar, obtenerPermisos, guardarPermisos };
