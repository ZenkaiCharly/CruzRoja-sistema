const express = require('express');
const router = express.Router();

router.use('/auth', require('./auth.routes'));
router.use('/usuarios', require('./usuarios.routes'));
router.use('/roles', require('./roles.routes'));
router.use('/ventanas', require('./ventanas.routes'));
router.use('/catalogos', require('./catalogos.routes'));
router.use('/personas', require('./personas.routes'));
router.use('/inventario', require('./inventario.routes'));
router.use('/limpieza', require('./limpieza.routes'));
router.use('/vehiculos', require('./vehiculos.routes'));
router.use('/reportes', require('./reportes.routes'));
router.use('/bitacora', require('./bitacora.routes'));
router.use('/almacenamiento', require('./almacenamiento.routes'));
router.use('/respaldo', require('./respaldo.routes'));
router.use('/alertas', require('./alertas.routes'));

module.exports = router;
