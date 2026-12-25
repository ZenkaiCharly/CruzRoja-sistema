require('dotenv').config();
const { validarEntorno } = require('./config/environment');

async function iniciar() {
  const config = validarEntorno();
  const { crearApp } = require('./app');
  const pool = require('./config/db');
  const server = crearApp(config).listen(config.port, '0.0.0.0', () => {
    console.log(`API Cruz Roja escuchando en el puerto ${config.port}`);
  });
  server.requestTimeout = 120000;
  server.headersTimeout = 30000;

  let cerrando = false;
  function cerrar() {
    if (cerrando) return;
    cerrando = true;
    const limite = setTimeout(() => process.exit(1), 15000);
    limite.unref();
    server.close(async () => {
      await pool.end();
      clearTimeout(limite);
      process.exit(0);
    });
  }
  process.on('SIGTERM', cerrar);
  process.on('SIGINT', cerrar);
}

iniciar().catch((err) => {
  console.error(`No se pudo iniciar la API: ${err.message}`);
  process.exitCode = 1;
});
