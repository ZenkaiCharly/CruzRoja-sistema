const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const fs = require('node:fs/promises');
const path = require('node:path');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const fetch = (url, opciones = {}) => globalThis.fetch(url, { signal: AbortSignal.timeout(10000), ...opciones });

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'secreto-exclusivo-para-pruebas-automatizadas-0000000000';
const { versionCredencial, validarContrasena } = require('../src/utils/credenciales');
const hash = bcrypt.hashSync('ClaveDePrueba123!', 4);
let estado;
const rutaDb = require.resolve('../src/config/db');

// R2 se sustituye por un Map; la firma se prueba con el modulo real.
const almacenamientoReal = require('../src/config/almacenamiento');
const objetos = new Map();
require.cache[require.resolve('../src/config/almacenamiento')].exports = {
  ...almacenamientoReal,
  urlSubida: async (clave) => `https://r2.invalid/${clave}`,
  urlDescarga: async (clave) => `https://r2.invalid/${clave}`,
  inspeccionar: async (clave) => objetos.get(clave) || null,
  borrar: async (clave) => { objetos.delete(clave); },
};

// La suite usa HTTP real y sustituye exclusivamente PostgreSQL por datos sinteticos.
const db = {
  async connect() {
    return { query: (...args) => db.query(...args), release() {} };
  },
  async query(sql, valores = []) {
    estado.consultas.push(sql);
    if (sql === 'SELECT 1') {
      if (!estado.disponible) throw new Error('Fallo sintetico de conexion.');
      return { rows: [{ '?column?': 1 }] };
    }
    if (sql.includes('FROM seguridad.usuarios u WHERE')) {
      return { rows: estado.usuario.activo ? [estado.usuario] : [] };
    }
    if (sql.includes("r.nombre = 'Administrador'")) return { rows: estado.objetivoAdmin ? [{}] : [] };
    if (sql.includes('SELECT 1 FROM seguridad.usuarios_roles')) {
      return { rows: valores[1].some((ruta) => estado.permisos.has(ruta)) ? [{}] : [] };
    }
    if (sql.includes('WHERE nombre_usuario =')) {
      return { rows: valores[0] === 'prueba' ? [estado.usuario] : [] };
    }
    if (sql.includes('SELECT id, nombre_usuario, correo, persona_id')) {
      return { rows: [{ id: '1', nombre_usuario: 'prueba', activo: true }] };
    }
    if (sql.includes('SELECT r.id, r.nombre')) return { rows: [{ id: 1, nombre: 'Operador' }] };
    if (sql.includes('SELECT id, nombre FROM expediente.tipos_persona')) return { rows: [{ id: 1, nombre: 'Voluntario' }] };
    if (sql.includes('SELECT id, nombre FROM expediente.secciones_voluntariado')) return { rows: [{ id: 1, nombre: 'Operativo' }] };
    if (sql.includes('SELECT id, nombre FROM expediente.estados_persona')) return { rows: [{ id: 1, nombre: 'Activo' }] };
    if (sql.includes('SET contrasena_hash')) {
      estado.usuario.contrasena_hash = valores[0];
      return { rows: [], rowCount: 1 };
    }
    if (sql.includes('INSERT INTO seguridad.usuarios (')) {
      estado.credencialCreada = valores[2];
      return { rows: [{ id: '2', nombre_usuario: valores[0], correo: valores[1], persona_id: valores[3], activo: true }] };
    }
    if (sql.includes('SUM(tamano_bytes)')) return { rows: [{ total: estado.usado || 0 }] };
    if (sql.includes('WHERE ruta_archivo =')) return { rows: [] };
    if (sql.includes('information_schema.tables')) return { rows: [{ nombre: 'expediente.personas' }] };
    if (sql.includes('vw_')) return { rows: [{ persona: 'Persona sintetica', nombre: 'Articulo sintetico' }] };
    if (sql.includes('SELECT p.*') && estado.errorSql) {
      throw Object.assign(new Error('Detalle privado SQL sintetico'), { code: '22P02' });
    }
    return { rows: [], rowCount: 1 };
  },
};
require.cache[rutaDb] = { id: rutaDb, filename: rutaDb, loaded: true, exports: db };
const { crearApp } = require('../src/app');
const { validarEntorno } = require('../src/config/environment');
const { crearLimitadoresLogin } = require('../src/middleware/loginRateLimit');
let server;
let base;

