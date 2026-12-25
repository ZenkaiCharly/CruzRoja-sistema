# Prueba local con Docker Desktop

La guia actualizada de configuracion y seguridad esta en [DESPLIEGUE_LOCAL.md](DESPLIEGUE_LOCAL.md).

Esta primera etapa ejecuta frontend y backend en contenedores Linux y utiliza
el PostgreSQL que ya existe en Windows. Las operaciones modifican esa misma
base de datos: utiliza registros de prueba y realiza un respaldo antes de editar
o eliminar informacion. No es todavia una instalacion aislada ni un despliegue
publico. El siguiente paso es una copia de PostgreSQL para pruebas aisladas.

## Iniciar

1. Abrir Docker Desktop y esperar a que el motor Linux este ejecutandose.
2. Mantener PostgreSQL de Windows encendido.
3. Desde la carpeta raiz del proyecto ejecutar:

```powershell
docker compose up -d --build
docker compose ps
```

Abrir http://localhost:18080 e iniciar sesion con una cuenta existente.
La API se accede mediante /api en esa misma direccion.
No hace falta ejecutar npm run dev.

Se utilizan las credenciales de cruz-roja-backend/.env. No se incluyen dentro
de las imagenes. DB_HOST se cambia solo dentro del contenedor a
host.docker.internal, para encontrar PostgreSQL en Windows. DB_PORT y las otras
variables conservan su valor del .env. No compartir ese archivo ni la salida
completa de docker compose config, porque puede contener secretos.

## Revisar

```powershell
docker compose logs --tail 80 backend
docker compose logs --tail 80 web
Invoke-RestMethod http://localhost:18080/api/health
```

Probar inicio de sesion, menu por permisos, inventarios, limpieza y subida y
descarga de un PDF de prueba. Reiniciar con docker compose restart y comprobar
que el documento siga disponible. El endpoint health solo confirma que Express
responde; iniciar sesion comprueba tambien la conexion con PostgreSQL.

Si el login falla por conexion, revisar que PostgreSQL acepte conexiones desde
Docker y que el firewall permita exclusivamente la red necesaria. No habilitar
acceso universal en pg_hba.conf ni publicar el puerto 5432 en internet.

## Detener

```powershell
docker compose down
```

Los PDF permanecen en cruz-roja-backend/src/uploads mediante un montaje de
carpeta. La base permanece en PostgreSQL de Windows. Los contenedores tienen
reinicio automatico cuando Docker este funcionando; Windows y Docker Desktop
tambien deben arrancar para recuperar el servicio despues de reiniciar el equipo.

## Acceso remoto pendiente

El puerto 18080 se publica solo en 127.0.0.1 para esta prueba. Todavia no existe
un enlace publico. Antes de habilitarlo, completar las correcciones de permisos,
revocacion de usuarios, respaldos y acceso HTTPS. Un tunel futuro puede apuntar
a http://localhost:18080 sin abrir PostgreSQL o la carpeta de documentos.
