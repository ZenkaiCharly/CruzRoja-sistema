// Middleware central de errores. Cualquier error lanzado o pasado a next()
// en cualquier controlador termina aca.
function errorHandler(err, req, res, next) {
  const mostrarDetalle = process.env.NODE_ENV !== 'production';
  if (res.headersSent) return next(err);
  if (process.env.NODE_ENV !== 'test') {
    console.error(mostrarDetalle ? err : { tipo: err.name, codigo: err.code || 'HTTP_ERROR' });
  }

  function respuesta(error, detalle) {
    const body = { error };
    if (mostrarDetalle && detalle) body.detalle = detalle;
    return body;
  }

  // Violacion de restriccion UNIQUE de Postgres
  if (err.code === '23505') {
    return res.status(409).json(respuesta('El registro ya existe (dato duplicado).', err.detail));
  }

  // Violacion de llave foranea
  if (err.code === '23503') {
    return res.status(409).json(respuesta('Referencia invalida a otro registro.', err.detail));
  }

  // Violacion de CHECK constraint
  if (err.code === '23514') {
    return res.status(400).json(respuesta('Dato invalido, no cumple una regla de la base de datos.', err.detail));
  }

  if (['22P02', '22007', '22008', '23502', '22003', '22001'].includes(err.code)) {
    return res.status(400).json(respuesta('Uno de los campos tiene un valor o formato invalido.', err.detail));
  }

  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({ error: 'El archivo supera el tamano maximo permitido.' });
  }
  if (err.name === 'MulterError') return res.status(400).json({ error: 'Formulario de archivo invalido.' });
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'El JSON enviado no es valido.' });

  const status = err.status || 500;
  const mensaje = status >= 500 && !mostrarDetalle
    ? 'Error interno del servidor'
    : err.message || 'Error interno del servidor';
  res.status(status).json({ error: mensaje });
}

module.exports = errorHandler;