beforeEach(() => {
  estado = {
    usuario: { id: '1', nombre_usuario: 'prueba', contrasena_hash: hash, activo: true, roles: ['Operador'] },
    permisos: new Set(), consultas: [], disponible: true,
  };
});
before(async () => {
  server = crearApp({ origenesPermitidos: ['http://localhost:8080'], trustProxy: 0 }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => new Promise((resolve) => server.close(resolve)));

function token(extra = {}, options = {}) {
  return jwt.sign({ id: '1', cv: versionCredencial(hash), ...extra }, process.env.JWT_SECRET,
    { algorithm: 'HS256', expiresIn: '1h', ...options });
}
function solicitar(ruta, opciones = {}) {
  return fetch(`${base}${ruta}`, { ...opciones, headers: { Authorization: `Bearer ${token()}`, ...opciones.headers } });
}

test('salud, cache privada y ausencia de cabecera Express', async () => {
  const res = await fetch(`${base}/api/health`);
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('cache-control'), 'no-store');
  assert.equal(res.headers.get('x-powered-by'), null);
  assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
});

test('ready detecta caida de PostgreSQL sin filtrar detalles', async () => {
  estado.disponible = false;
  const res = await fetch(`${base}/api/ready`);
  assert.equal(res.status, 503);
  assert.equal((await res.json()).error, 'Base de datos no disponible.');
});

test('rutas de negocio requieren token y bloquean CORS ajeno', async () => {
  assert.equal((await fetch(`${base}/api/personas`)).status, 401);
  assert.equal((await solicitar('/api/personas', { headers: { Origin: 'https://ajeno.invalid' } })).status, 403);
});

test('tokens vencidos, de otro algoritmo o sin version de credencial no acceden', async () => {
  for (const valor of [token({}, { expiresIn: -10 }), token({}, { algorithm: 'HS384' }), token({ cv: undefined })]) {
    const res = await solicitar('/api/auth/me', { headers: { Authorization: `Bearer ${valor}` } });
    assert.equal(res.status, 401);
  }
});

test('desactivar una cuenta bloquea inmediatamente su token', async () => {
  estado.usuario.activo = false;
  assert.equal((await solicitar('/api/auth/me')).status, 401);
});

test('roles actuales sustituyen los roles antiguos del token', async () => {
  const res = await solicitar('/api/auth/me', { headers: { Authorization: `Bearer ${token({ roles: ['Administrador'] })}` } });
  assert.equal(res.status, 200);
  assert.deepEqual((await res.json()).roles, ['Operador']);
});

test('sin permisos, el resumen no consulta ni entrega datos personales o de stock', async () => {
  const res = await solicitar('/api/alertas/resumen');
  const body = await res.json();
  assert.equal(res.status, 200);
  assert.deepEqual(body.acceso, { personas: false, inventario: false });
  assert.deepEqual(body.cumpleanos_mes, []);
  assert.deepEqual(body.inventario_bajo_stock, []);
  assert.equal(estado.consultas.some((sql) => sql.includes('vw_')), false);
  assert.equal((await solicitar('/api/alertas/cumpleanos-mes')).status, 403);
});

test('permiso de inventario no revela expedientes', async () => {
  estado.permisos.add('/inventario');
  const res = await solicitar('/api/alertas/resumen');
  const body = await res.json();
  assert.equal(body.inventario_bajo_stock.length, 1);
  assert.deepEqual(body.licencias_por_vencer, []);
  assert.equal((await solicitar('/api/alertas/licencias-por-vencer')).status, 403);
  assert.equal((await solicitar('/api/alertas/inventario-bajo-stock')).status, 200);
});

test('permiso de personas permite sus alertas y catalogos, pero no administrar catalogos', async () => {
  estado.permisos.add('/personas');
  assert.equal((await solicitar('/api/alertas/licencias-por-vencer')).status, 200);
  assert.equal((await solicitar('/api/catalogos/tipos-documento')).status, 200);
  assert.equal((await solicitar('/api/catalogos')).status, 403);
  assert.equal((await solicitar('/api/catalogos/categorias-inventario')).status, 403);
  assert.equal((await solicitar('/api/catalogos/__proto__')).status, 404);
});

test('crear usuario rechaza 11 caracteres y acepta 12 sin exponer el hash', async () => {
  estado.permisos.add('/usuarios');
  for (const [contrasena, esperado] of [['Clave123456', 400], ['Clave1234567', 201]]) {
    const res = await solicitar('/api/usuarios', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nombre_usuario: 'nueva_prueba', correo: 'qa@example.invalid', contrasena }),
    });
    assert.equal(res.status, esperado);
    const body = await res.json();
    assert.equal(body.contrasena_hash, undefined);
    if (esperado === 400) {
      assert.equal(body.error, 'La contrasena debe tener al menos 12 caracteres.');
      assert.equal(estado.credencialCreada, undefined);
    } else {
      assert.equal(await bcrypt.compare(contrasena, estado.credencialCreada), true);
    }
  }
});

