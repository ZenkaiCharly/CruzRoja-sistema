function validarEntorno(env = process.env) {
  const secret = env.JWT_SECRET || '';
  if (secret.length < 32 || /cambia_esto|changeme|tu_secreto/i.test(secret)) {
    throw new Error('JWT_SECRET debe ser un secreto propio de al menos 32 caracteres.');
  }
  for (const campo of ['DB_HOST', 'DB_NAME', 'DB_USER', 'DB_PASSWORD']) {
    if (!env[campo]) throw new Error(`Falta configurar ${campo}.`);
  }
  const port = Number(env.PORT || 4000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('PORT debe ser un puerto valido.');
  const origenes = env.CORS_ORIGINS || env.FRONTEND_URL;
  if (env.NODE_ENV === 'production' && !origenes) {
    throw new Error('Configura CORS_ORIGINS con el origen del frontend en produccion.');
  }
  const origenesPermitidos = (origenes || 'http://localhost:5173,http://127.0.0.1:5173')
    .split(',').map((valor) => valor.trim()).filter(Boolean);
  if (!origenesPermitidos.length) throw new Error('Configura al menos un origen permitido.');
  for (const origen of origenesPermitidos) {
    const url = new URL(origen);
    if (!['http:', 'https:'].includes(url.protocol) || url.origin !== origen) {
      throw new Error('CORS_ORIGINS debe contener origenes HTTP/HTTPS sin rutas ni comodines.');
    }
  }
  const trustProxy = Number(env.TRUST_PROXY_HOPS || 0);
  if (!Number.isInteger(trustProxy) || trustProxy < 0 || trustProxy > 5) {
    throw new Error('TRUST_PROXY_HOPS debe estar entre 0 y 5.');
  }
  for (const [nombre, defecto, maximo] of [
    ['DB_POOL_MAX', 10, 50], ['LOGIN_MAX_INTENTOS', 5, 100],
    ['LOGIN_MAX_POR_IP', 30, 300], ['LOGIN_BLOQUEO_MINUTOS', 15, 60],
  ]) {
    const valor = Number(env[nombre] || defecto);
    if (!Number.isInteger(valor) || valor < 1 || valor > maximo) {
      throw new Error(`${nombre} debe ser un entero entre 1 y ${maximo}.`);
    }
  }
  return { port, origenesPermitidos, trustProxy };
}

module.exports = { validarEntorno };
