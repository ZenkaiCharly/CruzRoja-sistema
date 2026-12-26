const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/usuarios.controller');
const { verificarToken } = require('../middleware/auth');
const checkPermiso = require('../middleware/checkPermiso');

const { soloAdmin, soloAdminSiAsignaRoles, protegerAdmin } = require('../middleware/soloAdmin');

const RUTA = '/usuarios';

router.use(verificarToken);

router.get('/', checkPermiso(RUTA, 'ver'), ctrl.listar);
router.get('/:id', checkPermiso(RUTA, 'ver'), ctrl.obtener);
router.post('/', checkPermiso(RUTA, 'crear'), soloAdminSiAsignaRoles, ctrl.crear);
router.put('/:id', checkPermiso(RUTA, 'editar'), protegerAdmin, ctrl.actualizar);
router.put('/:id/contrasena', checkPermiso(RUTA, 'editar'), protegerAdmin, ctrl.cambiarContrasena);
router.put('/:id/roles', checkPermiso(RUTA, 'editar'), soloAdmin, ctrl.asignarRoles);
router.delete('/:id', checkPermiso(RUTA, 'eliminar'), protegerAdmin, ctrl.eliminar);

module.exports = router;
