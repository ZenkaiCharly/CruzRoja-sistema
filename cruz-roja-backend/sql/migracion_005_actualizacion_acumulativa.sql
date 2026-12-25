-- ============================================================================
-- MIGRACION 005 - Actualizacion acumulativa para bases de datos atrasadas
--
-- Requisitos:
--   1. Haber ejecutado primero el esquema base schema_cruz_roja_postgresql.sql.
--   2. Ejecutar este archivo conectado a la base de datos que se desea actualizar.
--
-- Esta migracion es idempotente: se puede ejecutar mas de una vez.
-- No elimina datos existentes.
-- ============================================================================

BEGIN;

-- Evita que dos instalaciones ejecuten esta migracion al mismo tiempo.
SELECT pg_advisory_xact_lock(hashtext('cruz_roja_migracion_005'));

-- Detiene la ejecucion con un mensaje claro si no existe el esquema base.
DO $$
BEGIN
  IF to_regclass('seguridad.ventanas') IS NULL
     OR to_regclass('seguridad.roles') IS NULL
     OR to_regclass('seguridad.roles_ventanas') IS NULL
     OR to_regclass('seguridad.usuarios') IS NULL
     OR to_regclass('expediente.personas') IS NULL
     OR to_regclass('inventario.inventario') IS NULL THEN
    RAISE EXCEPTION
      'Falta el esquema base. Ejecute schema_cruz_roja_postgresql.sql antes de esta migracion.';
  END IF;
END
$$;

-- Funcion compartida por los triggers de actualizado_en.
CREATE OR REPLACE FUNCTION seguridad.fn_actualizar_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.actualizado_en = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- 1. Inventario general y vehiculos
-- ============================================================================

CREATE TABLE IF NOT EXISTS inventario.vehiculos (
  id        BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  codigo    VARCHAR(30) NOT NULL UNIQUE,
  nombre    VARCHAR(150) NOT NULL,
  tipo      VARCHAR(50) NOT NULL DEFAULT 'Ambulancia',
  placa     VARCHAR(20),
  marca     VARCHAR(60),
  modelo    VARCHAR(60),
  anio      SMALLINT,
  activo    BOOLEAN NOT NULL DEFAULT TRUE,
  creado_en TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- El codigo del inventario general es opcional.
ALTER TABLE inventario.inventario
  ALTER COLUMN codigo DROP NOT NULL;

ALTER TABLE inventario.inventario
  ADD COLUMN IF NOT EXISTS vehiculo_id BIGINT;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
      FROM pg_constraint c
      JOIN unnest(c.conkey) AS k(attnum) ON TRUE
      JOIN pg_attribute a
        ON a.attrelid = c.conrelid
       AND a.attnum = k.attnum
     WHERE c.conrelid = 'inventario.inventario'::regclass
       AND c.confrelid = 'inventario.vehiculos'::regclass
       AND c.contype = 'f'
       AND a.attname = 'vehiculo_id'
  ) THEN
    ALTER TABLE inventario.inventario
      ADD CONSTRAINT fk_inventario_vehiculo
      FOREIGN KEY (vehiculo_id)
      REFERENCES inventario.vehiculos(id)
      ON DELETE SET NULL;
  END IF;
END
$$;

CREATE INDEX IF NOT EXISTS idx_inventario_vehiculo
  ON inventario.inventario(vehiculo_id);

INSERT INTO inventario.vehiculos (codigo, nombre, tipo)
VALUES ('EST-CENTRAL', 'Estacion Central', 'Estacion')
ON CONFLICT (codigo) DO NOTHING;

-- ============================================================================
-- 2. Modulo de limpieza
-- ============================================================================

CREATE SCHEMA IF NOT EXISTS limpieza;

