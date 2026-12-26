const express = require('express');
const captcha = require('../middleware/captcha');
const { crearStore } = require('../middleware/intentosStore');
const router = express.Router();
const { login, perfil, menu } = require('../controllers/auth.controller');
const { verificarToken } = require('../middleware/auth');
const { crearLimitadoresLogin } = require('../middleware/loginRateLimit');

// En las pruebas el contador queda en memoria.
const limitadores = crearLimitadoresLogin(process.env.NODE_ENV === 'test' ? {} : { crearStore });

router.post('/login', limitadores, captcha, login);
router.get('/me', verificarToken, perfil);
router.get('/menu', verificarToken, menu);

module.exports = router;
