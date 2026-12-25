const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');
const { verificarToken } = require('../middleware/auth');
const { LIMITE_BYTES, LIMITE_BD_BYTES } = require('../config/almacenamiento');

router.get('/', verificarToken, asyncHandler(async (req, res) => {
  const { rows } = await pool.query(
    `SELECT (SELECT COALESCE(SUM(tamano_bytes), 0) FROM expediente.documentos) AS archivos,
            pg_database_size(current_database()) AS base_datos`
  );
  res.json({
    puedeRespaldar: req.user.roles.includes('Administrador'),
    archivos: { usado: Number(rows[0].archivos), limite: LIMITE_BYTES },
    baseDatos: { usado: Number(rows[0].base_datos), limite: LIMITE_BD_BYTES },
  });
}));

module.exports = router;
