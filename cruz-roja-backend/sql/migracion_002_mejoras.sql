-- =====================================================================
--  MIGRACIÓN 002 — Mejoras: vehículos, reportes, auditoría, importación
--  Corré esto UNA VEZ sobre tu base DBCruzRoja ya existente.
--  Es aditivo: no borra ni modifica datos actuales.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1) Módulo de vehículos (ambulancias y demás unidades)
-- ---------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS inventario.vehiculos (
    id                  BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    codigo              VARCHAR(30) NOT NULL UNIQUE,      -- ej: AMB-01, EST-CENTRAL
    nombre              VARCHAR(150) NOT NULL,             -- ej: Ambulancia 1, Estación Central
    tipo                VARCHAR(50) NOT NULL DEFAULT 'Ambulancia', -- Ambulancia, Estación, Otro
    placa               VARCHAR(20),
    marca               VARCHAR(60),
    modelo              VARCHAR(60),
    anio                SMALLINT,
    activo              BOOLEAN NOT NULL DEFAULT TRUE,
    creado_en           TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Cada artículo de inventario ahora puede asignarse a un vehículo/estación
-- puntual, además (u opcionalmente en vez) del texto libre de ubicación.
ALTER TABLE inventario.inventario
    ADD COLUMN IF NOT EXISTS vehiculo_id BIGINT REFERENCES inventario.vehiculos(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_inventario_vehiculo ON inventario.inventario(vehiculo_id);

-- Estación fija, para poder asignar inventario "de estación" igual que a un vehículo
INSERT INTO inventario.vehiculos (codigo, nombre, tipo)
SELECT 'EST-CENTRAL', 'Estación Central', 'Estación'
WHERE NOT EXISTS (SELECT 1 FROM inventario.vehiculos WHERE codigo = 'EST-CENTRAL');

-- ---------------------------------------------------------------------
-- 2) Nuevas ventanas del menú (para permisos por rol)
-- ---------------------------------------------------------------------

INSERT INTO seguridad.ventanas (nombre, ruta, icono, orden)
SELECT 'Vehículos', '/vehiculos', 'package', 25
WHERE NOT EXISTS (SELECT 1 FROM seguridad.ventanas WHERE ruta = '/vehiculos');

INSERT INTO seguridad.ventanas (nombre, ruta, icono, orden)
SELECT 'Reportes', '/reportes', 'dashboard', 70
WHERE NOT EXISTS (SELECT 1 FROM seguridad.ventanas WHERE ruta = '/reportes');

INSERT INTO seguridad.ventanas (nombre, ruta, icono, orden)
SELECT 'Auditoría', '/auditoria', 'shield', 80
WHERE NOT EXISTS (SELECT 1 FROM seguridad.ventanas WHERE ruta = '/auditoria');

-- Le da al rol "Administrador" acceso total a las ventanas nuevas
INSERT INTO seguridad.roles_ventanas (rol_id, ventana_id, puede_ver, puede_crear, puede_editar, puede_eliminar)
SELECT r.id, v.id, TRUE, TRUE, TRUE, TRUE
  FROM seguridad.roles r
  CROSS JOIN seguridad.ventanas v
 WHERE r.nombre = 'Administrador'
   AND v.ruta IN ('/vehiculos', '/reportes', '/auditoria')
   AND NOT EXISTS (
     SELECT 1 FROM seguridad.roles_ventanas rv
      WHERE rv.rol_id = r.id AND rv.ventana_id = v.id
   );
