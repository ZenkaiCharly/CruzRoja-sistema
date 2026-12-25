const ExcelJS = require('exceljs');
const pool = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');
const { registrarBitacora } = require('../utils/bitacora');

// Columnas esperadas en el Excel, en este orden exacto.
const COLUMNAS_PLANTILLA = [
  { encabezado: 'tipo_persona', clave: 'tipo_persona', ejemplo: 'Permanente' },
  { encabezado: 'codigo', clave: 'codigo', ejemplo: 'P-001' },
  { encabezado: 'cedula', clave: 'cedula', ejemplo: '1-2345-6789' },
  { encabezado: 'nombre', clave: 'nombre', ejemplo: 'Juan' },
  { encabezado: 'apellido1', clave: 'apellido1', ejemplo: 'Pérez' },
  { encabezado: 'apellido2', clave: 'apellido2', ejemplo: 'Solano' },
  { encabezado: 'fecha_nacimiento (AAAA-MM-DD)', clave: 'fecha_nacimiento', ejemplo: '1990-05-12' },
  { encabezado: 'telefono_principal', clave: 'telefono_principal', ejemplo: '8888-8888' },
  { encabezado: 'correo_personal', clave: 'correo_personal', ejemplo: 'juan@correo.com' },
  { encabezado: 'fecha_ingreso (AAAA-MM-DD)', clave: 'fecha_ingreso', ejemplo: '2024-01-15' },
  { encabezado: 'puesto (solo Permanentes: Conductor/Socorrista)', clave: 'puesto', ejemplo: 'Socorrista' },
  { encabezado: 'seccion_voluntariado (solo Voluntarios)', clave: 'seccion_voluntariado', ejemplo: 'Operativo' },
];

// GET /api/personas/importar/plantilla  -> descarga un Excel de ejemplo
const descargarPlantilla = asyncHandler(async (req, res) => {
  const workbook = new ExcelJS.Workbook();
  const hoja = workbook.addWorksheet('Personas');

  hoja.addRow(COLUMNAS_PLANTILLA.map((c) => c.encabezado));
  hoja.addRow(COLUMNAS_PLANTILLA.map((c) => c.ejemplo));
  hoja.getRow(1).font = { bold: true };
  hoja.columns.forEach((col) => { col.width = 26; });

  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', 'attachment; filename="plantilla-personas.xlsx"');
  await workbook.xlsx.write(res);
  res.end();
});

// POST /api/personas/importar  (multipart, campo "archivo")
const importar = asyncHandler(async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No se envió ningún archivo Excel.' });

  await importarLibro(req, res);
});

async function importarLibro(req, res) {
  const workbook = new ExcelJS.Workbook();
  try {
    await workbook.xlsx.load(req.file.buffer);
  } catch {
    const error = new Error('El archivo no es un libro .xlsx valido.');
    error.status = 400;
    throw error;
  }

  const hoja = workbook.worksheets[0];
  if (!hoja || hoja.rowCount > 1002) {
    const error = new Error('El libro debe contener una hoja con un maximo de 1000 personas.');
    error.status = 400;
    throw error;
  }
  const filas = [];
  hoja.eachRow((row, numeroFila) => {
    if (numeroFila === 1) return;
    if (numeroFila === 2 && row.getCell(2).text === 'P-001' && row.getCell(3).text === '1-2345-6789') return;
    const valores = row.values.slice(1); // ExcelJS antepone un índice vacío en 0
    if (valores.every((v) => v === undefined || v === null || v === '')) return;
    filas.push({ numeroFila, valores });
  });

  const resultado = { creados: 0, errores: [] };

  // Catálogos necesarios para traducir texto -> id
  const [{ rows: tiposPersona }, { rows: puestos }, { rows: secciones }, { rows: estados }] = await Promise.all([
    pool.query(`SELECT id, nombre FROM expediente.tipos_persona`),
    pool.query(`SELECT id, nombre FROM expediente.puestos`),
    pool.query(`SELECT id, nombre FROM expediente.secciones_voluntariado`),
    pool.query(`SELECT id, nombre FROM expediente.estados_persona WHERE nombre = 'Activo'`),
  ]);

  const estadoActivoId = estados[0]?.id;

  for (const { numeroFila, valores } of filas) {
    const [tipoTexto, codigo, cedula, nombre, apellido1, apellido2, fechaNacimiento, telefono, correo, fechaIngreso, puestoTexto, seccionTexto] = valores;

    try {
      if (!tipoTexto || !codigo || !cedula || !nombre || !apellido1 || !fechaNacimiento || !fechaIngreso) {
        throw new Error('Faltan campos obligatorios (tipo, código, cédula, nombre, apellido1, fecha de nacimiento o de ingreso).');
      }

      const tipo = tiposPersona.find((t) => t.nombre.toLowerCase() === String(tipoTexto).toLowerCase());
      if (!tipo) throw new Error(`tipo_persona "${tipoTexto}" no existe (debe ser Permanente o Voluntario).`);

      const datos = {
        tipo_persona_id: tipo.id,
        codigo: String(codigo),
        cedula: String(cedula),
        nombre: String(nombre),
        apellido1: String(apellido1),
        apellido2: apellido2 ? String(apellido2) : null,
        fecha_nacimiento: fechaNacimiento instanceof Date ? fechaNacimiento.toISOString().slice(0, 10) : String(fechaNacimiento),
        telefono_principal: telefono ? String(telefono) : null,
        correo_personal: correo ? String(correo) : null,
        fecha_ingreso: fechaIngreso instanceof Date ? fechaIngreso.toISOString().slice(0, 10) : String(fechaIngreso),
        estado_id: estadoActivoId,
      };

      if (tipo.nombre === 'Permanente') {
        const puesto = puestos.find((p) => p.nombre.toLowerCase() === String(puestoTexto || '').toLowerCase());
        if (!puesto) throw new Error(`puesto "${puestoTexto}" no válido para un Permanente (Conductor/Socorrista).`);
        datos.puesto_id = puesto.id;
      } else {
        const seccion = secciones.find((s) => s.nombre.toLowerCase() === String(seccionTexto || '').toLowerCase());
        if (!seccion) throw new Error(`seccion_voluntariado "${seccionTexto}" no válida para un Voluntario.`);
        datos.seccion_voluntariado_id = seccion.id;
      }

      const columnas = Object.keys(datos);
      const valoresSql = columnas.map((c) => datos[c]);
      const placeholders = columnas.map((_, i) => `$${i + 1}`).join(', ');

      await pool.query(
        `INSERT INTO expediente.personas (${columnas.join(', ')}) VALUES (${placeholders})`,
        valoresSql
      );
      resultado.creados += 1;
    } catch (err) {
      const motivo = err.code === '23505' ? 'El codigo o la cedula ya existen.'
        : err.code ? 'Datos invalidos para el registro. Revisa campos y catalogos.' : err.message;
      resultado.errores.push({ fila: numeroFila, motivo });
    }
  }

  await registrarBitacora({
    usuarioId: req.user?.id,
    accion: 'IMPORTAR',
    tablaAfectada: 'expediente.personas',
    detalle: `Importación desde Excel: ${resultado.creados} creados, ${resultado.errores.length} con error.`,
  });

  res.json(resultado);
}

module.exports = { descargarPlantilla, importar };
