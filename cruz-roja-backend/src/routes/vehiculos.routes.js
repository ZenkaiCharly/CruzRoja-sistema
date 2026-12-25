const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/vehiculos.controller');
const { verificarToken } = require('../middleware/auth');
const checkPermiso = require('../middleware/checkPermiso');

const RUTA = '/vehiculos';

router.use(verificarToken);

router.get('/', checkPermiso(RUTA, 'ver'), ctrl.listar);
router.get('/:id', checkPermiso(RUTA, 'ver'), ctrl.obtener);
router.post('/', checkPermiso(RUTA, 'crear'), ctrl.crear);
router.put('/:id', checkPermiso(RUTA, 'editar'), ctrl.actualizar);
router.delete('/:id', checkPermiso(RUTA, 'eliminar'), ctrl.eliminar);

module.exports = router;
