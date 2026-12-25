# API Backend — Expediente Digital Cruz Roja

Backend en **Node.js + Express** que conecta con la base de datos **PostgreSQL**
(schemas `seguridad`, `expediente`, `inventario`) para el sistema de expediente
digital de personal permanente y voluntariado.

## 1. Requisitos previos

- Node.js 22.12 o superior
- La base de datos ya creada en PostgreSQL con `schema_cruz_roja_postgresql.sql`
  (el script que ya corriste en DBeaver)

## 2. Instalación

```bash
cd cruz-roja-backend
npm install
```

## 3. Configurar la conexión a la base de datos

Crea o editá directamente `.env` con tus datos reales:

```
DB_HOST=localhost
DB_PORT=5432
DB_NAME=cruz_roja
DB_USER=postgres
DB_PASSWORD=tu_password

PORT=4000
JWT_SECRET=cambia_esto_por_un_valor_largo_y_secreto
JWT_EXPIRES_IN=8h
```

## 4. Cargar las ventanas del menú (permisos)

Este backend controla el acceso a cada módulo (`/personas`, `/inventario`, etc.)
usando la tabla `seguridad.ventanas` + `seguridad.roles_ventanas`. Corré en DBeaver,
sobre la base ya creada:

```
sql/seed_ventanas.sql
```

## 5. Crear el usuario administrador inicial

No hay pantalla de "registro" pública a propósito (es un sistema interno).
El primer usuario se crea por script, y queda con permiso total sobre todas
las ventanas:

```bash
node src/scripts/crearAdmin.js admin admin@cruzroja.org MiPasswordSegura123
```

## 6. Levantar el servidor

```bash
npm run dev      # con recarga automatica de Node
# o
npm start        # producción
```

Vas a ver:

```
API Cruz Roja escuchando en http://localhost:4000
```

Probá que responde:

```bash
curl http://localhost:4000/api/health
```

## 7. Login

```bash
curl -X POST http://localhost:4000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"nombre_usuario":"admin","contrasena":"MiPasswordSegura123"}'
```

Te devuelve un `token`. A partir de ahí, todas las demás rutas van con:

```
Authorization: Bearer <token>
```

## 8. Mapa de endpoints

| Módulo      | Base                          | Notas                                                   |
|-------------|--------------------------------|----------------------------------------------------------|
| Auth        | `/api/auth`                   | login, me, menu                                          |
| Usuarios    | `/api/usuarios`                | CRUD + asignar roles + cambiar contraseña                |
| Roles       | `/api/roles`                   | CRUD + permisos por ventana (GET/PUT `/:id/permisos`)    |
| Ventanas    | `/api/ventanas`                | CRUD del menú del sistema                                |
| Catálogos   | `/api/catalogos/:catalogo`     | genérico: tipos-persona, puestos, tipos-licencia, etc.   |
| Personas    | `/api/personas`                | CRUD + sub-recursos (ver abajo)                          |
| Inventario  | `/api/inventario`               | CRUD + movimientos (entrada/salida)                       |
| Alertas     | `/api/alertas`                  | vencimientos, cumpleaños, stock bajo (vistas de Postgres) |

### Sub-recursos de una persona (`/api/personas/:personaId/...`)

- `contactos` — contactos de emergencia
- `documentos` — PDFs (multipart/form-data, campo `archivo`)
- `licencias` — licencias de conducir
- `capacitaciones` — capacitaciones (calcula vencimiento automático)
- `incapacidades`
- `evaluaciones` — evaluaciones de desempeño
- `reconocimientos`
- `incidentes` — incidentes/apercibimientos disciplinarios

### Catálogos disponibles en `/api/catalogos/:catalogo`

`tipos-persona`, `niveles-escolaridad`, `puestos`, `secciones-voluntariado`,
`estados-persona`, `tipos-licencia`, `tipos-documento`, `tipos-reconocimiento`,
`tipos-incidente`, `tipos-alerta`, `capacitaciones`, `categorias-inventario`,
`proveedores`, `tipos-movimiento-inventario`

## 9. Cómo funcionan los permisos

Cada rol tiene, por cada ventana, 4 banderas: `puede_ver`, `puede_crear`,
`puede_editar`, `puede_eliminar` (tabla `seguridad.roles_ventanas`). El
middleware `checkPermiso('/ruta', 'accion')` valida esto antes de dejar pasar
la petición. Para dar permisos a un rol nuevo, usá:

```
PUT /api/roles/:id/permisos
[
  { "ventana_id": 1, "puede_ver": true, "puede_crear": true, "puede_editar": true, "puede_eliminar": false }
]
```

## 10. Frontend y despliegue

El frontend React esta en `../cruz-roja-frontend`. La configuracion actual para
Docker Desktop esta documentada en [DESPLIEGUE_LOCAL.md](../DESPLIEGUE_LOCAL.md).
La evidencia reciente esta en [QA_PREDEPLOY_2026-10-18.md](../QA_PREDEPLOY_2026-10-18.md).

## 11. Novedades: mejoras de usabilidad y funcionalidad

Antes de usar estas funciones, corré **una sola vez** en DBeaver (sobre tu base ya
existente) el script `sql/migracion_002_mejoras.sql` — agrega la tabla de vehículos,
la columna de vehículo en inventario, y las ventanas nuevas del menú con sus permisos.

### Vehículos (`/api/vehiculos`)
CRUD de ambulancias/estación. Cada artículo de inventario ahora puede asignarse a un
vehículo puntual (`vehiculo_id`), además del campo de texto libre `ubicacion`.

### Expediente en PDF (`GET /api/personas/:id/pdf`)
Genera y descarga un PDF con todo el expediente de la persona: datos generales,
contactos, licencias, capacitaciones, incapacidades, evaluaciones, reconocimientos
e incidentes.

### Importar personas desde Excel
- `GET /api/personas/importar/plantilla` — descarga la plantilla `.xlsx`
- `POST /api/personas/importar` (multipart, campo `archivo`) — crea varias personas
  de una vez; devuelve cuántas se crearon y el detalle de las filas con error.

### Reportes (`GET /api/reportes/resumen`)
Totales de personas por tipo/estado/sección/puesto/escolaridad, más totales de
inventario y vehículos.

### Auditoría (`GET /api/bitacora`)
Historial de acciones (crear/editar/desactivar personas, movimientos de inventario,
importaciones). Se registra automáticamente, no requiere configuración.

### Notificaciones por correo de alertas
1. Completá en `.env`: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`,
   `SMTP_FROM`, `ALERTAS_EMAIL_DESTINO`.
2. Probalo manualmente: `node src/scripts/enviarAlertasCorreo.js`
3. Para que se mande solo, programalo con el **Programador de tareas de Windows**
   (o `cron` en Linux/Mac) para que corra ese mismo comando, por ejemplo, todos los
   lunes a las 8am. Si `SMTP_HOST` está vacío, el script avisa por consola y no
   falla — así podés dejarlo desactivado hasta tener los datos del correo real.
