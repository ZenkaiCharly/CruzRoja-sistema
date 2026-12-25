const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/bitacora.controller');
const { verificarToken } = require('../middleware/auth');
const checkPermiso = require('../middleware/checkPermiso');

router.use(verificarToken);
router.get('/', checkPermiso('/auditoria', 'ver'), ctrl.listar);

module.exports = router;
