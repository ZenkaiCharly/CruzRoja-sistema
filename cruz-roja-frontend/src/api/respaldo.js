import api from './client';

// Excel interpreta como fórmula lo que empieza con = + - @: se neutraliza con un apóstrofo.
function celda(valor) {
  let texto = valor === null || valor === undefined ? '' : typeof valor === 'object' ? JSON.stringify(valor) : String(valor);
  if (/^[=+\-@\t\r]/.test(texto)) texto = `'${texto}`;
  return `"${texto.replace(/"/g, '""')}"`;
}

function aCsv(filas) {
  if (!filas.length) return '';
  const columnas = Object.keys(filas[0]);
  return '\uFEFF' + [columnas, ...filas.map((f) => columnas.map((c) => f[c]))]
    .map((fila) => fila.map(celda).join(',')).join('\r\n');
}

async function guardar(carpeta, nombre, contenido) {
  const archivo = await carpeta.getFileHandle(nombre.replace(/[\\/:*?"<>|]/g, '_'), { create: true });
  const salida = await archivo.createWritable();
  await salida.write(contenido);
  await salida.close();
}

async function porBloques(ruta, tamano, procesar) {
  for (let desde = 0; ; desde += tamano) {
    const { data } = await api.get(ruta, { params: { desde } });
    await procesar(data);
    if (data.length < tamano) return;
  }
}

// Escribe archivo por archivo en la carpeta elegida, sin juntar todo en memoria.
export async function descargarRespaldo(avisar) {
  if (!window.showDirectoryPicker) throw new Error('Para respaldar usá Chrome o Edge en una computadora.');
  const destino = await window.showDirectoryPicker({ mode: 'readwrite' });
  const raiz = await destino.getDirectoryHandle(`respaldo-${new Date().toISOString().slice(0, 10)}`, { create: true });
  const { data } = await api.get('/respaldo');

  const datos = await raiz.getDirectoryHandle('datos', { create: true });
  for (const tabla of data.tablas) {
    avisar(`Guardando ${tabla}…`);
    const filas = [];
    await porBloques(`/respaldo/tablas/${tabla}`, 500, async (bloque) => { filas.push(...bloque); });
    await guardar(datos, `${tabla}.csv`, aCsv(filas));
  }

  const carpeta = await raiz.getDirectoryHandle('documentos', { create: true });
  let guardados = 0;
  const fallidos = [];
  await porBloques('/respaldo/documentos', 100, async (bloque) => {
    for (const { archivo, url } of bloque) {
      try {
        const res = await fetch(url);
        if (!res.ok) throw new Error();
        await guardar(carpeta, archivo, await res.blob());
        guardados += 1;
        avisar(`Documentos guardados: ${guardados}`);
      } catch {
        fallidos.push(archivo);
      }
    }
  });
  if (fallidos.length) throw new Error(`Respaldo incompleto: fallaron ${fallidos.length} documentos.`);
  return `Respaldo completo: ${data.tablas.length} tablas y ${guardados} documentos.`;
}
