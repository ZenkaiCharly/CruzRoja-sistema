# Evidencia QA Caja Gris - Sistema Cruz Roja

Revision posterior de despliegue y seguridad: [QA_PREDEPLOY_2026-10-18.md](QA_PREDEPLOY_2026-10-18.md).

Fecha de ejecucion: 2026-09-12  
Ambiente revisado: backend Node/Express, frontend React/Vite y PostgreSQL local configurado en `.env`.

## Alcance

- Autenticacion JWT y cierre de sesion por token invalido.
- Control de acceso por roles, ventanas y permisos CRUD.
- Modulos principales: personas, documentos PDF, inventario, vehiculos, reportes, auditoria, catalogos y limpieza.
- Seguridad basica HTTP: CORS, headers, rutas protegidas y exposicion de archivos.
- Proteccion de datos: hashes, datos personales, archivos subidos y errores SQL.
- Integridad de BD para migraciones recientes de limpieza e inventario.
- Empaquetado y lint del frontend.

## Pruebas Ejecutadas

| Prueba | Resultado | Evidencia |
| --- | --- | --- |
| Sintaxis backend JS | OK | `node -c` sobre todos los `.js` de `src` sin errores |
| Auditoria dependencias backend | OK | `npm audit --audit-level=moderate`: 0 vulnerabilidades |
| Auditoria dependencias frontend | OK | `npm audit --audit-level=moderate`: 0 vulnerabilidades |
| Lint frontend | OK con advertencias menores | `oxlint src`: solo warnings de Fast Refresh en contextos |
| Build frontend | OK | `vite build`: compilacion exitosa |
| Health API | OK | `GET /api/health`: 200 |
| Ruta protegida sin token | OK | `GET /api/personas`: 401 |
| Login invalido | OK | `POST /api/auth/login`: 401 |
| CORS con origen no permitido | OK | `Origin: http://evil.example`: 403 |
| Archivos `/uploads` publicos | OK | `GET /uploads/no-existe.pdf`: 404 |
| Caja gris BD | OK con 1 advertencia | `node src/scripts/qaCajaGris.js` |

## Resultado Caja Gris BD

Salida redaccionada, sin nombres, cedulas, correos, contrasenas ni hashes:

```text
OK    Conexion a PostgreSQL -> db=DBCruzRoja, usuario_db=postgres, puerto=5432
OK    Schemas requeridos -> 4/4 encontrados
OK    Tablas del modulo de limpieza -> 3/3 encontradas
OK    Codigo de inventario opcional en BD -> nullable=YES
OK    Ventanas principales registradas -> 11/11
OK    Administrador con permisos completos -> ventanas activas sin permiso total=0
OK    Usuarios activos con rol asignado -> usuarios activos sin rol=0
OK    Roles activos con matriz de permisos -> roles activos sin permisos=0
OK    Cedulas sin duplicados -> grupos duplicados=0
OK    Documentos PDF referenciados existen -> documentos=0, faltantes=0
OK    Carpeta uploads sin archivos huerfanos -> huerfanos=0
OK    JWT_SECRET configurado -> longitud=88
WARN  CORS explicito para frontend -> origenes_configurados=0
```

## Mejoras Aplicadas Durante QA

- Se reforzo `checkPermiso` para que solo permita acceso con roles activos y ventanas activas.
- El login y el menu ahora ignoran roles desactivados.
- Se elimino la exposicion del hash completo en `src/scripts/debugLogin.js`.
- Se agrego `src/scripts/qaCajaGris.js` como prueba repetible de evidencia.
- Se reviso la configuracion de ambiente. Por decision del proyecto, la configuracion queda solo en `.env`.
- Se agrego `sql/migracion_004_matriz_permisos_completa.sql` y se aplico localmente para completar la matriz de permisos con permisos falsos en roles sin configurar.
- Se ajusto el lint del frontend para revisar `src` y no librerias externas.
- Se aplico carga diferida por modulo en `App.jsx`, bajando el bundle principal de aproximadamente 724.68 kB a 290.28 kB.
- El manejador de errores ahora evita exponer detalles SQL internos cuando `NODE_ENV=production`.

## Hallazgos y Estado

| ID | Severidad | Hallazgo | Estado |
| --- | --- | --- | --- |
| QA-01 | Alta | Un rol o ventana desactivada podia seguir autorizando rutas si existia permiso en `roles_ventanas`. | Corregido |
| QA-02 | Media | Script de diagnostico imprimia el hash completo de la contrasena del admin. | Corregido |
| QA-03 | Media | La configuracion para compartir en otra PC debe hacerse manualmente en `.env`. | Pendiente operativo |
| QA-04 | Media | Roles activos sin matriz de permisos completa podian verse confusos en administracion. | Corregido |
| QA-05 | Media | Bundle principal grande en frontend. | Corregido con lazy loading |
| QA-06 | Media | `CORS_ORIGINS` no esta explicito en el `.env` actual. | Pendiente de configurar segun IP/dominio |
| QA-07 | Baja | `oxlint` reporta warnings de Fast Refresh por contextos que exportan hooks/funciones. | Aceptado, no afecta produccion |
| QA-08 | Baja | En personas, `codigo` sigue siendo requerido; la solicitud confirmada fue quitar obligatoriedad al codigo de inventario. | Requiere confirmacion del cliente |

## Proteccion de Datos

Controles verificados:

- Las contrasenas se guardan con bcrypt, no en texto plano.
- El token JWT expira y se borra del frontend ante 401.
- Las rutas de datos operativos requieren token.
- Los permisos se validan en backend, no solo en la barra lateral del frontend.
- Los documentos PDF se descargan por endpoint autenticado; la carpeta `/uploads` no queda publicada como estatico.
- La subida de documentos valida MIME, tamano maximo y firma inicial `%PDF-`.
- Los errores SQL pueden mostrar detalle en desarrollo, pero no en produccion.
- El script de QA no imprime datos personales.

## Pendiente Antes de Presentar o Compartir

1. Configurar `CORS_ORIGINS` en `cruz-roja-backend/.env` con el origen real del frontend.
2. En la computadora del amigo, usar `VITE_API_URL=http://IP_DEL_BACKEND:4000/api` en `cruz-roja-frontend/.env`.
3. No compartir `.env` si contiene credenciales reales; configurar manualmente las variables necesarias en cada equipo.
4. Confirmar si el `codigo` de personas tambien debe ser opcional.
5. Para produccion, usar `NODE_ENV=production`, una `JWT_SECRET` larga y una BD con usuario limitado, no superusuario `postgres`.

## Comandos Para Repetir Evidencia

Backend:

```bash
cd cruz-roja-backend
npm audit --audit-level=moderate
node src/scripts/qaCajaGris.js
```

Frontend:

```bash
cd cruz-roja-frontend
npm run lint
npm run build
```
