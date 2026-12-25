const pool = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');
const { tienePermiso } = require('../utils/permisos');

/**
 * Lista blanca de catálogos permitidos.
 * "clave" es lo que se usa en la URL: /api/catalogos/:clave
 * Nunca se arma el nombre de tabla a partir de lo que manda el cliente sin pasar por esta lista,
 * así se evita cualquier inyección SQL por nombre de tabla/columna.
 */
const CATALOGOS = {
  'tipos-persona': { schema: 'expediente', tabla: 'tipos_persona', columnas: ['nombre'] },
  'niveles-escolaridad': { schema: 'expediente', tabla: 'niveles_escolaridad', columnas: ['nombre'] },
  puestos: { schema: 'expediente', tabla: 'puestos', columnas: ['nombre'] },
  'secciones-voluntariado': { schema: 'expediente', tabla: 'secciones_voluntariado', columnas: ['nombre'] },
  'estados-persona': { schema: 'expediente', tabla: 'estados_persona', columnas: ['nombre'] },
  'tipos-licencia': { schema: 'expediente', tabla: 'tipos_licencia', columnas: ['codigo'] },
  'tipos-documento': { schema: 'expediente', tabla: 'tipos_documento', columnas: ['nombre'] },
  'tipos-reconocimiento': { schema: 'expediente', tabla: 'tipos_reconocimiento', columnas: ['nombre'] },
  'tipos-incidente': { schema: 'expediente', tabla: 'tipos_incidente', columnas: ['nombre'] },
  'tipos-alerta': { schema: 'expediente', tabla: 'tipos_alerta', columnas: ['nombre'] },
  capacitaciones: {
    schema: 'expediente',
    tabla: 'catalogo_capacitaciones',
    columnas: ['nombre', 'descripcion', 'requiere_recertificacion', 'vigencia_meses'],
  },
  'categorias-inventario': { schema: 'inventario', tabla: 'categorias_inventario', columnas: ['nombre'] },
  proveedores: {
    schema: 'inventario',
    tabla: 'proveedores',
    columnas: ['nombre', 'telefono', 'correo', 'direccion', 'activo'],
  },
  'tipos-movimiento-inventario': {
    schema: 'inventario',
    tabla: 'tipos_movimiento_inventario',
    columnas: ['nombre'],
  },
};

function resolverCatalogo(req, res) {
  const config = Object.hasOwn(CATALOGOS, req.params.catalogo) ? CATALOGOS[req.params.catalogo] : null;
  if (!config) {
    res.status(404).json({ error: `Catálogo "${req.params.catalogo}" no existe.` });
    return null;
  }
  return config;
}

// GET /api/catalogos           -> lista de catálogos disponibles
const listarCatalogosDisponibles = (req, res) => {
  res.json(Object.keys(CATALOGOS));
};

// Los formularios pueden leer sus catalogos sin administrar todos los catalogos.
const verificarLectura = asyncHandler(async (req, res, next) => {
  const config = resolverCatalogo(req, res);
  if (!config) return;
  const modulo = config.schema === 'inventario' ? '/inventario' : '/personas';
  if (!await tienePermiso(req.user.id, ['/catalogos', modulo])) {
    return res.status(403).json({ error: 'No tenes permiso para consultar este catalogo.' });
  }
  next();
});

// GET /api/catalogos/:catalogo
const listar = asyncHandler(async (req, res) => {
  const config = resolverCatalogo(req, res);
  if (!config) return;

  const { rows } = await pool.query(
    `SELECT * FROM ${config.schema}.${config.tabla} ORDER BY id`
  );
  res.json(rows);
});

// POST /api/catalogos/:catalogo
const crear = asyncHandler(async (req, res) => {
  const config = resolverCatalogo(req, res);
  if (!config) return;

  const columnas = config.columnas.filter((c) => c in req.body);
  if (columnas.length === 0) {
    return res.status(400).json({ error: 'No se enviaron columnas válidas.' });
  }

  const valores = columnas.map((c) => req.body[c]);
  const placeholders = columnas.map((_, i) => `$${i + 1}`).join(', ');

  const { rows } = await pool.query(
    `INSERT INTO ${config.schema}.${config.tabla} (${columnas.join(', ')})
     VALUES (${placeholders}) RETURNING *`,
    valores
  );
  res.status(201).json(rows[0]);
});

// PUT /api/catalogos/:catalogo/:id
const actualizar = asyncHandler(async (req, res) => {
  const config = resolverCatalogo(req, res);
  if (!config) return;

  const columnas = config.columnas.filter((c) => c in req.body);
  if (columnas.length === 0) {
    return res.status(400).json({ error: 'No se enviaron columnas válidas.' });
  }

  const sets = columnas.map((c, i) => `${c} = $${i + 1}`).join(', ');
  const valores = columnas.map((c) => req.body[c]);

  const { rows } = await pool.query(
    `UPDATE ${config.schema}.${config.tabla} SET ${sets} WHERE id = $${columnas.length + 1} RETURNING *`,
    [...valores, req.params.id]
  );

  if (rows.length === 0) return res.status(404).json({ error: 'Registro no encontrado.' });
  res.json(rows[0]);
});

// DELETE /api/catalogos/:catalogo/:id
const eliminar = asyncHandler(async (req, res) => {
  const config = resolverCatalogo(req, res);
  if (!config) return;

  await pool.query(`DELETE FROM ${config.schema}.${config.tabla} WHERE id = $1`, [req.params.id]);
  res.json({ mensaje: 'Registro eliminado correctamente.' });
});

module.exports = { listarCatalogosDisponibles, verificarLectura, listar, crear, actualizar, eliminar };
