const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/alertas.controller');
const { verificarToken } = require('../middleware/auth');
const checkPermiso = require('../middleware/checkPermiso');

router.use(verificarToken);

router.get('/resumen', ctrl.resumen);
router.get('/licencias-por-vencer', checkPermiso('/personas', 'ver'), ctrl.licenciasPorVencer);
router.get('/capacitaciones-por-vencer', checkPermiso('/personas', 'ver'), ctrl.capacitacionesPorVencer);
router.get('/cumpleanos-mes', checkPermiso('/personas', 'ver'), ctrl.cumpleanosMes);
router.get('/aniversarios-mes', checkPermiso('/personas', 'ver'), ctrl.aniversariosMes);
router.get('/inventario-bajo-stock', checkPermiso('/inventario', 'ver'), ctrl.inventarioBajoStock);

module.exports = router;
