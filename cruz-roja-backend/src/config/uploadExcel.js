const multer = require('multer');

// En memoria: Vercel no permite escribir en el disco del proyecto.
function filtroExcel(req, file, cb) {
  const tiposValidos = [
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  ];
  if (!tiposValidos.includes(file.mimetype)) {
    const error = new Error('Solo se permiten archivos Excel .xlsx.');
    error.status = 400;
    return cb(error);
  }
  cb(null, true);
}

const uploadExcel = multer({
  storage: multer.memoryStorage(),
  fileFilter: filtroExcel,
  limits: { fileSize: 4 * 1024 * 1024, files: 1, fields: 2, parts: 3 },
});

module.exports = uploadExcel;
