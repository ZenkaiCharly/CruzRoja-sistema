// Dar roles, cambiar permisos y tocar cuentas de administrador exige ser Administrador.
const pool = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');

const esAdmin = (req) => req.user.roles.includes('Administrador');
const negar = (res) => res.status(403).json({ error: 'Solo un administrador puede hacer esto.' });

const soloAdmin = (req, res, next) => (esAdmin(req) ? next() : negar(res));

const soloAdminSiAsignaRoles = (req, res, next) => (esAdmin(req) || !req.body?.rol_ids?.length ? next() : negar(res));

const protegerAdmin = asyncHandler(async (req, res, next) => {
  if (esAdmin(req)) return next();
  const { rows } = await pool.query(
    `SELECT 1 FROM seguridad.usuarios_roles ur JOIN seguridad.roles r ON r.id = ur.rol_id
      WHERE ur.usuario_id = $1 AND r.nombre = 'Administrador'`,
    [req.params.id]
  );
  return rows.length ? negar(res) : next();
});

module.exports = { soloAdmin, soloAdminSiAsignaRoles, protegerAdmin };
