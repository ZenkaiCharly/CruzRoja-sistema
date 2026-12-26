// Cloudflare Turnstile. Se activa al configurar TURNSTILE_SECRET_KEY.
const asyncHandler = require('../utils/asyncHandler');

const captcha = asyncHandler(async (req, res, next) => {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) return next();
  const token = req.body?.captcha;
  if (typeof token !== 'string' || !token || token.length > 2048) {
    return res.status(400).json({ error: 'Completá la verificación de seguridad.' });
  }
  const respuesta = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    body: new URLSearchParams({ secret, response: token, remoteip: req.ip }),
    signal: AbortSignal.timeout(8000),
  });
  const { success } = await respuesta.json();
  if (!success) return res.status(400).json({ error: 'La verificación de seguridad falló. Intentá de nuevo.' });
  return next();
});

module.exports = captcha;
