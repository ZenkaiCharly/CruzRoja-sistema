const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/limpieza.controller');
const { verificarToken } = require('../middleware/auth');
const checkPermiso = require('../middleware/checkPermiso');

const RUTA_INVENTARIO = '/limpieza-inventario';
const RUTA_REPORTES = '/limpieza-reportes';

router.use(verificarToken);

router.get('/inventario', checkPermiso(RUTA_INVENTARIO, 'ver'), ctrl.listarInventario);
router.post('/inventario', checkPermiso(RUTA_INVENTARIO, 'crear'), ctrl.crearInventario);
router.put('/inventario/:id', checkPermiso(RUTA_INVENTARIO, 'editar'), ctrl.actualizarInventario);
router.delete('/inventario/:id', checkPermiso(RUTA_INVENTARIO, 'eliminar'), ctrl.eliminarInventario);

router.get('/resumen', checkPermiso(RUTA_REPORTES, 'ver'), ctrl.resumen);

router.get('/asignaciones', checkPermiso(RUTA_REPORTES, 'ver'), ctrl.listarAsignaciones);
router.post('/asignaciones', checkPermiso(RUTA_REPORTES, 'crear'), ctrl.crearAsignacion);
router.put('/asignaciones/:id', checkPermiso(RUTA_REPORTES, 'editar'), ctrl.actualizarAsignacion);
router.delete('/asignaciones/:id', checkPermiso(RUTA_REPORTES, 'eliminar'), ctrl.eliminarAsignacion);

router.get('/reportes', checkPermiso(RUTA_REPORTES, 'ver'), ctrl.listarReportes);
router.post('/reportes', checkPermiso(RUTA_REPORTES, 'crear'), ctrl.crearReporte);
router.put('/reportes/:id', checkPermiso(RUTA_REPORTES, 'editar'), ctrl.actualizarReporte);
router.delete('/reportes/:id', checkPermiso(RUTA_REPORTES, 'eliminar'), ctrl.eliminarReporte);

module.exports = router;
