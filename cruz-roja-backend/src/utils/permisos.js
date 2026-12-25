const pool = require('../config/db');

const COLUMNAS = {
  ver: 'puede_ver', crear: 'puede_crear', editar: 'puede_editar', eliminar: 'puede_eliminar',
};

async function tienePermiso(usuarioId, ruta, accion = 'ver') {
  if (!Object.hasOwn(COLUMNAS, accion)) throw new Error('Accion de permiso desconocida.');
  const columna = COLUMNAS[accion];
  const { rows } = await pool.query(
    `SELECT 1 FROM seguridad.usuarios_roles ur
       JOIN seguridad.usuarios u ON u.id = ur.usuario_id AND u.activo = TRUE
       JOIN seguridad.roles r ON r.id = ur.rol_id AND r.activo = TRUE
       JOIN seguridad.roles_ventanas rv ON rv.rol_id = ur.rol_id
       JOIN seguridad.ventanas v ON v.id = rv.ventana_id AND v.activo = TRUE
      WHERE ur.usuario_id = $1 AND v.ruta = ANY($2::text[]) AND rv.${columna} = TRUE
      LIMIT 1`,
    [usuarioId, Array.isArray(ruta) ? ruta : [ruta]]
  );
  return rows.length > 0;
}

module.exports = { tienePermiso, COLUMNAS };