test('cambiar contrasena acepta 12 caracteres e invalida tokens anteriores', async () => {
  estado.permisos.add('/usuarios');
  const rechazada = await solicitar('/api/usuarios/1/contrasena', {
    method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ contrasena: 'Clave123456' }),
  });
  assert.equal(rechazada.status, 400);
  assert.equal(estado.usuario.contrasena_hash, hash);
  const res = await solicitar('/api/usuarios/1/contrasena', {
    method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ contrasena: 'Clave1234567' }),
  });
  assert.equal(res.status, 200);
  assert.equal(await bcrypt.compare('Clave1234567', estado.usuario.contrasena_hash), true);
  assert.equal((await solicitar('/api/auth/me')).status, 401);
  assert.ok(validarContrasena('corta'));
  assert.ok(validarContrasena('a'.repeat(73)));
  assert.equal(validarContrasena('NuevaClaveSegura123!'), null);
});

test('login emite token versionado sin incluir hash ni datos personales', async () => {
  const res = await fetch(`${base}/api/auth/login`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ nombre_usuario: 'prueba', contrasena: 'ClaveDePrueba123!' }),
  });
  assert.equal(res.status, 200);
  const body = await res.json();
  const payload = jwt.verify(body.token, process.env.JWT_SECRET);
  assert.equal(payload.cv, versionCredencial(hash));
  assert.equal(payload.contrasena_hash, undefined);
  assert.equal(body.usuario.contrasena_hash, undefined);
});

test('errores de formato y parametros SQL responden 400', async () => {
  estado.permisos.add('/personas');
  estado.permisos.add('/auditoria');
  estado.errorSql = true;
  const res = await solicitar('/api/personas');
  assert.equal(res.status, 400);
  assert.equal((await res.text()).includes('Detalle privado'), false);
  assert.equal((await solicitar('/api/bitacora?limite=-1')).status, 400);
  const malformed = await fetch(`${base}/api/auth/login`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{',
  });
  assert.equal(malformed.status, 400);
});

test('archivos internos y uploads nunca se publican', async () => {
  for (const ruta of ['/uploads/privado.pdf', '/.env', '/src/config/db.js']) {
    assert.equal((await fetch(`${base}${ruta}`)).status, 404);
  }
});

