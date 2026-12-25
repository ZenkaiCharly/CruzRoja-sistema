const bcrypt = require('bcryptjs');
const pool = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');
const { validarContrasena } = require('../utils/credenciales');

// GET /api/usuarios
const listar = asyncHandler(async (req, res) => {
  const { rows } = await pool.query(
    `SELECT u.id, u.nombre_usuario, u.correo, u.activo, u.ultimo_acceso, u.persona_id,
            COALESCE(array_agg(r.nombre) FILTER (WHERE r.nombre IS NOT NULL), '{}') AS roles
       FROM seguridad.usuarios u
       LEFT JOIN seguridad.usuarios_roles ur ON ur.usuario_id = u.id
       LEFT JOIN seguridad.roles r ON r.id = ur.rol_id
      GROUP BY u.id
      ORDER BY u.nombre_usuario`
  );
  res.json(rows);
});

// GET /api/usuarios/:id
const obtener = asyncHandler(async (req, res) => {
  const { rows } = await pool.query(
    `SELECT id, nombre_usuario, correo, activo, ultimo_acceso, persona_id
       FROM seguridad.usuarios WHERE id = $1`,
    [req.params.id]
  );
  if (rows.length === 0) return res.status(404).json({ error: 'Usuario no encontrado.' });
  res.json(rows[0]);
});

// POST /api/usuarios
const crear = asyncHandler(async (req, res) => {
  const { nombre_usuario, correo, contrasena, persona_id, rol_ids } = req.body;

  if (!nombre_usuario || !correo || !contrasena) {
    return res.status(400).json({ error: 'nombre_usuario, correo y contrasena son requeridos.' });
  }

  if (typeof nombre_usuario !== 'string' || !nombre_usuario.trim() || nombre_usuario.length > 50
      || typeof correo !== 'string' || correo.length > 150 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) {
    return res.status(400).json({ error: 'Nombre de usuario o correo invalido.' });
  }
  const errorContrasena = validarContrasena(contrasena);
  if (errorContrasena) return res.status(400).json({ error: errorContrasena });

  const contrasena_hash = await bcrypt.hash(contrasena, 10);

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const { rows } = await client.query(
      `INSERT INTO seguridad.usuarios (nombre_usuario, correo, contrasena_hash, persona_id)
       VALUES ($1, $2, $3, $4)
       RETURNING id, nombre_usuario, correo, persona_id, activo`,
      [nombre_usuario.trim(), correo.trim(), contrasena_hash, persona_id || null]
    );

    const usuario = rows[0];

    if (Array.isArray(rol_ids) && rol_ids.length > 0) {
      const values = rol_ids.map((_, i) => `($1, $${i + 2})`).join(', ');
      await client.query(
        `INSERT INTO seguridad.usuarios_roles (usuario_id, rol_id) VALUES ${values}`,
        [usuario.id, ...rol_ids]
      );
    }

    await client.query('COMMIT');
    res.status(201).json(usuario);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
});

// PUT /api/usuarios/:id
const actualizar = asyncHandler(async (req, res) => {
  const { correo, activo, persona_id } = req.body;

  const { rows } = await pool.query(
    `UPDATE seguridad.usuarios
        SET correo = COALESCE($1, correo),
            activo = COALESCE($2, activo),
            persona_id = COALESCE($3, persona_id)
      WHERE id = $4
      RETURNING id, nombre_usuario, correo, activo, persona_id`,
    [correo, activo, persona_id, req.params.id]
  );

  if (rows.length === 0) return res.status(404).json({ error: 'Usuario no encontrado.' });
  res.json(rows[0]);
});

// PUT /api/usuarios/:id/contrasena
const cambiarContrasena = asyncHandler(async (req, res) => {
  const { contrasena } = req.body;
  const errorContrasena = validarContrasena(contrasena);
  if (errorContrasena) return res.status(400).json({ error: errorContrasena });
  const contrasena_hash = await bcrypt.hash(contrasena, 10);
  const { rowCount } = await pool.query(`UPDATE seguridad.usuarios SET contrasena_hash = $1 WHERE id = $2`, [
    contrasena_hash,
    req.params.id,
  ]);
  if (!rowCount) return res.status(404).json({ error: 'Usuario no encontrado.' });
  res.json({ mensaje: 'Contraseña actualizada correctamente.' });
});

// PUT /api/usuarios/:id/roles  (reemplaza los roles asignados)
const asignarRoles = asyncHandler(async (req, res) => {
  const { rol_ids } = req.body;
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(`DELETE FROM seguridad.usuarios_roles WHERE usuario_id = $1`, [req.params.id]);
    if (Array.isArray(rol_ids) && rol_ids.length > 0) {
      const values = rol_ids.map((_, i) => `($1, $${i + 2})`).join(', ');
      await client.query(
        `INSERT INTO seguridad.usuarios_roles (usuario_id, rol_id) VALUES ${values}`,
        [req.params.id, ...rol_ids]
      );
    }
    await client.query('COMMIT');
    res.json({ mensaje: 'Roles actualizados correctamente.' });
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
});

// DELETE /api/usuarios/:id  (baja lógica)
const eliminar = asyncHandler(async (req, res) => {
  const { rows } = await pool.query(
    `UPDATE seguridad.usuarios SET activo = FALSE WHERE id = $1 RETURNING id`,
    [req.params.id]
  );
  if (rows.length === 0) return res.status(404).json({ error: 'Usuario no encontrado.' });
  res.json({ mensaje: 'Usuario desactivado correctamente.' });
});

module.exports = { listar, obtener, crear, actualizar, cambiarContrasena, asignarRoles, eliminar };
