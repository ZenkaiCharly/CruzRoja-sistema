-- Intentos fallidos de inicio de sesión (la clave va cifrada con SHA-256).
CREATE TABLE IF NOT EXISTS seguridad.intentos_login (
  clave TEXT PRIMARY KEY,
  intentos INTEGER NOT NULL,
  vence TIMESTAMPTZ NOT NULL
);
