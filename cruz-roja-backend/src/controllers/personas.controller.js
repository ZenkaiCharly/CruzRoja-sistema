const pool = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');
const { registrarBitacora } = require('../utils/bitacora');

const SELECT_BASE = `
  SELECT p.*,
         tp.nombre  AS tipo_persona,
         ne.nombre  AS escolaridad,
         pu.nombre  AS puesto,
         sv.nombre  AS seccion_voluntariado,
         ep.nombre  AS estado
    FROM expediente.personas p
    LEFT JOIN expediente.tipos_persona tp          ON tp.id = p.tipo_persona_id
    LEFT JOIN expediente.niveles_escolaridad ne     ON ne.id = p.escolaridad_id
    LEFT JOIN expediente.puestos pu                 ON pu.id = p.puesto_id
    LEFT JOIN expediente.secciones_voluntariado sv  ON sv.id = p.seccion_voluntariado_id
    LEFT JOIN expediente.estados_persona ep         ON ep.id = p.estado_id
`;

// Cuenta licencias y capacitaciones de cada persona que vencen dentro de 30 días,
// para poder mostrar un badge de alerta directo en el listado.
const SELECT_ALERTAS = `
  SELECT p.id AS persona_id,
         (SELECT count(*) FROM expediente.licencias_conducir l
           WHERE l.persona_id = p.id
             AND l.fecha_vencimiento BETWEEN CURRENT_DATE AND CURRENT_DATE + INTERVAL '30 days') AS licencias_por_vencer,
         (SELECT count(*) FROM expediente.persona_capacitaciones pc
           WHERE pc.persona_id = p.id
             AND pc.fecha_vencimiento IS NOT NULL
             AND pc.fecha_vencimiento BETWEEN CURRENT_DATE AND CURRENT_DATE + INTERVAL '30 days') AS capacitaciones_por_vencer
    FROM expediente.personas p
`;

// GET /api/personas?tipo=1&estado=1&q=texto
const listar = asyncHandler(async (req, res) => {
  const { tipo, estado, q } = req.query;
  const condiciones = [];
  const valores = [];

  if (tipo) {
    valores.push(tipo);
    condiciones.push(`p.tipo_persona_id = $${valores.length}`);
  }
  if (estado) {
    valores.push(estado);
    condiciones.push(`p.estado_id = $${valores.length}`);
  }
  if (q) {
    valores.push(`%${q}%`);
    condiciones.push(
      `(p.nombre ILIKE $${valores.length} OR p.apellido1 ILIKE $${valores.length} OR p.cedula ILIKE $${valores.length} OR p.codigo ILIKE $${valores.length})`
    );
  }

  const where = condiciones.length ? `WHERE ${condiciones.join(' AND ')}` : '';
  const { rows } = await pool.query(`${SELECT_BASE} ${where} ORDER BY p.apellido1, p.nombre`, valores);

  // Trae las alertas de vencimiento en una sola consulta aparte y las combina en memoria
  // (evita repetir subconsultas correlacionadas de más si la lista es larga).
  const { rows: alertas } = await pool.query(SELECT_ALERTAS);
  const mapaAlertas = new Map(alertas.map((a) => [a.persona_id, a]));

  const conAlertas = rows.map((p) => ({
    ...p,
    licencias_por_vencer: Number(mapaAlertas.get(p.id)?.licencias_por_vencer || 0),
    capacitaciones_por_vencer: Number(mapaAlertas.get(p.id)?.capacitaciones_por_vencer || 0),
  }));

  res.json(conAlertas);
});

// GET /api/personas/:id
const obtener = asyncHandler(async (req, res) => {
  const { rows } = await pool.query(`${SELECT_BASE} WHERE p.id = $1`, [req.params.personaId]);
  if (rows.length === 0) return res.status(404).json({ error: 'Persona no encontrada.' });
  res.json(rows[0]);
});

const CAMPOS = [
  'tipo_persona_id', 'codigo', 'cedula', 'nombre', 'apellido1', 'apellido2',
  'fecha_nacimiento', 'direccion_exacta', 'telefono_principal', 'telefono_alternativo',
  'correo_personal', 'correo_institucional', 'escolaridad_id', 'ocupacion',
  'permiso_vehiculo_emergencia', 'puesto_id', 'mes_vacaciones', 'seccion_voluntariado_id',
  'fecha_ingreso', 'fecha_salida', 'estado_id',
];

// POST /api/personas
const crear = asyncHandler(async (req, res) => {
  const columnas = CAMPOS.filter((c) => c in req.body);
  const requeridos = ['tipo_persona_id', 'codigo', 'cedula', 'nombre', 'apellido1', 'fecha_nacimiento', 'fecha_ingreso', 'estado_id'];
  const faltantes = requeridos.filter((c) => !(c in req.body));
  if (faltantes.length > 0) {
    return res.status(400).json({ error: `Faltan campos requeridos: ${faltantes.join(', ')}` });
  }

  const valores = columnas.map((c) => req.body[c]);
  const placeholders = columnas.map((_, i) => `$${i + 1}`).join(', ');

  const { rows } = await pool.query(
    `INSERT INTO expediente.personas (${columnas.join(', ')}) VALUES (${placeholders}) RETURNING *`,
    valores
  );

  await registrarBitacora({
    usuarioId: req.user?.id,
    accion: 'CREAR',
    tablaAfectada: 'expediente.personas',
    registroId: rows[0].id,
    detalle: `Se creó a ${rows[0].nombre} ${rows[0].apellido1} (código ${rows[0].codigo})`,
  });

  res.status(201).json(rows[0]);
});

// PUT /api/personas/:id
const actualizar = asyncHandler(async (req, res) => {
  const columnas = CAMPOS.filter((c) => c in req.body);
  if (columnas.length === 0) return res.status(400).json({ error: 'No se enviaron campos para actualizar.' });

  const sets = columnas.map((c, i) => `${c} = $${i + 1}`).join(', ');
  const valores = columnas.map((c) => req.body[c]);

  const { rows } = await pool.query(
    `UPDATE expediente.personas SET ${sets} WHERE id = $${columnas.length + 1} RETURNING *`,
    [...valores, req.params.personaId]
  );
  if (rows.length === 0) return res.status(404).json({ error: 'Persona no encontrada.' });

  await registrarBitacora({
    usuarioId: req.user?.id,
    accion: 'EDITAR',
    tablaAfectada: 'expediente.personas',
    registroId: rows[0].id,
    detalle: `Se editó a ${rows[0].nombre} ${rows[0].apellido1}`,
  });

  res.json(rows[0]);
});

// DELETE /api/personas/:id  -> baja lógica (no se borra el historial)
const eliminar = asyncHandler(async (req, res) => {
  const { rows } = await pool.query(
    `UPDATE expediente.personas
        SET estado_id = (SELECT id FROM expediente.estados_persona WHERE nombre = 'Inactivo'),
            fecha_salida = COALESCE(fecha_salida, CURRENT_DATE)
      WHERE id = $1 RETURNING id, nombre, apellido1, codigo`,
    [req.params.personaId]
  );
  if (rows.length === 0) return res.status(404).json({ error: 'Persona no encontrada.' });

  await registrarBitacora({
    usuarioId: req.user?.id,
    accion: 'DESACTIVAR',
    tablaAfectada: 'expediente.personas',
    registroId: rows[0].id,
    detalle: `Se desactivó a ${rows[0].nombre} ${rows[0].apellido1} (código ${rows[0].codigo})`,
  });

  res.json({ mensaje: 'Persona marcada como Inactiva.' });
});

module.exports = { listar, obtener, crear, actualizar, eliminar };
