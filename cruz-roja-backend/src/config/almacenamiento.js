// Documentos en Cloudflare R2 (API compatible con S3). El navegador sube y baja
// directo con enlaces firmados: los archivos no pasan por la API.
const { AwsClient } = require('aws4fetch');

// R2 cobra pasando 10 GB: las subidas se bloquean en 9 GB para dejar margen.
const LIMITE_BYTES = Number(process.env.R2_LIMITE_BYTES || 9e9);
const LIMITE_BD_BYTES = Number(process.env.BD_LIMITE_BYTES || 500e6);

function configuracion() {
  const { R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET } = process.env;
  if (!R2_ACCOUNT_ID || !R2_ACCESS_KEY_ID || !R2_SECRET_ACCESS_KEY || !R2_BUCKET) {
    throw Object.assign(new Error('El almacenamiento de documentos no está configurado.'), { status: 503 });
  }
  return {
    cliente: new AwsClient({
      accessKeyId: R2_ACCESS_KEY_ID, secretAccessKey: R2_SECRET_ACCESS_KEY, service: 's3', region: 'auto', retries: 2,
    }),
    base: `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com/${R2_BUCKET}/`,
  };
}

async function firmar(clave, { method = 'GET', headers, parametros = {} }) {
  const { cliente, base } = configuracion();
  const url = new URL(base + encodeURIComponent(clave));
  url.searchParams.set('X-Amz-Expires', '300');
  for (const [k, v] of Object.entries(parametros)) url.searchParams.set(k, v);
  // allHeaders firma Content-Length y Content-Type: R2 rechaza otro tamaño o tipo.
  const firmada = await cliente.sign(url.toString(), { method, headers, aws: { signQuery: true, allHeaders: true } });
  return firmada.url;
}

const urlSubida = (clave, mime, tamano) => firmar(clave, {
  method: 'PUT', headers: { 'content-type': mime, 'content-length': String(tamano) },
});

const urlDescarga = (clave, nombre, mime) => firmar(clave, {
  parametros: {
    'response-content-disposition': `inline; filename*=UTF-8''${encodeURIComponent(nombre)}`,
    'response-content-type': mime,
  },
});

// Primeros bytes y tamaño total del objeto, o null si no existe.
async function inspeccionar(clave) {
  const { cliente, base } = configuracion();
  const res = await cliente.fetch(base + encodeURIComponent(clave), { headers: { Range: 'bytes=0-4' } });
  if (res.status === 404 || res.status === 416) return null;
  if (!res.ok) throw new Error(`R2 respondió ${res.status} al leer un documento.`);
  const inicio = Buffer.from(await res.arrayBuffer());
  const tamano = Number(res.headers.get('content-range')?.split('/')[1] || inicio.length);
  return { inicio, tamano };
}

async function borrar(clave) {
  const { cliente, base } = configuracion();
  const res = await cliente.fetch(base + encodeURIComponent(clave), { method: 'DELETE' });
  if (!res.ok && res.status !== 404) throw new Error(`R2 respondió ${res.status} al borrar un documento.`);
}

module.exports = { LIMITE_BYTES, LIMITE_BD_BYTES, urlSubida, urlDescarga, inspeccionar, borrar };
