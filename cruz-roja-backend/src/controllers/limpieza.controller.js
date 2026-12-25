const pool = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');
const { registrarBitacora } = require('../utils/bitacora');

const SELECT_INVENTARIO = `
  SELECT *
    FROM limpieza.inventario_limpieza
`;

function semanaActual() {
  const hoy = new Date();
  const dia = hoy.getDay() || 7;
  hoy.setDate(hoy.getDate() - dia + 1);
  return hoy.toISOString().slice(0, 10);
}

/* ============================== INVENTARIO DE LIMPIEZA ============================== */

const listarInventario = asyncHandler(async (req, res) => {
  const { q, lugar, bajo_stock } = req.query;
  const condiciones = ['activo = TRUE'];
  const valores = [];

  if (q) {
    valores.push(`%${q}%`);
    condiciones.push(`(nombre ILIKE $${valores.length} OR descripcion ILIKE $${valores.length})`);
  }
  if (lugar) {
    valores.push(`%${lugar}%`);
    condiciones.push(`lugar ILIKE $${valores.length}`);
  }
  if (bajo_stock === 'true') {
    condiciones.push('cantidad <= stock_minimo');
  }

  const { rows } = await pool.query(
    `${SELECT_INVENTARIO} WHERE ${condiciones.join(' AND ')} ORDER BY lugar, nombre`,
    valores
  );
  res.json(rows);
});

const crearInventario = asyncHandler(async (req, res) => {
  const { nombre, cantidad, unidad_medida, lugar, descripcion, stock_minimo } = req.body;
  if (!nombre || !lugar) {
    return res.status(400).json({ error: 'nombre y lugar son requeridos.' });
  }

  const { rows } = await pool.query(
    `INSERT INTO limpieza.inventario_limpieza
        (nombre, cantidad, unidad_medida, lugar, descripcion, stock_minimo)
     VALUES ($1, COALESCE($2, 0), COALESCE($3, 'unidad'), $4, $5, COALESCE($6, 0))
     RETURNING *`,
    [nombre, cantidad, unidad_medida, lugar, descripcion || null, stock_minimo]
  );

  await registrarBitacora({
    usuarioId: req.user?.id,
    accion: 'CREAR_INVENTARIO_LIMPIEZA',
    tablaAfectada: 'limpieza.inventario_limpieza',
    registroId: rows[0].id,
    detalle: `Se agregó "${rows[0].nombre}" en ${rows[0].lugar}`,
  });

  res.status(201).json(rows[0]);
});

const actualizarInventario = asyncHandler(async (req, res) => {
  const campos = ['nombre', 'cantidad', 'unidad_medida', 'lugar', 'descripcion', 'stock_minimo', 'activo'];
  const columnas = campos.filter((c) => c in req.body);
  if (columnas.length === 0) return res.status(400).json({ error: 'No se enviaron campos para actualizar.' });

  const sets = columnas.map((c, i) => `${c} = $${i + 1}`).join(', ');
  const valores = columnas.map((c) => req.body[c]);
  const { rows } = await pool.query(
    `UPDATE limpieza.inventario_limpieza SET ${sets} WHERE id = $${columnas.length + 1} RETURNING *`,
    [...valores, req.params.id]
  );
  if (rows.length === 0) return res.status(404).json({ error: 'Artículo de limpieza no encontrado.' });

  await registrarBitacora({
    usuarioId: req.user?.id,
    accion: 'EDITAR_INVENTARIO_LIMPIEZA',
    tablaAfectada: 'limpieza.inventario_limpieza',
    registroId: rows[0].id,
    detalle: `Se editó "${rows[0].nombre}"`,
  });

  res.json(rows[0]);
});

const eliminarInventario = asyncHandler(async (req, res) => {
  const { rows } = await pool.query(
    `UPDATE limpieza.inventario_limpieza SET activo = FALSE WHERE id = $1 RETURNING id, nombre`,
    [req.params.id]
  );
  if (rows.length === 0) return res.status(404).json({ error: 'Artículo de limpieza no encontrado.' });
  res.json({ mensaje: 'Artículo de limpieza desactivado correctamente.' });
});

/* ============================== ASIGNACIONES SEMANALES ============================== */

