const { rateLimit, ipKeyGenerator } = require('express-rate-limit');

function crearLimitadoresLogin({
  windowMs = Number(process.env.LOGIN_BLOQUEO_MINUTOS || 15) * 60 * 1000,
  maxPorIp = Number(process.env.LOGIN_MAX_POR_IP || 30),
  maxPorUsuario = Number(process.env.LOGIN_MAX_INTENTOS || 5),
  crearStore,
} = {}) {
  const opciones = {
    windowMs,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    skipSuccessfulRequests: true,
    message: { error: 'Demasiados intentos. Espera antes de volver a iniciar sesion.' },
  };

  // El limite por IP tambien cubre ataques que rotan el nombre de usuario.
  const porIp = rateLimit({ ...opciones, limit: maxPorIp, store: crearStore?.('ip:') });
  const porUsuario = rateLimit({
    ...opciones,
    limit: maxPorUsuario,
    store: crearStore?.('usuario:'),
    keyGenerator: (req) => `${ipKeyGenerator(req.ip)}:${String(req.body?.nombre_usuario || '').trim().toLowerCase().slice(0, 50)}`,
  });

  return [porIp, porUsuario];
}

module.exports = { crearLimitadoresLogin };
