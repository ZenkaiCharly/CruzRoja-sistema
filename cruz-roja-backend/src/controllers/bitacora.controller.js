const pool = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');

// GET /api/bitacora?limite=100&accion=CREAR&usuario_id=1
const listar = asyncHandler(async (req, res) => {
  const { limite, accion, usuario_id } = req.query;
  const condiciones = [];
  const valores = [];

  if (accion) {
    valores.push(accion);
    condiciones.push(`b.accion = $${valores.length}`);
  }
  if (usuario_id) {
    valores.push(usuario_id);
    condiciones.push(`b.usuario_id = $${valores.length}`);
  }

  const tope = limite === undefined ? 200 : Number(limite);
  if (!Number.isInteger(tope) || tope < 1 || tope > 500) {
    return res.status(400).json({ error: 'limite debe ser un entero entre 1 y 500.' });
  }
  const where = condiciones.length ? `WHERE ${condiciones.join(' AND ')}` : '';

  valores.push(tope);
  const { rows } = await pool.query(
    `SELECT b.id, b.accion, b.tabla_afectada, b.registro_id, b.detalle, b.creado_en,
            u.nombre_usuario
       FROM seguridad.bitacora b
       LEFT JOIN seguridad.usuarios u ON u.id = b.usuario_id
       ${where}
      ORDER BY b.creado_en DESC
      LIMIT $${valores.length}`,
    valores
  );
  res.json(rows);
});

module.exports = { listar };
