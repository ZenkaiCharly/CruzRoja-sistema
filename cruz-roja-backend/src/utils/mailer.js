const nodemailer = require('nodemailer');

// El transportador solo se crea si hay configuración SMTP en el .env.
// Si falta, las funciones de envío avisan por consola en vez de fallar el proceso.
function crearTransportador() {
  if (!process.env.SMTP_HOST) return null;

  const puerto = Number(process.env.SMTP_PORT) || 587;
  const secure = process.env.SMTP_SECURE === 'true' || puerto === 465;

  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: puerto,
    secure,
    requireTLS: !secure,
    disableFileAccess: true,
    disableUrlAccess: true,
    connectionTimeout: 15000,
    socketTimeout: 30000,
    auth: process.env.SMTP_USER
      ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD }
      : undefined,
  });
}

async function enviarCorreo({ para, asunto, html, attachments = [] }) {
  const transportador = crearTransportador();

  if (!transportador) {
    console.warn('SMTP no configurado en .env — no se envió el correo:', asunto);
    return { enviado: false, motivo: 'SMTP no configurado' };
  }

  await transportador.sendMail({
    from: process.env.SMTP_FROM || 'Cruz Roja - Expediente Digital <no-responder@cruzroja.org>',
    to: para,
    subject: asunto,
    html,
    attachments,
  });

  return { enviado: true };
}

module.exports = { enviarCorreo };