CREATE TABLE IF NOT EXISTS limpieza.inventario_limpieza (
  id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  nombre          VARCHAR(150) NOT NULL,
  cantidad        NUMERIC(10,2) NOT NULL DEFAULT 0 CHECK (cantidad >= 0),
  unidad_medida   VARCHAR(40) NOT NULL DEFAULT 'unidad',
  lugar           VARCHAR(150) NOT NULL,
  descripcion     TEXT,
  stock_minimo    NUMERIC(10,2) NOT NULL DEFAULT 0 CHECK (stock_minimo >= 0),
  activo          BOOLEAN NOT NULL DEFAULT TRUE,
  creado_en       TIMESTAMPTZ NOT NULL DEFAULT now(),
  actualizado_en  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS limpieza.asignaciones_limpieza (
  id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  persona_id      BIGINT REFERENCES expediente.personas(id) ON DELETE SET NULL,
  semana_inicio   DATE NOT NULL,
  lugar           VARCHAR(150) NOT NULL,
  tarea           VARCHAR(180) NOT NULL,
  turno           VARCHAR(40) NOT NULL DEFAULT 'Manana',
  estado          VARCHAR(30) NOT NULL DEFAULT 'Pendiente'
                  CHECK (estado IN ('Pendiente', 'En proceso', 'Completado', 'No realizado')),
  observaciones   TEXT,
  creado_en       TIMESTAMPTZ NOT NULL DEFAULT now(),
  actualizado_en  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS limpieza.reportes_limpieza (
  id                       BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  fecha_reporte            TIMESTAMPTZ NOT NULL DEFAULT now(),
  persona_reporta_id       BIGINT REFERENCES expediente.personas(id) ON DELETE SET NULL,
  lugar                    VARCHAR(150) NOT NULL,
  tipo                     VARCHAR(40) NOT NULL DEFAULT 'Reporte'
                           CHECK (tipo IN ('Reporte', 'Aviso', 'Incidente', 'Solicitud')),
  prioridad                VARCHAR(20) NOT NULL DEFAULT 'Media'
                           CHECK (prioridad IN ('Baja', 'Media', 'Alta', 'Critica')),
  descripcion              TEXT NOT NULL,
  estado                   VARCHAR(30) NOT NULL DEFAULT 'Abierto'
                           CHECK (estado IN ('Abierto', 'En revision', 'Resuelto', 'Cerrado')),
  fecha_resuelto           TIMESTAMPTZ,
  resolucion               TEXT,
  creado_por_usuario_id    BIGINT REFERENCES seguridad.usuarios(id) ON DELETE SET NULL,
  creado_en                TIMESTAMPTZ NOT NULL DEFAULT now(),
  actualizado_en           TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_limpieza_inventario_lugar
  ON limpieza.inventario_limpieza(lugar);
CREATE INDEX IF NOT EXISTS idx_limpieza_inventario_activo
  ON limpieza.inventario_limpieza(activo);
CREATE INDEX IF NOT EXISTS idx_limpieza_asignaciones_semana
  ON limpieza.asignaciones_limpieza(semana_inicio);
CREATE INDEX IF NOT EXISTS idx_limpieza_asignaciones_persona
  ON limpieza.asignaciones_limpieza(persona_id);
CREATE INDEX IF NOT EXISTS idx_limpieza_asignaciones_estado
  ON limpieza.asignaciones_limpieza(estado);
CREATE INDEX IF NOT EXISTS idx_limpieza_reportes_estado
  ON limpieza.reportes_limpieza(estado);
CREATE INDEX IF NOT EXISTS idx_limpieza_reportes_prioridad
  ON limpieza.reportes_limpieza(prioridad);
CREATE INDEX IF NOT EXISTS idx_limpieza_reportes_fecha
  ON limpieza.reportes_limpieza(fecha_reporte);

DROP TRIGGER IF EXISTS trg_limpieza_inventario_updated
  ON limpieza.inventario_limpieza;
CREATE TRIGGER trg_limpieza_inventario_updated
BEFORE UPDATE ON limpieza.inventario_limpieza
FOR EACH ROW EXECUTE FUNCTION seguridad.fn_actualizar_timestamp();

DROP TRIGGER IF EXISTS trg_limpieza_asignaciones_updated
  ON limpieza.asignaciones_limpieza;
CREATE TRIGGER trg_limpieza_asignaciones_updated
BEFORE UPDATE ON limpieza.asignaciones_limpieza
FOR EACH ROW EXECUTE FUNCTION seguridad.fn_actualizar_timestamp();

DROP TRIGGER IF EXISTS trg_limpieza_reportes_updated
  ON limpieza.reportes_limpieza;
CREATE TRIGGER trg_limpieza_reportes_updated
BEFORE UPDATE ON limpieza.reportes_limpieza
FOR EACH ROW EXECUTE FUNCTION seguridad.fn_actualizar_timestamp();

-- ============================================================================
-- 3. Ventanas vigentes del sistema
-- ============================================================================

INSERT INTO seguridad.ventanas (nombre, ruta, icono, orden, activo)
VALUES
  ('Personas',              '/personas',             'users',     10, TRUE),
  ('Inventario',            '/inventario',           'package',   20, TRUE),
  ('Vehiculos',             '/vehiculos',            'package',   25, TRUE),
  ('Catalogos',             '/catalogos',            'list',      30, TRUE),
  ('Inventario limpieza',   '/limpieza-inventario',  'package',   32, TRUE),
  ('Reportes limpieza',     '/limpieza-reportes',    'dashboard', 33, TRUE),
  ('Usuarios',              '/usuarios',             'user-cog',  40, TRUE),
  ('Roles',                 '/roles',                'shield',    50, TRUE),
  ('Ventanas',              '/ventanas',             'layout',    60, TRUE),
  ('Reportes',              '/reportes',             'dashboard', 70, TRUE),
  ('Auditoria',             '/auditoria',            'shield',    80, TRUE)
ON CONFLICT (ruta) DO UPDATE SET
  nombre = EXCLUDED.nombre,
  icono = EXCLUDED.icono,
  orden = EXCLUDED.orden,
  activo = TRUE;

-- El Administrador obtiene acceso total a todas las ventanas activas.
INSERT INTO seguridad.roles_ventanas (
  rol_id, ventana_id, puede_ver, puede_crear, puede_editar, puede_eliminar
)
SELECT r.id, v.id, TRUE, TRUE, TRUE, TRUE
  FROM seguridad.roles r
 CROSS JOIN seguridad.ventanas v
 WHERE r.nombre = 'Administrador'
   AND r.activo = TRUE
   AND v.activo = TRUE
ON CONFLICT (rol_id, ventana_id) DO UPDATE SET
  puede_ver = TRUE,
  puede_crear = TRUE,
  puede_editar = TRUE,
  puede_eliminar = TRUE;

-- Para los demas roles crea las filas faltantes sin conceder acceso.
INSERT INTO seguridad.roles_ventanas (
  rol_id, ventana_id, puede_ver, puede_crear, puede_editar, puede_eliminar
)
SELECT r.id, v.id, FALSE, FALSE, FALSE, FALSE
  FROM seguridad.roles r
 CROSS JOIN seguridad.ventanas v
 WHERE r.activo = TRUE
   AND v.activo = TRUE
   AND r.nombre <> 'Administrador'
ON CONFLICT (rol_id, ventana_id) DO NOTHING;

COMMIT;

-- ============================================================================
-- Verificacion: estas consultas no modifican datos.
-- Deben mostrar 11 ventanas y 0 faltantes para el Administrador.
-- ============================================================================

SELECT nombre, ruta, activo, orden
  FROM seguridad.ventanas
 WHERE ruta IN (
   '/personas', '/inventario', '/vehiculos', '/catalogos',
   '/limpieza-inventario', '/limpieza-reportes', '/usuarios', '/roles',
   '/ventanas', '/reportes', '/auditoria'
 )
 ORDER BY orden;

SELECT count(*) AS ventanas_esperadas
  FROM seguridad.ventanas
 WHERE activo = TRUE
   AND ruta IN (
     '/personas', '/inventario', '/vehiculos', '/catalogos',
     '/limpieza-inventario', '/limpieza-reportes', '/usuarios', '/roles',
     '/ventanas', '/reportes', '/auditoria'
   );

SELECT count(*) AS permisos_admin_faltantes
  FROM seguridad.ventanas v
 WHERE v.activo = TRUE
   AND NOT EXISTS (
     SELECT 1
       FROM seguridad.roles r
       JOIN seguridad.roles_ventanas rv ON rv.rol_id = r.id
      WHERE r.nombre = 'Administrador'
        AND r.activo = TRUE
        AND rv.ventana_id = v.id
        AND rv.puede_ver = TRUE
        AND rv.puede_crear = TRUE
        AND rv.puede_editar = TRUE
        AND rv.puede_eliminar = TRUE
   );
