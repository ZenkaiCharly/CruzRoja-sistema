const express = require('express');
const router = express.Router();
const { login, perfil, menu } = require('../controllers/auth.controller');
const { verificarToken } = require('../middleware/auth');
const { crearLimitadoresLogin } = require('../middleware/loginRateLimit');

router.post('/login', crearLimitadoresLogin(), login);
router.get('/me', verificarToken, perfil);
router.get('/menu', verificarToken, menu);

module.exports = router;