test('subida de documentos: tipo, tamano, espacio y clave ajena se rechazan', async () => {
  estado.permisos.add('/personas');
  const pedir = (cuerpo) => solicitar('/api/personas/1/documentos/subida', {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(cuerpo),
  });
  assert.equal((await pedir({ tipo_mime: 'text/plain', tamano: 10 })).status, 400);
  assert.equal((await pedir({ tipo_mime: 'application/pdf', tamano: 11 * 1024 * 1024 })).status, 413);
  estado.usado = almacenamientoReal.LIMITE_BYTES;
  assert.equal((await pedir({ tipo_mime: 'application/pdf', tamano: 10 })).status, 507);
  estado.usado = 0;
  assert.match((await (await pedir({ tipo_mime: 'image/jpeg', tamano: 10 })).json()).clave, /^1-.+\.jpg$/);

  const ajena = '2-00000000-0000-0000-0000-000000000000.pdf';
  objetos.set(ajena, { inicio: Buffer.from('%PDF-'), tamano: 10 });
  const res = await solicitar('/api/personas/1/documentos', {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ tipo_documento_id: 1, clave: ajena }),
  });
  assert.equal(res.status, 400);
  assert.ok(objetos.has(ajena));
});

test('el respaldo es solo para administradores y no acepta tablas inventadas', async () => {
  assert.equal((await solicitar('/api/respaldo')).status, 403);
  estado.usuario.roles = ['Administrador'];
  assert.equal((await solicitar('/api/respaldo')).status, 200);
  assert.equal((await solicitar('/api/respaldo/tablas/pg_catalog.pg_authid')).status, 404);
  assert.ok(!estado.consultas.some((sql) => sql.includes('pg_authid')));
});

test('sin ser administrador no se dan roles, ni permisos, ni se toca a un administrador', async () => {
  for (const ruta of ['/usuarios', '/roles', '/ventanas']) estado.permisos.add(ruta);
  estado.objetivoAdmin = true;
  const enviar = (ruta, method, cuerpo) => solicitar(ruta, {
    method, headers: { 'content-type': 'application/json' }, body: JSON.stringify(cuerpo),
  });
  for (const [ruta, method, cuerpo] of [
    ['/api/usuarios', 'POST', { nombre_usuario: 'x', correo: 'x@example.invalid', contrasena: 'ClaveLarga123', rol_ids: [1] }],
    ['/api/usuarios/2/roles', 'PUT', { rol_ids: [1] }],
    ['/api/usuarios/2/contrasena', 'PUT', { contrasena: 'ClaveLarga123' }],
    ['/api/usuarios/2', 'DELETE'],
    ['/api/roles/2/permisos', 'PUT', []],
    ['/api/roles', 'POST', { nombre: 'x' }],
    ['/api/ventanas/1', 'DELETE'],
  ]) assert.equal((await enviar(ruta, method, cuerpo)).status, 403, `${method} ${ruta}`);
});

test('con captcha configurado el login sin verificacion se rechaza', async (t) => {
  process.env.TURNSTILE_SECRET_KEY = 'clave-sintetica';
  t.after(() => { delete process.env.TURNSTILE_SECRET_KEY; });
  const res = await solicitar('/api/auth/login', {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ nombre_usuario: 'prueba', contrasena: 'ClaveDePrueba123!' }),
  });
  assert.equal(res.status, 400);
});

test('firma PDF falsa se rechaza y se borra; un PDF real se registra', async () => {
  estado.permisos.add('/personas');
  const clave = '1-00000000-0000-0000-0000-000000000000.pdf';
  const registrar = () => solicitar('/api/personas/1/documentos', {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ tipo_documento_id: 1, clave, nombre_archivo: 'prueba.pdf' }),
  });
  objetos.set(clave, { inicio: Buffer.from('falso'), tamano: 5 });
  assert.equal((await registrar()).status, 400);
  assert.ok(!objetos.has(clave));
  objetos.set(clave, { inicio: Buffer.from('%PDF-'), tamano: 100 });
  assert.equal((await registrar()).status, 201);
});

test('el enlace de subida firma tamano y tipo', async () => {
  Object.assign(process.env, { R2_ACCOUNT_ID: 'cuenta', R2_ACCESS_KEY_ID: 'id', R2_SECRET_ACCESS_KEY: 'clave', R2_BUCKET: 'docs' });
  const url = new URL(await almacenamientoReal.urlSubida('1-a.pdf', 'application/pdf', 10));
  assert.equal(url.pathname, '/docs/1-a.pdf');
  assert.equal(url.searchParams.get('X-Amz-SignedHeaders'), 'content-length;content-type;host');
  assert.equal(url.searchParams.get('X-Amz-Expires'), '300');
});

