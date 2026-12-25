const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/reportes.controller');
const { verificarToken } = require('../middleware/auth');
const checkPermiso = require('../middleware/checkPermiso');

router.use(verificarToken);
router.get('/resumen', checkPermiso('/reportes', 'ver'), ctrl.resumen);

module.exports = router;
