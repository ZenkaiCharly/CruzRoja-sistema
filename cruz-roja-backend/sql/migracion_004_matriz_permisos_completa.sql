-- Completa la matriz de permisos para todos los roles y ventanas activos.
-- No concede permisos nuevos: crea las filas faltantes con todo en FALSE.

INSERT INTO seguridad.roles_ventanas (
  rol_id,
  ventana_id,
  puede_ver,
  puede_crear,
  puede_editar,
  puede_eliminar
)
SELECT
  r.id,
  v.id,
  FALSE,
  FALSE,
  FALSE,
  FALSE
FROM seguridad.roles r
CROSS JOIN seguridad.ventanas v
WHERE r.activo = TRUE
  AND v.activo = TRUE
  AND NOT EXISTS (
    SELECT 1
    FROM seguridad.roles_ventanas rv
    WHERE rv.rol_id = r.id
      AND rv.ventana_id = v.id
  );
