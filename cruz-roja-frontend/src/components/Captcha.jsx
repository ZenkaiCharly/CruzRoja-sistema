import { useEffect, useRef } from 'react';

// Cloudflare Turnstile. Sin VITE_TURNSTILE_SITE_KEY no se muestra nada.
export const CLAVE_CAPTCHA = import.meta.env.VITE_TURNSTILE_SITE_KEY;

export default function Captcha({ onToken }) {
  const caja = useRef(null);

  useEffect(() => {
    if (!CLAVE_CAPTCHA) return undefined;
    let id;
    const dibujar = () => {
      id = window.turnstile.render(caja.current, {
        sitekey: CLAVE_CAPTCHA,
        language: 'es',
        callback: onToken,
        'expired-callback': () => onToken(''),
      });
    };
    let script;
    if (window.turnstile) dibujar();
    else {
      script = document.createElement('script');
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      script.addEventListener('load', dibujar);
      document.head.appendChild(script);
    }
    return () => {
      script?.removeEventListener('load', dibujar);
      if (id !== undefined) window.turnstile.remove(id);
    };
  }, [onToken]);

  return CLAVE_CAPTCHA ? <div ref={caja} style={{ margin: '8px 0' }} /> : null;
}