const listarAsignaciones = asyncHandler(async (req, res) => {
  const semana = req.query.semana || semanaActual();
  const { estado } = req.query;
  const valores = [semana];
  const condiciones = ['a.semana_inicio = $1'];

  if (estado) {
    valores.push(estado);
    condiciones.push(`a.estado = $${valores.length}`);
  }

  const { rows } = await pool.query(
    `SELECT a.*,
            trim(concat_ws(' ', p.nombre, p.apellido1, p.apellido2)) AS persona
       FROM limpieza.asignaciones_limpieza a
       LEFT JOIN expediente.personas p ON p.id = a.persona_id
      WHERE ${condiciones.join(' AND ')}
      ORDER BY a.turno, a.lugar, persona`,
    valores
  );
  res.json(rows);
});

const crearAsignacion = asyncHandler(async (req, res) => {
  const { persona_id, semana_inicio, lugar, tarea, turno, estado, observaciones } = req.body;
  if (!semana_inicio || !lugar || !tarea) {
    return res.status(400).json({ error: 'semana_inicio, lugar y tarea son requeridos.' });
  }

  const { rows } = await pool.query(
    `INSERT INTO limpieza.asignaciones_limpieza
        (persona_id, semana_inicio, lugar, tarea, turno, estado, observaciones)
     VALUES ($1, $2, $3, $4, COALESCE($5, 'Manana'), COALESCE($6, 'Pendiente'), $7)
     RETURNING *`,
    [persona_id || null, semana_inicio, lugar, tarea, turno, estado, observaciones || null]
  );
  res.status(201).json(rows[0]);
});

const actualizarAsignacion = asyncHandler(async (req, res) => {
  const campos = ['persona_id', 'semana_inicio', 'lugar', 'tarea', 'turno', 'estado', 'observaciones'];
  const columnas = campos.filter((c) => c in req.body);
  if (columnas.length === 0) return res.status(400).json({ error: 'No se enviaron campos para actualizar.' });

  const sets = columnas.map((c, i) => `${c} = $${i + 1}`).join(', ');
  const valores = columnas.map((c) => req.body[c]);
  const { rows } = await pool.query(
    `UPDATE limpieza.asignaciones_limpieza SET ${sets} WHERE id = $${columnas.length + 1} RETURNING *`,
    [...valores, req.params.id]
  );
  if (rows.length === 0) return res.status(404).json({ error: 'Asignación no encontrada.' });
  res.json(rows[0]);
});

const eliminarAsignacion = asyncHandler(async (req, res) => {
  await pool.query(`DELETE FROM limpieza.asignaciones_limpieza WHERE id = $1`, [req.params.id]);
  res.json({ mensaje: 'Asignación eliminada correctamente.' });
});

/* ================================= REPORTES Y AVISOS ================================= */

const listarReportes = asyncHandler(async (req, res) => {
  const { estado, prioridad, desde, hasta } = req.query;
  const condiciones = [];
  const valores = [];

  if (estado) {
    valores.push(estado);
    condiciones.push(`r.estado = $${valores.length}`);
  }
  if (prioridad) {
    valores.push(prioridad);
    condiciones.push(`r.prioridad = $${valores.length}`);
  }
  if (desde) {
    valores.push(desde);
    condiciones.push(`r.fecha_reporte::date >= $${valores.length}`);
  }
  if (hasta) {
    valores.push(hasta);
    condiciones.push(`r.fecha_reporte::date <= $${valores.length}`);
  }

  const where = condiciones.length ? `WHERE ${condiciones.join(' AND ')}` : '';
  const { rows } = await pool.query(
    `SELECT r.*,
            trim(concat_ws(' ', p.nombre, p.apellido1, p.apellido2)) AS persona_reporta
       FROM limpieza.reportes_limpieza r
       LEFT JOIN expediente.personas p ON p.id = r.persona_reporta_id
      ${where}
      ORDER BY
        CASE r.prioridad WHEN 'Critica' THEN 1 WHEN 'Alta' THEN 2 WHEN 'Media' THEN 3 ELSE 4 END,
        r.fecha_reporte DESC`,
    valores
  );
  res.json(rows);
});

const crearReporte = asyncHandler(async (req, res) => {
  const { persona_reporta_id, lugar, tipo, prioridad, descripcion, estado, resolucion } = req.body;
  if (!lugar || !descripcion) {
    return res.status(400).json({ error: 'lugar y descripcion son requeridos.' });
  }

  const estadoFinal = estado || 'Abierto';
  const { rows } = await pool.query(
    `INSERT INTO limpieza.reportes_limpieza
        (persona_reporta_id, lugar, tipo, prioridad, descripcion, estado, fecha_resuelto, resolucion, creado_por_usuario_id)
     VALUES ($1, $2, COALESCE($3, 'Reporte'), COALESCE($4, 'Media'), $5, $6,
             CASE WHEN $6 IN ('Resuelto', 'Cerrado') THEN now() ELSE NULL END,
             $7, $8)
     RETURNING *`,
    [persona_reporta_id || null, lugar, tipo, prioridad, descripcion, estadoFinal, resolucion || null, req.user?.id || null]
  );
  res.status(201).json(rows[0]);
});

