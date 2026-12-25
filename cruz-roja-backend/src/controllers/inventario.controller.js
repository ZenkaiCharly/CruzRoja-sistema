const pool = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');
const { registrarBitacora } = require('../utils/bitacora');

/* ==================================== ITEMS DE INVENTARIO ==================================== */

const SELECT_BASE = `
  SELECT i.*, c.nombre AS categoria, p.nombre AS proveedor, v.nombre AS vehiculo, v.codigo AS vehiculo_codigo
    FROM inventario.inventario i
    JOIN inventario.categorias_inventario c ON c.id = i.categoria_id
    LEFT JOIN inventario.proveedores p ON p.id = i.proveedor_id
    LEFT JOIN inventario.vehiculos v ON v.id = i.vehiculo_id
`;

// GET /api/inventario?categoria=1&bajo_stock=true&vehiculo=2&q=texto
const listar = asyncHandler(async (req, res) => {
  const { categoria, bajo_stock, vehiculo, q } = req.query;
  const condiciones = [];
  const valores = [];

  if (categoria) {
    valores.push(categoria);
    condiciones.push(`i.categoria_id = $${valores.length}`);
  }
  if (vehiculo) {
    valores.push(vehiculo);
    condiciones.push(`i.vehiculo_id = $${valores.length}`);
  }
  if (bajo_stock === 'true') {
    condiciones.push(`i.stock_actual <= i.stock_minimo`);
  }
  if (q) {
    valores.push(`%${q}%`);
    condiciones.push(`(i.nombre ILIKE $${valores.length} OR i.codigo ILIKE $${valores.length})`);
  }

  const where = condiciones.length ? `WHERE ${condiciones.join(' AND ')}` : '';
  const { rows } = await pool.query(`${SELECT_BASE} ${where} ORDER BY i.nombre`, valores);
  res.json(rows);
});

const obtener = asyncHandler(async (req, res) => {
  const { rows } = await pool.query(`${SELECT_BASE} WHERE i.id = $1`, [req.params.id]);
  if (rows.length === 0) return res.status(404).json({ error: 'Artículo no encontrado.' });
  res.json(rows[0]);
});

const crear = asyncHandler(async (req, res) => {
  const { categoria_id, proveedor_id, vehiculo_id, codigo, nombre, descripcion, unidad_medida, stock_minimo, ubicacion } = req.body;

  if (!categoria_id || !nombre) {
    return res.status(400).json({ error: 'categoria_id y nombre son requeridos.' });
  }

  const { rows } = await pool.query(
    `INSERT INTO inventario.inventario
        (categoria_id, proveedor_id, vehiculo_id, codigo, nombre, descripcion, unidad_medida, stock_minimo, ubicacion)
     VALUES ($1, $2, $3, $4, $5, $6, COALESCE($7, 'unidad'), COALESCE($8, 0), $9)
     RETURNING *`,
    [categoria_id, proveedor_id || null, vehiculo_id || null, codigo || null, nombre, descripcion || null, unidad_medida, stock_minimo, ubicacion || null]
  );
  res.status(201).json(rows[0]);
});

const actualizar = asyncHandler(async (req, res) => {
  const campos = ['categoria_id', 'proveedor_id', 'vehiculo_id', 'codigo', 'nombre', 'descripcion', 'unidad_medida', 'stock_minimo', 'ubicacion', 'activo'];
  const columnas = campos.filter((c) => c in req.body);
  if (columnas.length === 0) return res.status(400).json({ error: 'No se enviaron campos para actualizar.' });

  const sets = columnas.map((c, i) => `${c} = $${i + 1}`).join(', ');
  const valores = columnas.map((c) => req.body[c]);

  const { rows } = await pool.query(
    `UPDATE inventario.inventario SET ${sets} WHERE id = $${columnas.length + 1} RETURNING *`,
    [...valores, req.params.id]
  );
  if (rows.length === 0) return res.status(404).json({ error: 'Artículo no encontrado.' });
  res.json(rows[0]);
});

const eliminar = asyncHandler(async (req, res) => {
  const { rows } = await pool.query(
    `UPDATE inventario.inventario SET activo = FALSE WHERE id = $1 RETURNING id`,
    [req.params.id]
  );
  if (rows.length === 0) return res.status(404).json({ error: 'Artículo no encontrado.' });
  res.json({ mensaje: 'Artículo desactivado correctamente.' });
});

/* ================================== MOVIMIENTOS DE INVENTARIO ================================== */

// GET /api/inventario/:id/movimientos
const listarMovimientos = asyncHandler(async (req, res) => {
  const { rows } = await pool.query(
    `SELECT m.*, tm.nombre AS tipo_movimiento
       FROM inventario.movimientos_inventario m
       JOIN inventario.tipos_movimiento_inventario tm ON tm.id = m.tipo_movimiento_id
      WHERE m.inventario_id = $1
      ORDER BY m.fecha DESC`,
    [req.params.id]
  );
  res.json(rows);
});

// POST /api/inventario/:id/movimientos
// El trigger trg_movimiento_actualiza_stock en Postgres se encarga de sumar/restar el stock.
const registrarMovimiento = asyncHandler(async (req, res) => {
  const { tipo_movimiento_id, cantidad, motivo, persona_asignada_id } = req.body;

  if (!tipo_movimiento_id || !cantidad) {
    return res.status(400).json({ error: 'tipo_movimiento_id y cantidad son requeridos.' });
  }
  if (cantidad <= 0) {
    return res.status(400).json({ error: 'La cantidad debe ser mayor a 0.' });
  }

  const { rows } = await pool.query(
    `INSERT INTO inventario.movimientos_inventario
        (inventario_id, tipo_movimiento_id, usuario_id, persona_asignada_id, cantidad, motivo)
     VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
    [req.params.id, tipo_movimiento_id, req.user.id, persona_asignada_id || null, cantidad, motivo || null]
  );

  const { rows: itemRows } = await pool.query(`SELECT nombre FROM inventario.inventario WHERE id = $1`, [req.params.id]);
  await registrarBitacora({
    usuarioId: req.user?.id,
    accion: 'MOVIMIENTO_INVENTARIO',
    tablaAfectada: 'inventario.movimientos_inventario',
    registroId: rows[0].id,
    detalle: `Movimiento de ${cantidad} en "${itemRows[0]?.nombre || req.params.id}"`,
  });

  res.status(201).json(rows[0]);
});

module.exports = { listar, obtener, crear, actualizar, eliminar, listarMovimientos, registrarMovimiento };
