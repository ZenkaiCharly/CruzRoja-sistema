/**
 * Pruebas caja gris seguras para evidencia.
 * No imprime contrasenas, hashes, cedulas, nombres ni correos.
 *
 * Uso: node src/scripts/qaCajaGris.js
 */
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const pool = require('../config/db');

const { inspeccionar } = require('../config/almacenamiento');

function resultado(nombre, estado, detalle = '') {
  const marca = estado === 'OK' ? 'OK' : estado === 'WARN' ? 'WARN' : 'FAIL';
  console.log(`${marca.padEnd(5)} ${nombre}${detalle ? ` -> ${detalle}` : ''}`);
}

async function scalar(sql, params = []) {
  const { rows } = await pool.query(sql, params);
  return rows[0];
}

async function main() {
  console.log('QA caja gris - Cruz Roja');
  console.log(`Fecha: ${new Date().toISOString()}`);

  const identidad = await scalar(
    `SELECT current_database() AS db, current_user AS usuario_db, inet_server_port() AS puerto`
  );
  resultado('Conexion a PostgreSQL', 'OK', `db=${identidad.db}, usuario_db=${identidad.usuario_db}, puerto=${identidad.puerto}`);

  const schemas = await scalar(`
    SELECT count(*)::int AS total
      FROM information_schema.schemata
     WHERE schema_name IN ('seguridad', 'expediente', 'inventario', 'limpieza')
  `);
  resultado('Schemas requeridos', schemas.total === 4 ? 'OK' : 'FAIL', `${schemas.total}/4 encontrados`);

  const tablasLimpieza = await scalar(`
    SELECT count(*)::int AS total
      FROM information_schema.tables
     WHERE table_schema = 'limpieza'
       AND table_name IN ('inventario_limpieza', 'asignaciones_limpieza', 'reportes_limpieza')
  `);
  resultado('Tablas del modulo de limpieza', tablasLimpieza.total === 3 ? 'OK' : 'FAIL', `${tablasLimpieza.total}/3 encontradas`);

  const codigoInventario = await scalar(`
    SELECT is_nullable
      FROM information_schema.columns
     WHERE table_schema = 'inventario'
       AND table_name = 'inventario'
       AND column_name = 'codigo'
  `);
  resultado(
    'Codigo de inventario opcional en BD',
    codigoInventario?.is_nullable === 'YES' ? 'OK' : 'FAIL',
    `nullable=${codigoInventario?.is_nullable || 'NO_ENCONTRADO'}`
  );

  const rutasEsperadas = [
    '/personas',
    '/inventario',
    '/usuarios',
    '/roles',
    '/ventanas',
    '/catalogos',
    '/vehiculos',
    '/limpieza-inventario',
    '/limpieza-reportes',
    '/reportes',
    '/auditoria',
  ];
  const ventanas = await scalar(
    `SELECT count(*)::int AS total FROM seguridad.ventanas WHERE ruta = ANY($1::text[])`,
    [rutasEsperadas]
  );
  resultado('Ventanas principales registradas', ventanas.total === rutasEsperadas.length ? 'OK' : 'FAIL', `${ventanas.total}/${rutasEsperadas.length}`);

  const permisosAdmin = await scalar(`
    SELECT count(*)::int AS faltantes
      FROM seguridad.ventanas v
     WHERE v.activo = TRUE
       AND NOT EXISTS (
         SELECT 1
           FROM seguridad.roles r
           JOIN seguridad.roles_ventanas rv ON rv.rol_id = r.id
          WHERE r.nombre = 'Administrador'
            AND r.activo = TRUE
            AND rv.ventana_id = v.id
            AND rv.puede_ver = TRUE
            AND rv.puede_crear = TRUE
            AND rv.puede_editar = TRUE
            AND rv.puede_eliminar = TRUE
       )
  `);
  resultado('Administrador con permisos completos', permisosAdmin.faltantes === 0 ? 'OK' : 'WARN', `ventanas activas sin permiso total=${permisosAdmin.faltantes}`);

  const usuariosSinRol = await scalar(`
    SELECT count(*)::int AS total
      FROM seguridad.usuarios u
      LEFT JOIN seguridad.usuarios_roles ur ON ur.usuario_id = u.id
     WHERE u.activo = TRUE
       AND ur.usuario_id IS NULL
  `);
  resultado('Usuarios activos con rol asignado', usuariosSinRol.total === 0 ? 'OK' : 'WARN', `usuarios activos sin rol=${usuariosSinRol.total}`);

  const rolesSinPermisos = await scalar(`
    SELECT count(*)::int AS total
      FROM seguridad.roles r
     WHERE r.activo = TRUE
       AND NOT EXISTS (SELECT 1 FROM seguridad.roles_ventanas rv WHERE rv.rol_id = r.id)
  `);
  resultado('Roles activos con matriz de permisos', rolesSinPermisos.total === 0 ? 'OK' : 'WARN', `roles activos sin permisos=${rolesSinPermisos.total}`);

  const cedulasDuplicadas = await scalar(`
    SELECT count(*)::int AS total
      FROM (
        SELECT cedula
          FROM expediente.personas
         WHERE cedula IS NOT NULL AND cedula <> ''
         GROUP BY cedula
        HAVING count(*) > 1
      ) duplicadas
  `);
  resultado('Cedulas sin duplicados', cedulasDuplicadas.total === 0 ? 'OK' : 'WARN', `grupos duplicados=${cedulasDuplicadas.total}`);

  const documentos = await pool.query(`
    SELECT ruta_archivo
      FROM expediente.documentos
     WHERE ruta_archivo IS NOT NULL AND ruta_archivo <> ''
  `);
  const archivosDb = new Set(documentos.rows.map((d) => path.basename(d.ruta_archivo)));
  let faltantes = 0;
  for (const archivo of archivosDb) {
    if (!(await inspeccionar(archivo))) faltantes += 1;
  }
  resultado('Documentos referenciados existen', faltantes === 0 ? 'OK' : 'WARN', `documentos=${archivosDb.size}, faltantes=${faltantes}`);

  const jwtSecret = process.env.JWT_SECRET || '';
  const jwtSeguro = jwtSecret.length >= 24 && !jwtSecret.includes('cambia_esto');
  resultado('JWT_SECRET configurado', jwtSeguro ? 'OK' : 'WARN', `longitud=${jwtSecret.length || 0}`);

  const corsOrigins = (process.env.CORS_ORIGINS || process.env.FRONTEND_URL || '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
  resultado('CORS explicito para frontend', corsOrigins.length > 0 ? 'OK' : 'WARN', `origenes_configurados=${corsOrigins.length}`);

  await pool.end();
}

main().catch(async (err) => {
  resultado('Ejecucion QA caja gris', 'FAIL', err.message);
  await pool.end().catch(() => {});
  process.exitCode = 1;
});
