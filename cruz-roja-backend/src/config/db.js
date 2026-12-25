require('dotenv').config();
const { Pool } = require('pg');

// Pool de conexiones a PostgreSQL.
// Usamos siempre nombres de tabla calificados con su schema
// (seguridad.usuarios, expediente.personas, inventario.inventario, etc.)
// así que no dependemos de search_path.
const pool = new Pool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  // Supabase exige TLS; DB_SSL_CA es su certificado, para verificar el servidor.
  ssl: process.env.DB_SSL === 'true' ? { ca: process.env.DB_SSL_CA?.replace(/\\n/g, '\n') || undefined } : undefined,
  max: Number(process.env.DB_POOL_MAX || 10),
  connectionTimeoutMillis: 10000,
  idleTimeoutMillis: 30000,
  statement_timeout: 15000,
});

pool.on('error', (err) => {
  console.error('Error inesperado en el pool de PostgreSQL:', err.code || 'DB_ERROR');
});

module.exports = pool;
