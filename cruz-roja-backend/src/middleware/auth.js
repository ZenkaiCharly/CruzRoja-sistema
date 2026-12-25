const jwt = require('jsonwebtoken');
const pool = require('../config/db');
const { coincideCredencial } = require('../utils/credenciales');

// Verifica que venga un token válido en el header:
//   Authorization: Bearer <token>
// y deja el payload disponible en req.user
async function verificarToken(req, res, next) {
  const header = req.headers.authorization;

  const token = typeof header === 'string' && /^Bearer ([^\s]+)$/.exec(header)?.[1];
  if (!token) {
    return res.status(401).json({ error: 'No se envió un token de autenticación.' });
  }

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
    if (!payload || !/^[1-9]\d*$/.test(String(payload.id)) || !Number.isInteger(payload.exp)) {
      throw new Error('Payload invalido.');
    }
  } catch (err) {
    return res.status(401).json({ error: 'Token inválido o expirado.' });
  }

  try {
    const { rows } = await pool.query(
      `SELECT u.id, u.nombre_usuario, u.contrasena_hash,
              ARRAY(SELECT r.nombre FROM seguridad.usuarios_roles ur
                    JOIN seguridad.roles r ON r.id = ur.rol_id AND r.activo = TRUE
                    WHERE ur.usuario_id = u.id) AS roles
         FROM seguridad.usuarios u WHERE u.id = $1 AND u.activo = TRUE`,
      [payload.id]
    );
    const usuario = rows[0];
    if (!usuario || !coincideCredencial(payload.cv, usuario.contrasena_hash)) {
      return res.status(401).json({ error: 'La sesion ya no es valida. Inicia sesion nuevamente.' });
    }
    req.user = { id: usuario.id, nombre_usuario: usuario.nombre_usuario, roles: usuario.roles };
    next();
  } catch (err) {
    next(err);
  }
}

module.exports = { verificarToken };
