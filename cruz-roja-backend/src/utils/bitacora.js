const pool = require('../config/db');

/**
 * Registra una acción en seguridad.bitacora.
 * No lanza error si falla (la auditoría nunca debe romper la operación principal),
 * solo lo deja en consola.
 */
async function registrarBitacora({ usuarioId, accion, tablaAfectada, registroId, detalle }) {
  try {
    await pool.query(
      `INSERT INTO seguridad.bitacora (usuario_id, accion, tabla_afectada, registro_id, detalle)
       VALUES ($1, $2, $3, $4, $5)`,
      [usuarioId || null, accion, tablaAfectada || null, registroId || null, detalle || null]
    );
  } catch (err) {
    console.error('No se pudo registrar en bitácora:', err.message);
  }
}

module.exports = { registrarBitacora };
