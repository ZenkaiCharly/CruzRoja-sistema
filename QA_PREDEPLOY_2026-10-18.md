# Revision previa al despliegue - 2026-10-18

Ambiente: Windows, Docker Desktop con contenedores Linux y PostgreSQL local.
Acceso verificado: http://localhost:18080. No hay publicacion en internet.

## Correcciones

| Hallazgo | Correccion |
| --- | --- |
| Token utilizable mientras una cuenta estaba desactivada | Cada peticion comprueba que la cuenta siga activa. |
| Tokens anteriores validos tras cambiar contrasena | Version HMAC de credencial; el cambio invalida tokens anteriores. |
| Roles obsoletos dentro del token | La API consulta los roles activos actuales. |
| Alertas accesibles sin permiso de modulo | Control por personas/inventario, tambien en el resumen y el dashboard. |
| Lectura de catalogos bloqueada a operadores de formularios | Lectura permitida por modulo; administracion conserva permisos propios. |
| Ataque de login cambiando nombre de usuario | Limites por IP y por combinacion de IP/usuario, mas limite general de API. |
| Datos internos en errores y registros | Errores de produccion redactados; logs HTTP sin consultas ni tokens. |
| Configuracion incompleta de produccion | Validacion de JWT_SECRET, CORS y limites antes del arranque. |
| Excel erroneo dejaba archivos temporales | Limpieza en finally, limite de filas y rechazo de archivos corruptos. |
| Importacion descartaba siempre la primera persona | Solo omite la fila de ejemplo reconocida de la plantilla. |
| Formatos Excel no soportados anunciados | Se admite .xlsx; se retira .xls del selector y filtro. |
| Clave restablecida en prompt visible | Formulario password; minimo 12 caracteres, maximo bcrypt 72 bytes UTF-8. |
| Asignacion duplicada de roles al crear usuarios | Se conserva la creacion transaccional del backend y se elimina la llamada duplicada. |
| Archivos PDF sin manejo de errores de descarga | Descarga manejada por Express, con control de errores. |
| Dependencias con avisos de seguridad | Actualizacion compatible y migracion de Nodemailer a 10; npm audit final sin avisos. |
| Diagnostico temporal de login incluido en fuentes | Eliminado debugLogin.js. |
| Dependencia nodemon innecesaria | Reemplazada por node --watch; eliminada del paquete y lockfile. |
| Falta de exclusiones para compartir el codigo | .gitignore y .dockerignore excluyen secretos, documentos, ZIP y dependencias. |
| Contenedores sin comprobacion de BD | /api/ready y healthcheck; Nginx espera un backend saludable. |
| Escritura innecesaria dentro del contenedor | Backend sin root, filesystem de solo lectura, /tmp temporal y documentos persistentes. |
| Configuracion proxy y navegador insuficiente | Cabeceras reenviadas sobrescritas, CSP, no-store en API y logs Docker rotativos. |

## Verificaciones ejecutadas

| Verificacion | Resultado |
| --- | --- |
| npm test backend | 19 pruebas HTTP y de seguridad aprobadas; BD sintetica, sin modificar registros reales. |
| npm audit backend | 0 vulnerabilidades reportadas al finalizar. |
| npm audit frontend | 0 vulnerabilidades reportadas al finalizar. |
| Sintaxis JS | 46 archivos de src comprobados. |
| Lint frontend | Sin errores; dos advertencias existentes de Fast Refresh en contextos. |
| Build frontend | Correcto, tanto en Windows como dentro de Docker. |
| docker compose build | Ambas imagenes construidas. |
| docker compose up --wait | Backend saludable y frontend iniciado. |
| Nginx nginx -t | Configuracion valida. |
| Imagen backend | Sin .env ni debugLogin; usuario no root. |
| /api/ready | 200 con PostgreSQL local disponible. |
| Salud, SPA y rutas privadas | 8 comprobaciones HTTP correctas, incluidos 401, 403 y 404 esperados. |
| Endpoints autenticados contra BD real | 16 consultas de lectura correctas: personas, inventario, limpieza, vehiculos, reportes, auditoria y seguridad. |
| Navegador | Login renderizado; credenciales ficticias rechazadas con mensaje legible. |
| Persistencia de archivos | Archivo sintetico conservado tras reiniciar backend y retirado al terminar la prueba. |
| qaCajaGris.js | Esquemas, tablas, inventario opcional, 11 ventanas y permisos comprobados. |

El puerto 8080 no pudo publicarse por una restriccion de Windows. Se utilizo
18080, ligado solo a localhost. Se ajusto CORS en el .env real conservando sus
credenciales. No se crearon archivos de plantilla de entorno.

Las pruebas no enviaron correos, no cambiaron registros de personas o permisos
reales y no eliminaron documentos. El test del correo verifica un PDF sintetico
en memoria. Los dos ZIP existentes se conservan como copias y quedan excluidos
del deploy. El aviso inicial de CORS local se corrigio agregando origenes locales.

## Limites y pendientes

- Falta elegir y configurar el tunel HTTPS o VPN y probar acceso desde otra red.
- PostgreSQL todavia usa el usuario postgres; falta una cuenta de aplicacion con privilegios limitados.
- Falta programar respaldos externos cifrados y probar una restauracion completa.
- Los limites de solicitudes usan memoria y se reinician con el proceso; se verifico una sola instancia.
- Persistencia de archivo comprobada para un reinicio del contenedor, no para fallas de disco o cortes de energia.
- No se realizo una prueba de carga ni una auditoria externa de penetracion.
- La captura grafica del navegador no estuvo disponible; se verifico su arbol de accesibilidad y el flujo de login.
- Las sesiones previas a esta version deben iniciar sesion nuevamente.

La revision mejora el despliegue local y deja evidencia repetible. No equivale
a una certificacion de seguridad ni a una publicacion externa completada.

Consultar [DESPLIEGUE_LOCAL.md](DESPLIEGUE_LOCAL.md) para configuracion y comandos.
