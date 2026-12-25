const pool = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');

// GET /api/reportes/resumen
const resumen = asyncHandler(async (req, res) => {
  const [
    porTipo,
    porEstado,
    porSeccion,
    porPuesto,
    porEscolaridad,
    totalesInventario,
    totalesVehiculos,
  ] = await Promise.all([
    pool.query(`
      SELECT tp.nombre AS etiqueta, count(*) AS total
        FROM expediente.personas p
        JOIN expediente.tipos_persona tp ON tp.id = p.tipo_persona_id
       GROUP BY tp.nombre ORDER BY tp.nombre`),
    pool.query(`
      SELECT ep.nombre AS etiqueta, count(*) AS total
        FROM expediente.personas p
        JOIN expediente.estados_persona ep ON ep.id = p.estado_id
       GROUP BY ep.nombre ORDER BY ep.nombre`),
    pool.query(`
      SELECT sv.nombre AS etiqueta, count(*) AS total
        FROM expediente.personas p
        JOIN expediente.secciones_voluntariado sv ON sv.id = p.seccion_voluntariado_id
       GROUP BY sv.nombre ORDER BY total DESC`),
    pool.query(`
      SELECT pu.nombre AS etiqueta, count(*) AS total
        FROM expediente.personas p
        JOIN expediente.puestos pu ON pu.id = p.puesto_id
       GROUP BY pu.nombre ORDER BY total DESC`),
    pool.query(`
      SELECT ne.nombre AS etiqueta, count(*) AS total
        FROM expediente.personas p
        JOIN expediente.niveles_escolaridad ne ON ne.id = p.escolaridad_id
       GROUP BY ne.nombre ORDER BY total DESC`),
    pool.query(`
      SELECT count(*) AS total_articulos,
             count(*) FILTER (WHERE stock_actual <= stock_minimo) AS articulos_bajo_stock
        FROM inventario.inventario WHERE activo = TRUE`),
    pool.query(`SELECT count(*) AS total_vehiculos FROM inventario.vehiculos WHERE activo = TRUE`),
  ]);

  res.json({
    personas_por_tipo: porTipo.rows,
    personas_por_estado: porEstado.rows,
    voluntarios_por_seccion: porSeccion.rows,
    permanentes_por_puesto: porPuesto.rows,
    personas_por_escolaridad: porEscolaridad.rows,
    inventario: totalesInventario.rows[0],
    vehiculos: totalesVehiculos.rows[0],
  });
});

module.exports = { resumen };
