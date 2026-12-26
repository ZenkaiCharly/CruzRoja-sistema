const { createHmac, timingSafeEqual } = require('node:crypto');

function versionCredencial(hash) {
  return createHmac('sha256', process.env.JWT_SECRET).update(hash).digest('hex');
}

function coincideCredencial(version, hash) {
  if (typeof version !== 'string' || !/^[a-f0-9]{64}$/.test(version)) return false;
  return timingSafeEqual(Buffer.from(version, 'hex'), Buffer.from(versionCredencial(hash), 'hex'));
}

function validarContrasena(contrasena) {
  if (typeof contrasena !== 'string' || contrasena.length < 12) {
    return 'La contrasena debe tener al menos 12 caracteres.';
  }
  if (Buffer.byteLength(contrasena, 'utf8') > 72) {
    return 'La contrasena supera el limite de 72 bytes de bcrypt.';
  }
  return null;
}

module.exports = { versionCredencial, coincideCredencial, validarContrasena };
