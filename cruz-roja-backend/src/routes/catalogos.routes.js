const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/catalogos.controller');
const { verificarToken } = require('../middleware/auth');
const checkPermiso = require('../middleware/checkPermiso');

const RUTA = '/catalogos';

router.use(verificarToken);

router.get('/', checkPermiso(RUTA, 'ver'), ctrl.listarCatalogosDisponibles);
router.get('/:catalogo', ctrl.verificarLectura, ctrl.listar);
router.post('/:catalogo', checkPermiso(RUTA, 'crear'), ctrl.crear);
router.put('/:catalogo/:id', checkPermiso(RUTA, 'editar'), ctrl.actualizar);
router.delete('/:catalogo/:id', checkPermiso(RUTA, 'eliminar'), ctrl.eliminar);

module.exports = router;
