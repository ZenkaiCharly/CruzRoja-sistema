const express = require('express');
const router = express.Router({ mergeParams: true });

const personas = require('../controllers/personas.controller');
const detalle = require('../controllers/personasDetalle.controller');
const { generarPdf } = require('../controllers/personaPdf.controller');
const { descargarPlantilla, importar } = require('../controllers/importarPersonas.controller');
const { verificarToken } = require('../middleware/auth');
const checkPermiso = require('../middleware/checkPermiso');
const uploadExcel = require('../config/uploadExcel');

const RUTA = '/personas';

router.use(verificarToken);

/* ---- Importación / plantilla (van ANTES de /:personaId para no chocar) ---- */
router.get('/importar/plantilla', checkPermiso(RUTA, 'crear'), descargarPlantilla);
router.post('/importar', checkPermiso(RUTA, 'crear'), uploadExcel.single('archivo'), importar);

/* ---- CRUD principal de personas ---- */
router.get('/', checkPermiso(RUTA, 'ver'), personas.listar);
router.get('/:personaId', checkPermiso(RUTA, 'ver'), personas.obtener);
router.get('/:personaId/pdf', checkPermiso(RUTA, 'ver'), generarPdf);
router.post('/', checkPermiso(RUTA, 'crear'), personas.crear);
router.put('/:personaId', checkPermiso(RUTA, 'editar'), personas.actualizar);
router.delete('/:personaId', checkPermiso(RUTA, 'eliminar'), personas.eliminar);

/* ---- Contactos de emergencia ---- */
router.get('/:personaId/contactos', checkPermiso(RUTA, 'ver'), detalle.listarContactos);
router.post('/:personaId/contactos', checkPermiso(RUTA, 'editar'), detalle.crearContacto);
router.delete('/:personaId/contactos/:id', checkPermiso(RUTA, 'editar'), detalle.eliminarContacto);

/* ---- Documentos (PDF) ---- */
router.get('/:personaId/documentos', checkPermiso(RUTA, 'ver'), detalle.listarDocumentos);
router.get('/:personaId/documentos/:id/archivo', checkPermiso(RUTA, 'ver'), detalle.descargarDocumento);
router.post('/:personaId/documentos/subida', checkPermiso(RUTA, 'editar'), detalle.prepararSubida);
router.post('/:personaId/documentos', checkPermiso(RUTA, 'editar'), detalle.subirDocumento);
router.delete('/:personaId/documentos/:id', checkPermiso(RUTA, 'editar'), detalle.eliminarDocumento);

/* ---- Licencias de conducir ---- */
router.get('/:personaId/licencias', checkPermiso(RUTA, 'ver'), detalle.listarLicencias);
router.post('/:personaId/licencias', checkPermiso(RUTA, 'editar'), detalle.crearLicencia);
router.delete('/:personaId/licencias/:id', checkPermiso(RUTA, 'editar'), detalle.eliminarLicencia);

/* ---- Capacitaciones ---- */
router.get('/:personaId/capacitaciones', checkPermiso(RUTA, 'ver'), detalle.listarCapacitaciones);
router.post('/:personaId/capacitaciones', checkPermiso(RUTA, 'editar'), detalle.crearCapacitacion);
router.delete('/:personaId/capacitaciones/:id', checkPermiso(RUTA, 'editar'), detalle.eliminarCapacitacion);

/* ---- Incapacidades ---- */
router.get('/:personaId/incapacidades', checkPermiso(RUTA, 'ver'), detalle.listarIncapacidades);
router.post('/:personaId/incapacidades', checkPermiso(RUTA, 'editar'), detalle.crearIncapacidad);

/* ---- Evaluaciones de desempeño ---- */
router.get('/:personaId/evaluaciones', checkPermiso(RUTA, 'ver'), detalle.listarEvaluaciones);
router.post('/:personaId/evaluaciones', checkPermiso(RUTA, 'editar'), detalle.crearEvaluacion);

/* ---- Reconocimientos ---- */
router.get('/:personaId/reconocimientos', checkPermiso(RUTA, 'ver'), detalle.listarReconocimientos);
router.post('/:personaId/reconocimientos', checkPermiso(RUTA, 'editar'), detalle.crearReconocimiento);

/* ---- Incidentes disciplinarios ---- */
router.get('/:personaId/incidentes', checkPermiso(RUTA, 'ver'), detalle.listarIncidentes);
router.post('/:personaId/incidentes', checkPermiso(RUTA, 'editar'), detalle.crearIncidente);

module.exports = router;
