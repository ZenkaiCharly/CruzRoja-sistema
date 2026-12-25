// Envuelve un controlador async para que cualquier error caiga
// automáticamente en el errorHandler central, sin repetir try/catch.
const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

module.exports = asyncHandler;
