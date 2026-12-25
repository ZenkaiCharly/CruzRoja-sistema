const { tienePermiso, COLUMNAS } = require('../utils/permisos');

/**
 * Middleware de autorización.
 * Verifica que alguno de los roles del usuario tenga el permiso solicitado
 * (ver / crear / editar / eliminar) sobre la ventana identificada por su "ruta".
 *
 * Uso:
 *   router.get('/', verificarToken, checkPermiso('/personas', 'ver'), controlador)
 *   router.post('/', verificarToken, checkPermiso('/personas', 'crear'), controlador)
 */
function checkPermiso(rutaVentana, accion) {
  if (!Object.hasOwn(COLUMNAS, accion)) {
    throw new Error(`Acción de permiso desconocida: ${accion}`);
  }

  return async (req, res, next) => {
    try {
      if (!req.user || !req.user.id) {
        return res.status(401).json({ error: 'No autenticado.' });
      }

      if (!await tienePermiso(req.user.id, rutaVentana, accion)) {
        return res.status(403).json({ error: 'No tenés permiso para realizar esta acción.' });
      }

      next();
    } catch (err) {
      next(err);
    }
  };
}

module.exports = checkPermiso;
