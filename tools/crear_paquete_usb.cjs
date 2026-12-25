const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { spawnSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const backend = path.join(root, 'cruz-roja-backend');
const { parse } = require(path.join(backend, 'node_modules/dotenv'));
const { Pool } = require(path.join(backend, 'node_modules/pg'));
const env = parse(fs.readFileSync(path.join(backend, '.env')));
const schemas = ['seguridad', 'expediente', 'inventario', 'limpieza'];
const catalogos = [
  'expediente.tipos_persona', 'expediente.niveles_escolaridad',
  'expediente.puestos', 'expediente.secciones_voluntariado',
  'expediente.estados_persona', 'expediente.tipos_licencia',
  'expediente.tipos_documento', 'expediente.tipos_reconocimiento',
  'expediente.tipos_incidente', 'expediente.tipos_alerta',
  'expediente.catalogo_capacitaciones', 'inventario.categorias_inventario',
  'inventario.tipos_movimiento_inventario',
];
const bundle = path.join(root, 'output/usb/CruzRoja_Instalacion_Limpia_2026-11-08');
const pgBin = 'C:/Program Files/PostgreSQL/17/bin';

function poolConfig(database = env.DB_NAME) {
  return { host: env.DB_HOST, port: Number(env.DB_PORT || 5432), database,
    user: env.DB_USER, password: env.DB_PASSWORD, connectionTimeoutMillis: 10000 };
}

function pgDump(args) {
  const result = spawnSync(path.join(pgBin, 'pg_dump.exe'), [
    '--host', env.DB_HOST, '--port', env.DB_PORT || '5432',
    '--username', env.DB_USER, '--dbname', env.DB_NAME,
    '--no-password', '--no-owner', '--no-privileges', '--no-comments',
    '--no-security-labels', ...args,
  ], { env: { ...process.env, PGPASSWORD: env.DB_PASSWORD, PGCLIENTENCODING: 'UTF8', PGCONNECT_TIMEOUT: '10' }, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 });
  if (result.error || result.status !== 0) throw new Error(`pg_dump no termino correctamente: ${result.error?.code || result.status}`);
  return result.stdout;
}

async function inspect(pool) {
  const meta = await pool.query("SELECT current_setting('server_version') AS version");
  const tables = await pool.query("SELECT table_schema, table_name FROM information_schema.tables WHERE table_schema = ANY($1) AND table_type = 'BASE TABLE' ORDER BY 1,2", [schemas]);
  const columns = await pool.query("SELECT table_schema, table_name, column_name, data_type, is_nullable, is_identity FROM information_schema.columns WHERE table_schema = ANY($1) ORDER BY 1,2,ordinal_position", [schemas]);
  const windows = await pool.query('SELECT ruta, activo FROM seguridad.ventanas ORDER BY orden');
  console.log(JSON.stringify({ version: meta.rows[0].version, tables: tables.rows, columns: columns.rows.filter(c => ['roles', 'ventanas', 'roles_ventanas'].includes(c.table_name)), windows: windows.rows }, null, 2));
}

function copyCode(source, destination) {
  const blocked = new Set(['node_modules', 'dist', '.git', '.env', '.env.example', 'uploads']);
  fs.cpSync(source, destination, {
    recursive: true,
    filter(file) {
      const relative = path.relative(source, file);
      return !relative.split(path.sep).some(part => blocked.has(part) || part.startsWith('.env.') || part.includes('{') || part.includes('}'))
        && !/\.(zip|log|pem|key|backup|dump)$/i.test(file);
    },
  });
}

async function exportClean(pool) {
  if (fs.existsSync(bundle)) throw new Error('El destino ya existe; no se sobrescribe un paquete anterior.');
  for (const table of catalogos) {
    const exists = await pool.query('SELECT to_regclass($1) IS NOT NULL AS existe', [table]);
    if (!exists.rows[0].existe) throw new Error(`Falta catalogo requerido: ${table}`);
  }
  const version = (await pool.query("SELECT current_setting('server_version') AS version")).rows[0].version;
  const schema = pgDump(['--schema-only', ...schemas.map(s => `--schema=${s}`)]);
  const catalogs = pgDump(['--data-only', '--column-inserts', ...catalogos.map(t => `--table=${t}`)]);
  for (const [key, value] of Object.entries(env)) {
    if (/PASSWORD|SECRET/.test(key) && value && value.length >= 12 && (schema.includes(value) || catalogs.includes(value))) {
      throw new Error('Se detecto un secreto dentro de la exportacion.');
    }
  }
  const sqlDir = path.join(bundle, 'BaseDeDatos');
  fs.mkdirSync(sqlDir, { recursive: true });
  fs.writeFileSync(path.join(sqlDir, '01_estructura_actual.sql'), schema);
  fs.writeFileSync(path.join(sqlDir, '02_catalogos_limpios.sql'), catalogs);
  fs.copyFileSync(path.join(root, 'deploy/usb/03_ventanas_roles.sql'), path.join(sqlDir, '03_ventanas_roles.sql'));
  fs.copyFileSync(path.join(root, 'deploy/usb/04_verificar_instalacion.sql'), path.join(sqlDir, '04_verificar_instalacion.sql'));
  fs.writeFileSync(path.join(sqlDir, 'INSTALAR_BD_LIMPIA.sql'),
    '-- Solo en una base nueva y vacia. No modifica ni elimina una base existente.\n'
    + '-- Generado el 2026-11-08 desde PostgreSQL ' + version + '.\n'
    + '-- Ejecutar con psql -X --set ON_ERROR_STOP=1 --single-transaction --file INSTALAR_BD_LIMPIA.sql\n\n'
    + schema + '\n' + catalogs + '\n'
    + fs.readFileSync(path.join(root, 'deploy/usb/03_ventanas_roles.sql'), 'utf8') + '\n');
  const system = path.join(bundle, 'Sistema');
  fs.mkdirSync(system);
  copyCode(backend, path.join(system, 'cruz-roja-backend'));
  copyCode(path.join(root, 'cruz-roja-frontend'), path.join(system, 'cruz-roja-frontend'));
  fs.mkdirSync(path.join(system, 'cruz-roja-backend/src/uploads'), { recursive: true });
  fs.copyFileSync(path.join(root, 'compose.yaml'), path.join(system, 'compose.yaml'));
  fs.copyFileSync(path.join(root, 'deploy/usb/crearAdminInteractivo.js'), path.join(system, 'cruz-roja-backend/src/scripts/crearAdminInteractivo.js'));
  for (const name of ['DESPLIEGUE_LOCAL.md', 'PRUEBAS_DOCKER.md']) {
    fs.copyFileSync(path.join(root, name), path.join(system, name));
  }
  fs.mkdirSync(path.join(bundle, 'Manuales'));
  fs.copyFileSync(path.join(root, 'output/pdf/Manual_Usuario_Cruz_Roja.pdf'), path.join(bundle, 'Manuales/Manual_Usuario_Cruz_Roja.pdf'));
  for (const name of fs.readdirSync(path.join(root, 'deploy/usb'))) {
    if (/\.ps1$/.test(name) || name === 'LEEME_PRIMERO.txt') {
      fs.copyFileSync(path.join(root, 'deploy/usb', name), path.join(bundle, name));
    }
  }
  const manifest = { fecha: '2026-11-08', plataforma: 'Windows x64 Intel/AMD', requiere_internet: true,
    postgres_origen: version, tipo: 'Instalacion limpia: estructura y catalogos, sin datos operativos',
    catalogos_incluidos: catalogos, usuarios_copiados: false, expedientes_copiados: false,
    documentos_copiados: false, secretos_copiados: false,
    nota: 'No incluye imagenes Docker precompiladas. Se construyen en el destino con internet.' };
  fs.writeFileSync(path.join(bundle, 'PAQUETE.json'), JSON.stringify(manifest, null, 2));
  console.log(JSON.stringify({ bundle, version, schema_bytes: Buffer.byteLength(schema), catalog_bytes: Buffer.byteLength(catalogs) }));
}

async function validate() {
  const control = new Pool(poolConfig('postgres'));
  const dbName = 'qa_usb_clean_20261108_' + crypto.randomBytes(4).toString('hex');
  const roleName = 'qa_usb_role_' + crypto.randomBytes(4).toString('hex');
  const password = crypto.randomBytes(32).toString('hex');
  let created = false;
  let database;
  try {
    await control.query(`CREATE DATABASE "${dbName}"`);
    created = true;
    const result = spawnSync(path.join(pgBin, 'psql.exe'), ['-X', '--host', env.DB_HOST,
      '--port', env.DB_PORT || '5432', '--username', env.DB_USER, '--dbname', dbName,
      '--no-password', '--set', 'ON_ERROR_STOP=1', '--single-transaction',
      '--file', path.join(bundle, 'BaseDeDatos/INSTALAR_BD_LIMPIA.sql')], {
      env: { ...process.env, PGPASSWORD: env.DB_PASSWORD, PGCLIENTENCODING: 'UTF8', PGCONNECT_TIMEOUT: '10' }, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 });
    if (result.error || result.status !== 0) throw new Error('Fallo la restauracion aislada: ' + (result.stderr || result.error?.code || result.status));
    database = new Pool(poolConfig(dbName));
    const tables = await database.query("SELECT table_schema,table_name FROM information_schema.tables WHERE table_schema=ANY($1) AND table_type='BASE TABLE' ORDER BY 1,2", [schemas]);
    const allowed = new Set([...catalogos, 'seguridad.roles', 'seguridad.ventanas', 'seguridad.roles_ventanas']);
    const counts = [];
    for (const table of tables.rows) {
      const fullName = `${table.table_schema}.${table.table_name}`;
      const count = Number((await database.query(`SELECT count(*) FROM "${table.table_schema}"."${table.table_name}"`)).rows[0].count);
      if (!allowed.has(fullName) && count !== 0) throw new Error('La base limpia contiene datos operativos: ' + fullName);
      counts.push({ table: fullName, rows: count });
    }
    const permissions = await database.query(`SELECT count(*)::int AS faltantes FROM seguridad.ventanas v
      WHERE v.activo AND NOT EXISTS (SELECT 1 FROM seguridad.roles r JOIN seguridad.roles_ventanas rv ON rv.rol_id=r.id
      WHERE r.nombre='Administrador' AND r.activo AND rv.ventana_id=v.id AND rv.puede_ver AND rv.puede_crear AND rv.puede_editar AND rv.puede_eliminar)`);
    if (permissions.rows[0].faltantes !== 0) throw new Error('Faltan permisos del Administrador.');
    await control.query(`CREATE ROLE "${roleName}" LOGIN PASSWORD '${password}' NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION`);
    await database.query(`GRANT CONNECT ON DATABASE "${dbName}" TO "${roleName}"`);
    for (const schema of schemas) {
      await database.query(`GRANT USAGE ON SCHEMA "${schema}" TO "${roleName}"`);
      await database.query(`GRANT SELECT,INSERT,UPDATE,DELETE ON ALL TABLES IN SCHEMA "${schema}" TO "${roleName}"`);
      await database.query(`GRANT USAGE,SELECT ON ALL SEQUENCES IN SCHEMA "${schema}" TO "${roleName}"`);
    }
    const userDb = new Pool({ ...poolConfig(dbName), user: roleName, password });
    try {
      await userDb.query('SELECT count(*) FROM seguridad.ventanas');
      await userDb.query("INSERT INTO seguridad.usuarios(nombre_usuario,correo,contrasena_hash) VALUES('qa_temporal','qa@example.invalid','hash-sintetico-no-utilizable')");
      await userDb.query("DELETE FROM seguridad.usuarios WHERE nombre_usuario='qa_temporal'");
    } finally { await userDb.end(); }
    const report = { fecha: '2026-11-08', restauracion_aislada: 'OK', permisos_usuario_limitado: 'OK',
      datos_operativos_vacios: 'OK', permisos_admin_faltantes: 0, tablas: counts,
      advertencia: 'No se probaron los instaladores en otra computadora ni Docker Desktop, cuyo motor esta detenido.' };
    fs.writeFileSync(path.join(bundle, 'VERIFICACION_BD.json'), JSON.stringify(report, null, 2));
    console.log(JSON.stringify({ restauracion: 'OK', tablas: counts.length, permisos: 'OK', datos_operativos: 'vacios' }));
  } finally {
    if (database) await database.end();
    if (created) await control.query(`DROP DATABASE "${dbName}"`);
    await control.query(`DROP ROLE IF EXISTS "${roleName}"`);
    await control.end();
  }
}

async function main() {
  if (process.argv.includes('--verificar-paquete')) {
    let files = 0;
    const sensitive = Object.entries(env).filter(([key, value]) =>
      /PASSWORD|SECRET|SMTP_USER|SMTP_FROM|ALERTAS_EMAIL_DESTINO/.test(key) && value && value.length >= 8);
    function check(directory) {
      for (const item of fs.readdirSync(directory, { withFileTypes: true })) {
        const file = path.join(directory, item.name);
        if (item.isDirectory()) {
          if (['node_modules', 'dist', '.git'].includes(item.name)) throw new Error('Carpeta excluida encontrada.');
          check(file);
        } else {
          files += 1;
          if (item.name === '.env' || item.name.startsWith('.env.')) throw new Error('Se encontro configuracion privada.');
          if (file.includes(`${path.sep}uploads${path.sep}`)) throw new Error('Se encontro un documento operativo.');
          if (/\.(sql|json|js|jsx|md|txt|yaml|conf|ps1)$/i.test(file) || item.name === 'Dockerfile') {
            const content = fs.readFileSync(file, 'utf8');
            if (sensitive.some(([, value]) => content.includes(value))) throw new Error('Valor privado detectado: ' + path.relative(bundle, file));
          }
        }
      }
    }
    check(bundle);
    console.log(JSON.stringify({ archivos: files, valores_privados_del_origen: 'no detectados', archivos_env: 0, documentos_operativos: 0 }));
    return;
  }
  if (process.argv.includes('--actualizar-codigo')) {
    const system = path.resolve(bundle, 'Sistema');
    if (system !== path.join(bundle, 'Sistema') || !system.startsWith(root + path.sep)) throw new Error('Destino de copia no permitido.');
    fs.rmSync(system, { recursive: true, force: false });
    fs.mkdirSync(system);
    copyCode(backend, path.join(system, 'cruz-roja-backend'));
    copyCode(path.join(root, 'cruz-roja-frontend'), path.join(system, 'cruz-roja-frontend'));
    fs.mkdirSync(path.join(system, 'cruz-roja-backend/src/uploads'), { recursive: true });
    fs.copyFileSync(path.join(root, 'compose.yaml'), path.join(system, 'compose.yaml'));
    fs.copyFileSync(path.join(root, 'deploy/usb/crearAdminInteractivo.js'), path.join(system, 'cruz-roja-backend/src/scripts/crearAdminInteractivo.js'));
    for (const name of ['DESPLIEGUE_LOCAL.md', 'PRUEBAS_DOCKER.md']) fs.copyFileSync(path.join(root, name), path.join(system, name));
    fs.copyFileSync(path.join(root, 'output/pdf/Manual_Usuario_Cruz_Roja.pdf'), path.join(bundle, 'Manuales/Manual_Usuario_Cruz_Roja.pdf'));
    console.log('Copia de codigo regenerada sin carpetas sobrantes ni secretos.');
    return;
  }
  if (process.argv.includes('--validar')) return validate();
  const pool = new Pool(poolConfig());
  try {
    if (process.argv.includes('--exportar')) await exportClean(pool);
    else await inspect(pool);
  } finally { await pool.end(); }
}

main().catch(error => { console.error(error.code || error.message); process.exitCode = 1; });
