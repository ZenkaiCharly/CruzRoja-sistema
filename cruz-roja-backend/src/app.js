const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const { rateLimit } = require('express-rate-limit');
const rutas = require('./routes');
const pool = require('./config/db');
const errorHandler = require('./middleware/errorHandler');

function crearApp({ origenesPermitidos, trustProxy }) {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', trustProxy);
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    res.setHeader('Cache-Control', 'no-store');
    next();
  });
  app.use(cors({
    origin: (origin, cb) => {
      if (!origin || origenesPermitidos.includes(origin)) return cb(null, true);
      const error = new Error('Origen no permitido por CORS.');
      error.status = 403;
      return cb(error);
    },
  }));
  app.use(express.json({ limit: '1mb' }));
  // No registrar tokens ni consultas que puedan contener datos personales.
  if (process.env.NODE_ENV !== 'test') app.use(morgan(':method :status :response-time ms'));
  app.use('/api', rateLimit({
    windowMs: 60000,
    limit: 300,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { error: 'Demasiadas solicitudes. Espera un momento.' },
  }));
  app.get('/api/health', (req, res) => res.json({ ok: true }));
  app.get('/api/ready', async (req, res) => {
    try {
      await pool.query('SELECT 1');
      res.json({ ok: true });
    } catch {
      res.status(503).json({ ok: false, error: 'Base de datos no disponible.' });
    }
  });
  app.use('/api', rutas);
  app.use((req, res) => res.status(404).json({ error: 'Ruta no encontrada.' }));
  app.use(errorHandler);
  return app;
}

module.exports = { crearApp };
