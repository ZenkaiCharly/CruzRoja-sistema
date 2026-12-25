/**
 * Envia un correo con resumen de alertas y un PDF formal adjunto.
 *
 * Uso:
 *   node src/scripts/enviarAlertasCorreo.js
 *
 * Variables requeridas en .env:
 *   SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD, SMTP_FROM, ALERTAS_EMAIL_DESTINO
 */
require('dotenv').config();
const PDFDocument = require('pdfkit');
const pool = require('../config/db');
const { enviarCorreo } = require('../utils/mailer');

function escapeHtml(valor) {
  return String(valor ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function listaHtml(titulo, filas, render) {
  if (filas.length === 0) return `<h3>${escapeHtml(titulo)}</h3><p style="color:#726f68">Sin pendientes.</p>`;
  const items = filas.map((f) => `<li>${escapeHtml(render(f))}</li>`).join('');
  return `<h3>${escapeHtml(titulo)} (${filas.length})</h3><ul>${items}</ul>`;
}

function texto(valor) {
  const limpio = String(valor ?? '').trim();
  return limpio || '-';
}

function fechaCorta(valor) {
  if (!valor) return '-';
  if (valor instanceof Date) return valor.toISOString().slice(0, 10);
  return String(valor).slice(0, 10);
}

function numero(valor) {
  const n = Number(valor ?? 0);
  return Number.isInteger(n) ? String(n) : n.toFixed(2);
}

function asegurarEspacio(doc, alto = 70) {
  if (doc.y + alto > 780) doc.addPage();
}

function seccionPdf(doc, titulo) {
  asegurarEspacio(doc, 55);
  doc.moveDown(0.8);
  doc.font('Helvetica-Bold').fontSize(13).fillColor('#c8102e').text(titulo);
  doc.moveTo(40, doc.y + 4).lineTo(555, doc.y + 4).lineWidth(1).strokeColor('#c8102e').stroke();
  doc.moveDown(0.8);
  doc.fillColor('#1c1b1f');
}

function resumenCard(doc, x, y, titulo, valor, subtitulo) {
  doc.roundedRect(x, y, 120, 58, 6).fillAndStroke('#ffffff', '#d8d2c8');
  doc.fillColor('#726f68').font('Helvetica').fontSize(8).text(titulo, x + 10, y + 9, { width: 100 });
  doc.fillColor('#c8102e').font('Helvetica-Bold').fontSize(20).text(String(valor), x + 10, y + 23, { width: 100 });
  doc.fillColor('#726f68').font('Helvetica').fontSize(7).text(subtitulo || '', x + 10, y + 45, { width: 100 });
}

function tablaPdf(doc, columnas, filas, opciones = {}) {
  const widths = columnas.map((c) => c.width);
  const totalWidth = widths.reduce((a, b) => a + b, 0);
  const x = 40;
  const rowHeight = opciones.rowHeight || 24;

  if (!filas.length) {
    doc.font('Helvetica-Oblique').fontSize(9).fillColor('#726f68').text('Sin registros.');
    doc.fillColor('#1c1b1f').font('Helvetica');
    return;
  }

  asegurarEspacio(doc, rowHeight * 2);
  let y = doc.y;

  function header() {
    doc.rect(x, y, totalWidth, rowHeight).fill('#c8102e');
    let cursor = x;
    columnas.forEach((col) => {
      doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(8)
        .text(col.label, cursor + 5, y + 8, { width: col.width - 10, lineBreak: false });
      cursor += col.width;
    });
    y += rowHeight;
  }

  header();
  filas.forEach((fila, index) => {
    if (y + rowHeight > 780) {
      doc.addPage();
      y = doc.y;
      header();
    }

    doc.rect(x, y, totalWidth, rowHeight).fill(index % 2 === 0 ? '#ffffff' : '#f7f3ef');
    let cursor = x;
    columnas.forEach((col) => {
      const value = col.render ? col.render(fila) : fila[col.key];
      doc.fillColor('#1c1b1f').font('Helvetica').fontSize(8)
        .text(texto(value), cursor + 5, y + 7, { width: col.width - 10, height: rowHeight - 8 });
      cursor += col.width;
    });
    doc.rect(x, y, totalWidth, rowHeight).strokeColor('#e5ded6').stroke();
    y += rowHeight;
  });

  doc.y = y + 8;
}

function agregarPiePagina(doc) {
  const rango = doc.bufferedPageRange();
  for (let i = 0; i < rango.count; i += 1) {
    doc.switchToPage(i);
    doc.font('Helvetica').fontSize(8).fillColor('#726f68')
      .text(`Generado el ${new Date().toLocaleString('es-CR')} | Pagina ${i + 1} de ${rango.count}`, 40, 810, {
        width: 515,
        align: 'right',
      });
  }
}

function generarPdfBuffer(data) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 40, size: 'A4', bufferPages: true });
    const chunks = [];

    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    doc.rect(0, 0, 595, 86).fill('#c8102e');
    doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(18).text('Cruz Roja - Resumen de alertas', 40, 26);
    doc.font('Helvetica').fontSize(10).text('Reporte automatico generado por el sistema', 40, 51);
    doc.fillColor('#1c1b1f').font('Helvetica').fontSize(10).text(`Fecha: ${new Date().toLocaleString('es-CR')}`, 40, 104);

    const resumenY = 132;
    resumenCard(doc, 40, resumenY, 'Licencias', data.licencias.rows.length, 'por vencer');
    resumenCard(doc, 172, resumenY, 'Capacitaciones', data.capacitaciones.rows.length, 'por vencer');
    resumenCard(doc, 304, resumenY, 'Reportes limpieza', data.reportesLimpieza.rows.length, 'abiertos');
    resumenCard(doc, 436, resumenY, 'Stock bajo', data.stockBajo.rows.length, 'inventario general');
    doc.y = resumenY + 76;

    seccionPdf(doc, 'Licencias por vencer');
    tablaPdf(doc, [
      { label: 'Persona', key: 'persona', width: 210 },
      { label: 'Tipo', key: 'tipo_licencia', width: 90 },
      { label: 'Vence', width: 85, render: (r) => fechaCorta(r.fecha_vencimiento) },
      { label: 'Dias', key: 'dias_restantes', width: 60 },
      { label: 'Estado', key: 'estado', width: 70 },
    ], data.licencias.rows);

    seccionPdf(doc, 'Capacitaciones por vencer');
    tablaPdf(doc, [
      { label: 'Persona', key: 'persona', width: 175 },
      { label: 'Capacitacion', key: 'capacitacion', width: 180 },
      { label: 'Vence', width: 85, render: (r) => fechaCorta(r.fecha_vencimiento) },
      { label: 'Dias', key: 'dias_restantes', width: 75 },
    ], data.capacitaciones.rows);

    seccionPdf(doc, 'Inventario general');
    tablaPdf(doc, [
      { label: 'Categoria', key: 'grupo', width: 105 },
      { label: 'Articulo', key: 'nombre', width: 165 },
      { label: 'Lugar', key: 'lugar', width: 105 },
      { label: 'Cantidad', width: 70, render: (r) => `${numero(r.cantidad)} ${texto(r.unidad)}` },
      { label: 'Minimo', width: 70, render: (r) => numero(r.minimo) },
    ], data.inventarioGeneral.rows);

    seccionPdf(doc, 'Inventario de limpieza');
    tablaPdf(doc, [
      { label: 'Lugar', key: 'lugar', width: 135 },
      { label: 'Articulo', key: 'nombre', width: 205 },
      { label: 'Cantidad', width: 90, render: (r) => `${numero(r.cantidad)} ${texto(r.unidad)}` },
      { label: 'Minimo', width: 85, render: (r) => numero(r.minimo) },
    ], data.inventarioLimpieza.rows);

    seccionPdf(doc, 'Asignaciones de limpieza de la semana');
    tablaPdf(doc, [
      { label: 'Persona', key: 'persona', width: 155 },
      { label: 'Lugar', key: 'lugar', width: 115 },
      { label: 'Tarea', key: 'tarea', width: 155 },
      { label: 'Turno', key: 'turno', width: 45 },
      { label: 'Estado', key: 'estado', width: 45 },
    ], data.asignacionesSemana.rows);

    seccionPdf(doc, 'Reportes y avisos de limpieza abiertos');
    tablaPdf(doc, [
      { label: 'Lugar', key: 'lugar', width: 100 },
      { label: 'Tipo', key: 'tipo', width: 65 },
      { label: 'Prioridad', key: 'prioridad', width: 65 },
      { label: 'Estado', key: 'estado', width: 70 },
      { label: 'Descripcion', key: 'descripcion', width: 215 },
    ], data.reportesLimpieza.rows, { rowHeight: 30 });

    seccionPdf(doc, 'Fechas institucionales del mes');
    tablaPdf(doc, [
      { label: 'Tipo', key: 'tipo', width: 120 },
      { label: 'Persona', key: 'persona', width: 300 },
      { label: 'Fecha', key: 'fecha', width: 95 },
    ], [
      ...data.cumpleanos.rows.map((r) => ({ tipo: 'Cumpleanos', persona: r.persona, fecha: fechaCorta(r.fecha_nacimiento) })),
      ...data.aniversarios.rows.map((r) => ({ tipo: 'Aniversario', persona: r.persona, fecha: fechaCorta(r.fecha_ingreso) })),
    ]);

    agregarPiePagina(doc);
    doc.end();
  });
}