const actualizarReporte = asyncHandler(async (req, res) => {
  const campos = ['persona_reporta_id', 'lugar', 'tipo', 'prioridad', 'descripcion', 'estado', 'resolucion'];
  const columnas = campos.filter((c) => c in req.body);
  if (columnas.length === 0) return res.status(400).json({ error: 'No se enviaron campos para actualizar.' });

  const sets = columnas.map((c, i) => `${c} = $${i + 1}`).join(', ');
  const valores = columnas.map((c) => req.body[c]);
  const estadoIndex = columnas.indexOf('estado');
  const fechaResuelto = estadoIndex >= 0
    ? `, fecha_resuelto = CASE WHEN $${estadoIndex + 1} IN ('Resuelto', 'Cerrado') THEN COALESCE(fecha_resuelto, now()) ELSE NULL END`
    : '';

  const { rows } = await pool.query(
    `UPDATE limpieza.reportes_limpieza SET ${sets}${fechaResuelto} WHERE id = $${columnas.length + 1} RETURNING *`,
    [...valores, req.params.id]
  );
  if (rows.length === 0) return res.status(404).json({ error: 'Reporte no encontrado.' });
  res.json(rows[0]);
});

const eliminarReporte = asyncHandler(async (req, res) => {
  await pool.query(`DELETE FROM limpieza.reportes_limpieza WHERE id = $1`, [req.params.id]);
  res.json({ mensaje: 'Reporte eliminado correctamente.' });
});

/* ===================================== INDICADORES ===================================== */

const resumen = asyncHandler(async (req, res) => {
  const semana = req.query.semana || semanaActual();
  const [
    inventario,
    asignaciones,
    reportesEstado,
    reportesPrioridad,
    personasSemana,
  ] = await Promise.all([
    pool.query(`
      SELECT count(*)::int AS total_articulos,
             count(*) FILTER (WHERE cantidad <= stock_minimo)::int AS bajo_stock
        FROM limpieza.inventario_limpieza
       WHERE activo = TRUE`),
    pool.query(`
      SELECT estado AS etiqueta, count(*)::int AS total
        FROM limpieza.asignaciones_limpieza
       WHERE semana_inicio = $1
       GROUP BY estado
       ORDER BY estado`, [semana]),
    pool.query(`
      SELECT estado AS etiqueta, count(*)::int AS total
        FROM limpieza.reportes_limpieza
       GROUP BY estado
       ORDER BY estado`),
    pool.query(`
      SELECT prioridad AS etiqueta, count(*)::int AS total
        FROM limpieza.reportes_limpieza
       WHERE estado NOT IN ('Resuelto', 'Cerrado')
       GROUP BY prioridad
       ORDER BY CASE prioridad WHEN 'Critica' THEN 1 WHEN 'Alta' THEN 2 WHEN 'Media' THEN 3 ELSE 4 END`),
    pool.query(`
      SELECT a.id, a.lugar, a.tarea, a.turno, a.estado,
             trim(concat_ws(' ', p.nombre, p.apellido1, p.apellido2)) AS persona
        FROM limpieza.asignaciones_limpieza a
        LEFT JOIN expediente.personas p ON p.id = a.persona_id
       WHERE a.semana_inicio = $1
       ORDER BY a.turno, a.lugar`, [semana]),
  ]);

  res.json({
    semana,
    inventario: inventario.rows[0],
    asignaciones_por_estado: asignaciones.rows,
    reportes_por_estado: reportesEstado.rows,
    reportes_abiertos_por_prioridad: reportesPrioridad.rows,
    personas_semana: personasSemana.rows,
  });
});

module.exports = {
  listarInventario,
  crearInventario,
  actualizarInventario,
  eliminarInventario,
  listarAsignaciones,
  crearAsignacion,
  actualizarAsignacion,
  eliminarAsignacion,
  listarReportes,
  crearReporte,
  actualizarReporte,
  eliminarReporte,
  resumen,
};
