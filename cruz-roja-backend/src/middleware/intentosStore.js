// Contador de intentos en PostgreSQL: en Vercel la memoria no se comparte ni se conserva.
const { createHash } = require('node:crypto');
const pool = require('../config/db');

function crearStore(prefijo) {
  let ventana = 15 * 60 * 1000;
  const id = (clave) => createHash('sha256').update(prefijo + clave).digest('hex');
  return {
    prefix: prefijo,
    localKeys: false,
    init(opciones) { ventana = opciones.windowMs; },
    async increment(clave) {
      await pool.query('DELETE FROM seguridad.intentos_login WHERE vence < now()');
      const { rows } = await pool.query(
        `INSERT INTO seguridad.intentos_login AS i (clave, intentos, vence)
         VALUES ($1, 1, now() + $2 * interval '1 millisecond')
         ON CONFLICT (clave) DO UPDATE SET intentos = i.intentos + 1
         RETURNING intentos, vence`,
        [id(clave), ventana]
      );
      return { totalHits: rows[0].intentos, resetTime: rows[0].vence };
    },
    async decrement(clave) {
      await pool.query('UPDATE seguridad.intentos_login SET intentos = GREATEST(intentos - 1, 0) WHERE clave = $1', [id(clave)]);
    },
    async resetKey(clave) {
      await pool.query('DELETE FROM seguridad.intentos_login WHERE clave = $1', [id(clave)]);
    },
  };
}

module.exports = { crearStore };
