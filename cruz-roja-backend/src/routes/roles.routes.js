const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/roles.controller');
const { verificarToken } = require('../middleware/auth');
const checkPermiso = require('../middleware/checkPermiso');

const RUTA = '/roles';

router.use(verificarToken);

router.get('/', checkPermiso(RUTA, 'ver'), ctrl.listar);
router.post('/', checkPermiso(RUTA, 'crear'), ctrl.crear);
router.put('/:id', checkPermiso(RUTA, 'editar'), ctrl.actualizar);
router.delete('/:id', checkPermiso(RUTA, 'eliminar'), ctrl.eliminar);

router.get('/:id/permisos', checkPermiso(RUTA, 'ver'), ctrl.obtenerPermisos);
router.put('/:id/permisos', checkPermiso(RUTA, 'editar'), ctrl.guardarPermisos);

module.exports = router;
