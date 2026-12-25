-- =====================================================================
--  Ventanas (pantallas/menú) del sistema, alineadas 1:1 con las rutas
--  que usa el middleware checkPermiso() del backend Node.js.
--  Corré esto DESPUÉS del schema_cruz_roja_postgresql.sql
-- =====================================================================

INSERT INTO seguridad.ventanas (nombre, ruta, icono, orden) VALUES
 ('Personas',    '/personas',    'users',     10),
 ('Inventario',  '/inventario',  'package',   20),
 ('Catálogos',   '/catalogos',   'list',      30),
 ('Usuarios',    '/usuarios',    'user-cog',  40),
 ('Roles',       '/roles',       'shield',    50),
 ('Ventanas',    '/ventanas',    'layout',    60);
