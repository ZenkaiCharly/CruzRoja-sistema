const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/roles.controller');
const { verificarToken } = require('../middleware/auth');
const checkPermiso = require('../middleware/checkPermiso');

const { soloAdmin } = require('../middleware/soloAdmin');

const RUTA = '/roles';

router.use(verificarToken);

router.get('/', checkPermiso(RUTA, 'ver'), ctrl.listar);
router.post('/', checkPermiso(RUTA, 'crear'), soloAdmin, ctrl.crear);
router.put('/:id', checkPermiso(RUTA, 'editar'), soloAdmin, ctrl.actualizar);
router.delete('/:id', checkPermiso(RUTA, 'eliminar'), soloAdmin, ctrl.eliminar);

router.get('/:id/permisos', checkPermiso(RUTA, 'ver'), ctrl.obtenerPermisos);
router.put('/:id/permisos', checkPermiso(RUTA, 'editar'), soloAdmin, ctrl.guardarPermisos);

module.exports = router;
