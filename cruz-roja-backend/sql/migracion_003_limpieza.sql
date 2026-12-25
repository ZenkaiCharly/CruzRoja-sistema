-- =====================================================================
--  MIGRACION 003 - Limpieza: inventario, asignaciones, reportes e indicadores
--  Corre esto UNA VEZ sobre tu base existente. Es aditivo y conserva datos.
-- =====================================================================

CREATE SCHEMA IF NOT EXISTS limpieza;

-- El codigo del inventario general deja de ser obligatorio.
ALTER TABLE inventario.inventario
    ALTER COLUMN codigo DROP NOT NULL;

-- Inventario especifico de limpieza, separado del inventario operativo/medico.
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

CREATE INDEX IF NOT EXISTS idx_limpieza_inventario_lugar ON limpieza.inventario_limpieza(lugar);
CREATE INDEX IF NOT EXISTS idx_limpieza_inventario_activo ON limpieza.inventario_limpieza(activo);

-- Personas asignadas a limpieza por semana y zona.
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

CREATE INDEX IF NOT EXISTS idx_limpieza_asignaciones_semana ON limpieza.asignaciones_limpieza(semana_inicio);
CREATE INDEX IF NOT EXISTS idx_limpieza_asignaciones_persona ON limpieza.asignaciones_limpieza(persona_id);
CREATE INDEX IF NOT EXISTS idx_limpieza_asignaciones_estado ON limpieza.asignaciones_limpieza(estado);

-- Reportes/avisos de condiciones de limpieza.
CREATE TABLE IF NOT EXISTS limpieza.reportes_limpieza (
    id                  BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    fecha_reporte       TIMESTAMPTZ NOT NULL DEFAULT now(),
    persona_reporta_id  BIGINT REFERENCES expediente.personas(id) ON DELETE SET NULL,
    lugar               VARCHAR(150) NOT NULL,
    tipo                VARCHAR(40) NOT NULL DEFAULT 'Reporte'
                        CHECK (tipo IN ('Reporte', 'Aviso', 'Incidente', 'Solicitud')),
    prioridad           VARCHAR(20) NOT NULL DEFAULT 'Media'
                        CHECK (prioridad IN ('Baja', 'Media', 'Alta', 'Critica')),
    descripcion         TEXT NOT NULL,
    estado              VARCHAR(30) NOT NULL DEFAULT 'Abierto'
                        CHECK (estado IN ('Abierto', 'En revision', 'Resuelto', 'Cerrado')),
    fecha_resuelto      TIMESTAMPTZ,
    resolucion          TEXT,
    creado_por_usuario_id BIGINT REFERENCES seguridad.usuarios(id) ON DELETE SET NULL,
    creado_en           TIMESTAMPTZ NOT NULL DEFAULT now(),
    actualizado_en      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_limpieza_reportes_estado ON limpieza.reportes_limpieza(estado);
CREATE INDEX IF NOT EXISTS idx_limpieza_reportes_prioridad ON limpieza.reportes_limpieza(prioridad);
CREATE INDEX IF NOT EXISTS idx_limpieza_reportes_fecha ON limpieza.reportes_limpieza(fecha_reporte);

DROP TRIGGER IF EXISTS trg_limpieza_inventario_updated ON limpieza.inventario_limpieza;
CREATE TRIGGER trg_limpieza_inventario_updated
BEFORE UPDATE ON limpieza.inventario_limpieza
FOR EACH ROW EXECUTE FUNCTION seguridad.fn_actualizar_timestamp();

DROP TRIGGER IF EXISTS trg_limpieza_asignaciones_updated ON limpieza.asignaciones_limpieza;
CREATE TRIGGER trg_limpieza_asignaciones_updated
BEFORE UPDATE ON limpieza.asignaciones_limpieza
FOR EACH ROW EXECUTE FUNCTION seguridad.fn_actualizar_timestamp();

DROP TRIGGER IF EXISTS trg_limpieza_reportes_updated ON limpieza.reportes_limpieza;
CREATE TRIGGER trg_limpieza_reportes_updated
BEFORE UPDATE ON limpieza.reportes_limpieza
FOR EACH ROW EXECUTE FUNCTION seguridad.fn_actualizar_timestamp();

INSERT INTO seguridad.ventanas (nombre, ruta, icono, orden)
SELECT 'Inventario limpieza', '/limpieza-inventario', 'package', 32
WHERE NOT EXISTS (SELECT 1 FROM seguridad.ventanas WHERE ruta = '/limpieza-inventario');

INSERT INTO seguridad.ventanas (nombre, ruta, icono, orden)
SELECT 'Reportes limpieza', '/limpieza-reportes', 'dashboard', 33
WHERE NOT EXISTS (SELECT 1 FROM seguridad.ventanas WHERE ruta = '/limpieza-reportes');

INSERT INTO seguridad.roles_ventanas (rol_id, ventana_id, puede_ver, puede_crear, puede_editar, puede_eliminar)
SELECT r.id, v.id, TRUE, TRUE, TRUE, TRUE
  FROM seguridad.roles r
  CROSS JOIN seguridad.ventanas v
 WHERE r.nombre = 'Administrador'
   AND v.ruta IN ('/limpieza-inventario', '/limpieza-reportes')
ON CONFLICT (rol_id, ventana_id)
DO UPDATE SET
  puede_ver = TRUE,
  puede_crear = TRUE,
  puede_editar = TRUE,
  puede_eliminar = TRUE;
