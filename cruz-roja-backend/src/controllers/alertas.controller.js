const pool = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');
const { tienePermiso } = require('../utils/permisos');

// GET /api/alertas/licencias-por-vencer
const licenciasPorVencer = asyncHandler(async (req, res) => {
  const { rows } = await pool.query(`SELECT * FROM expediente.vw_licencias_por_vencer ORDER BY fecha_vencimiento`);
  res.json(rows);
});

// GET /api/alertas/capacitaciones-por-vencer
const capacitacionesPorVencer = asyncHandler(async (req, res) => {
  const { rows } = await pool.query(`SELECT * FROM expediente.vw_capacitaciones_por_vencer ORDER BY fecha_vencimiento`);
  res.json(rows);
});

// GET /api/alertas/cumpleanos-mes
const cumpleanosMes = asyncHandler(async (req, res) => {
  const { rows } = await pool.query(`SELECT * FROM expediente.vw_cumpleanos_mes ORDER BY fecha_nacimiento`);
  res.json(rows);
});

// GET /api/alertas/aniversarios-mes
const aniversariosMes = asyncHandler(async (req, res) => {
  const { rows } = await pool.query(`SELECT * FROM expediente.vw_aniversarios_mes ORDER BY fecha_ingreso`);
  res.json(rows);
});

// GET /api/alertas/inventario-bajo-stock
const inventarioBajoStock = asyncHandler(async (req, res) => {
  const { rows } = await pool.query(`SELECT * FROM inventario.vw_inventario_bajo_stock ORDER BY nombre`);
  res.json(rows);
});

// GET /api/alertas/resumen  -> todo junto, ideal para un dashboard inicial
const resumen = asyncHandler(async (req, res) => {
  const [personas, inventario] = await Promise.all([
    tienePermiso(req.user.id, '/personas'), tienePermiso(req.user.id, '/inventario'),
  ]);
  const consultar = (permitido, sql) => permitido ? pool.query(sql) : Promise.resolve({ rows: [] });
  const [licencias, capacitaciones, cumpleanos, aniversarios, stock] = await Promise.all([
    consultar(personas, `SELECT * FROM expediente.vw_licencias_por_vencer`),
    consultar(personas, `SELECT * FROM expediente.vw_capacitaciones_por_vencer`),
    consultar(personas, `SELECT * FROM expediente.vw_cumpleanos_mes`),
    consultar(personas, `SELECT * FROM expediente.vw_aniversarios_mes`),
    consultar(inventario, `SELECT * FROM inventario.vw_inventario_bajo_stock`),
  ]);

  res.json({
    acceso: { personas, inventario },
    licencias_por_vencer: licencias.rows,
    capacitaciones_por_vencer: capacitaciones.rows,
    cumpleanos_mes: cumpleanos.rows,
    aniversarios_mes: aniversarios.rows,
    inventario_bajo_stock: stock.rows,
  });
});

module.exports = { licenciasPorVencer, capacitacionesPorVencer, cumpleanosMes, aniversariosMes, inventarioBajoStock, resumen };