test('Excel corrupto responde 400', async () => {
  estado.permisos.add('/personas');
  const form = new FormData();
  form.set('archivo', new Blob(['archivo corrupto'], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  }), 'prueba.xlsx');
  assert.equal((await solicitar('/api/personas/importar', { method: 'POST', body: form })).status, 400);
});

test('produccion rechaza secretos debiles, CORS abierto y limites invalidos', () => {
  const env = { NODE_ENV: 'production', JWT_SECRET: 'a'.repeat(64), DB_HOST: 'db', DB_NAME: 'prueba',
    DB_USER: 'prueba', DB_PASSWORD: 'solo-pruebas', CORS_ORIGINS: 'https://prueba.invalid' };
  assert.equal(validarEntorno(env).port, 4000);
  for (const cambios of [{ JWT_SECRET: 'corto' }, { CORS_ORIGINS: '*' }, { CORS_ORIGINS: '' },
    { CORS_ORIGINS: ' , ' }, { TRUST_PROXY_HOPS: 'true' }, { DB_POOL_MAX: 'NaN' }]) {
    assert.throws(() => validarEntorno({ ...env, ...cambios }));
  }
});

test('Excel sin fila de ejemplo importa tambien la primera persona', async () => {
  estado.permisos.add('/personas');
  const ExcelJS = require('exceljs');
  const libro = new ExcelJS.Workbook();
  const hoja = libro.addWorksheet('Personas');
  hoja.addRow(['tipo', 'codigo', 'cedula', 'nombre']);
  hoja.addRow(['Voluntario', 'QA-SINTETICO', 'QA-IDENTIFICACION', 'Prueba', 'Sintetica', '',
    '2000-01-01', '', '', '2026-01-01', '', 'Operativo']);
  const form = new FormData();
  form.set('archivo', new Blob([await libro.xlsx.writeBuffer()], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  }), 'prueba.xlsx');
  const res = await solicitar('/api/personas/importar', { method: 'POST', body: form });
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { creados: 1, errores: [] });
});

test('Nodemailer conserva adjuntos PDF en memoria sin acceder a archivos o URLs', async () => {
  const nodemailer = require('nodemailer');
  const transport = nodemailer.createTransport({ jsonTransport: true, disableFileAccess: true, disableUrlAccess: true });
  const result = await transport.sendMail({
    from: 'prueba@example.invalid', to: 'destino@example.invalid', subject: 'Prueba sintetica',
    attachments: [{ filename: 'prueba.pdf', content: Buffer.from('%PDF-1.4\n'), contentType: 'application/pdf' }],
  });
  const body = JSON.parse(result.message);
  assert.equal(body.attachments[0].filename, 'prueba.pdf');
});

test('limites de login frenan rotacion de usuarios y no confian en IP enviada por el cliente', async (t) => {
  const advertencias = [];
  t.mock.method(console, 'error', (error) => advertencias.push(error));
  const express = require('express');
  const app = express();
  app.use(express.json());
  app.post('/', crearLimitadoresLogin({ maxPorIp: 3, maxPorUsuario: 2 }), (req, res) => res.sendStatus(401));
  const limiteServer = app.listen(0, '127.0.0.1');
  await once(limiteServer, 'listening');
  try {
    for (let i = 0; i < 4; i++) {
      const res = await fetch(`http://127.0.0.1:${limiteServer.address().port}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': `203.0.113.${i + 1}` },
        body: JSON.stringify({ nombre_usuario: `usuario-${i}` }),
      });
      assert.equal(res.status, i === 3 ? 429 : 401);
      if (i === 3) assert.ok(res.headers.get('retry-after'));
    }
    assert.ok(advertencias.some((error) => error.code === 'ERR_ERL_UNEXPECTED_X_FORWARDED_FOR'));
  } finally {
    await new Promise((resolve) => limiteServer.close(resolve));
  }
});