async function main() {
  const destino = process.env.ALERTAS_EMAIL_DESTINO;
  if (!destino) {
    console.error('Falta ALERTAS_EMAIL_DESTINO en el .env. No hay destinatario configurado.');
    process.exit(1);
  }

  const [
    licencias,
    capacitaciones,
    cumpleanos,
    aniversarios,
    stockBajo,
    inventarioGeneral,
    inventarioLimpieza,
    asignacionesSemana,
    reportesLimpieza,
  ] = await Promise.all([
    pool.query('SELECT * FROM expediente.vw_licencias_por_vencer'),
    pool.query('SELECT * FROM expediente.vw_capacitaciones_por_vencer'),
    pool.query('SELECT * FROM expediente.vw_cumpleanos_mes'),
    pool.query('SELECT * FROM expediente.vw_aniversarios_mes'),
    pool.query('SELECT * FROM inventario.vw_inventario_bajo_stock'),
    pool.query(`
      SELECT COALESCE(c.nombre, 'Sin categoria') AS grupo,
             i.nombre,
             COALESCE(i.ubicacion, v.nombre, 'Sin ubicacion') AS lugar,
             COALESCE(i.stock_actual, 0) AS cantidad,
             COALESCE(i.stock_minimo, 0) AS minimo,
             COALESCE(i.unidad_medida, 'unidad') AS unidad
        FROM inventario.inventario i
        LEFT JOIN inventario.categorias_inventario c ON c.id = i.categoria_id
        LEFT JOIN inventario.vehiculos v ON v.id = i.vehiculo_id
       WHERE COALESCE(i.activo, TRUE) = TRUE
       ORDER BY grupo, i.nombre
    `),
    pool.query(`
      SELECT lugar, nombre, cantidad, stock_minimo AS minimo, unidad_medida AS unidad
        FROM limpieza.inventario_limpieza
       WHERE activo = TRUE
       ORDER BY lugar, nombre
    `),
    pool.query(`
      SELECT COALESCE(NULLIF(trim(concat_ws(' ', p.nombre, p.apellido1, p.apellido2)), ''), 'Sin asignar') AS persona,
             a.lugar, a.tarea, a.turno, a.estado
        FROM limpieza.asignaciones_limpieza a
        LEFT JOIN expediente.personas p ON p.id = a.persona_id
       WHERE a.semana_inicio = date_trunc('week', CURRENT_DATE)::date
       ORDER BY a.turno, a.lugar, persona
    `),
    pool.query(`
      SELECT lugar, tipo, prioridad, estado, descripcion
        FROM limpieza.reportes_limpieza
       WHERE estado NOT IN ('Resuelto', 'Cerrado')
       ORDER BY CASE prioridad WHEN 'Critica' THEN 1 WHEN 'Alta' THEN 2 WHEN 'Media' THEN 3 ELSE 4 END,
                fecha_reporte DESC
       LIMIT 50
    `),
  ]);

  const html = `
    <div style="font-family: Arial, sans-serif; color:#1c1b1f;">
      <h2 style="color:#c8102e;">Cruz Roja - Resumen de alertas</h2>
      ${listaHtml('Licencias por vencer', licencias.rows, (l) => `${l.persona} - ${l.tipo_licencia} - vence ${fechaCorta(l.fecha_vencimiento)}`)}
      ${listaHtml('Capacitaciones por vencer', capacitaciones.rows, (c) => `${c.persona} - ${c.capacitacion} - vence ${fechaCorta(c.fecha_vencimiento)}`)}
      ${listaHtml('Cumpleanos del mes', cumpleanos.rows, (p) => p.persona)}
      ${listaHtml('Aniversarios institucionales del mes', aniversarios.rows, (p) => p.persona)}
      ${listaHtml('Inventario con stock bajo', stockBajo.rows, (i) => `${i.nombre} - ${i.stock_actual}/${i.stock_minimo}`)}
      <p style="color:#726f68;">Se adjunta un PDF formal con tablas de inventarios, reportes y avisos separados por seccion.</p>
      <p style="color:#726f68; font-size:12px;">Generado automaticamente el ${new Date().toLocaleString('es-CR')}</p>
    </div>
  `;

  const pdf = await generarPdfBuffer({
    licencias,
    capacitaciones,
    cumpleanos,
    aniversarios,
    stockBajo,
    inventarioGeneral,
    inventarioLimpieza,
    asignacionesSemana,
    reportesLimpieza,
  });

  const resultado = await enviarCorreo({
    para: destino,
    asunto: 'Cruz Roja - Resumen semanal de alertas',
    html,
    attachments: [
      {
        filename: `resumen-alertas-cruz-roja-${new Date().toISOString().slice(0, 10)}.pdf`,
        content: pdf,
        contentType: 'application/pdf',
      },
    ],
  });

  console.log(resultado.enviado ? 'Correo enviado con PDF adjunto.' : `No se envio: ${resultado.motivo}`);
  await pool.end();
}

main().catch((err) => {
  const respuesta = `${err?.response || err?.message || ''}`;
  if (err?.code === 'EAUTH' && respuesta.includes('SmtpClientAuthentication')) {
    console.error([
      'No se pudo autenticar con Outlook/Microsoft.',
      'Microsoft tiene SMTP AUTH deshabilitado para ese buzon.',
      '',
      'Opciones:',
      '1. Si es Microsoft 365 empresarial, pedir al administrador activar Authenticated SMTP para ese usuario.',
      '2. Si es Outlook/Hotmail personal nuevo, puede que Microsoft no permita activarlo; usa otro proveedor SMTP o Microsoft Graph.',
      '3. Verifica que SMTP_USER y SMTP_FROM usen el mismo correo remitente.',
    ].join('\n'));
  } else {
    console.error('Error enviando el resumen de alertas:', err);
  }
  process.exit(1);
});
