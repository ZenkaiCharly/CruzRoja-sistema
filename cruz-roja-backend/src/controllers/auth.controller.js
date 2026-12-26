const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');
const { versionCredencial } = require('../utils/credenciales');
const { registrarBitacora } = require('../utils/bitacora');
const HASH_FICTICIO = bcrypt.hashSync('credencial-sintetica-sin-cuenta-asociada', 10);

// POST /api/auth/login
const login = asyncHandler(async (req, res) => {
  const { nombre_usuario, contrasena } = req.body;

  if (typeof nombre_usuario !== 'string' || !nombre_usuario.trim() || nombre_usuario.length > 50
      || typeof contrasena !== 'string' || !contrasena || Buffer.byteLength(contrasena) > 72) {
    return res.status(400).json({ error: 'nombre_usuario y contrasena son requeridos.' });
  }

  const { rows } = await pool.query(
    `SELECT id, nombre_usuario, correo, contrasena_hash, activo, persona_id
       FROM seguridad.usuarios
      WHERE nombre_usuario = $1`,
    [nombre_usuario.trim()]
  );

  const usuario = rows[0];

  const contrasenaValida = await bcrypt.compare(contrasena, usuario?.contrasena_hash || HASH_FICTICIO);
  if (!usuario || !usuario.activo || !contrasenaValida) {
    await registrarBitacora({
      usuarioId: usuario?.id, accion: 'LOGIN_FALLIDO', tablaAfectada: 'seguridad.usuarios',
      detalle: `Usuario: ${nombre_usuario.trim()}`,
    });
    return res.status(401).json({ error: 'Usuario o contraseña incorrectos.' });
  }

  const { rows: rolesRows } = await pool.query(
    `SELECT r.id, r.nombre
       FROM seguridad.usuarios_roles ur
       JOIN seguridad.roles r ON r.id = ur.rol_id
      WHERE ur.usuario_id = $1
        AND r.activo = TRUE`,
    [usuario.id]
  );

  const roles = rolesRows.map((r) => r.nombre);

  const token = jwt.sign(
    { id: usuario.id, cv: versionCredencial(usuario.contrasena_hash) },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '8h', algorithm: 'HS256' }
  );

  await pool.query(`UPDATE seguridad.usuarios SET ultimo_acceso = now() WHERE id = $1`, [usuario.id]);

  res.json({
    token,
    usuario: {
      id: usuario.id,
      nombre_usuario: usuario.nombre_usuario,
      correo: usuario.correo,
      persona_id: usuario.persona_id,
      roles,
    },
  });
});

// GET /api/auth/me  (requiere token)
const perfil = asyncHandler(async (req, res) => {
  const { rows } = await pool.query(
    `SELECT id, nombre_usuario, correo, persona_id, activo, ultimo_acceso
       FROM seguridad.usuarios
      WHERE id = $1`,
    [req.user.id]
  );

  if (rows.length === 0) {
    return res.status(404).json({ error: 'Usuario no encontrado.' });
  }

  res.json({ ...rows[0], roles: req.user.roles });
});

// GET /api/auth/menu  (ventanas visibles según los roles del usuario)
const menu = asyncHandler(async (req, res) => {
  const { rows } = await pool.query(
    `SELECT DISTINCT v.id, v.nombre, v.ruta, v.icono, v.ventana_padre_id, v.orden
       FROM seguridad.usuarios_roles ur
       JOIN seguridad.roles r ON r.id = ur.rol_id AND r.activo = TRUE
       JOIN seguridad.roles_ventanas rv ON rv.rol_id = ur.rol_id AND rv.puede_ver = TRUE
       JOIN seguridad.ventanas v ON v.id = rv.ventana_id AND v.activo = TRUE
      WHERE ur.usuario_id = $1
      ORDER BY v.orden`,
    [req.user.id]
  );

  res.json(rows);
});

module.exports = { login, perfil, menu };
