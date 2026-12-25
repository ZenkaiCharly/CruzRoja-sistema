# Despliegue local con Docker Desktop

Esta instalacion sirve para probar en Windows. El enlace disponible es
http://localhost:18080. Todavia no se ha publicado acceso desde internet.

## Componentes y datos

- Nginx sirve React compilado y envia /api al backend.
- Node funciona sin usuario root y con el sistema de archivos del contenedor
  en solo lectura, salvo los temporales en /tmp.
- PostgreSQL permanece instalado en Windows. No esta dentro de Docker.
- Los documentos se guardan en Cloudflare R2 (ver DESPLIEGUE_NUBE.md).
- El unico puerto publicado por Compose es 18080 y solo en 127.0.0.1.
- Las imagenes excluyen .env, documentos, dependencias locales y archivos ZIP.
- Las credenciales se leen de cruz-roja-backend/.env al iniciar el contenedor.

## Arrancar y comprobar

Abrir Docker Desktop y mantener PostgreSQL de Windows en ejecucion.
Desde la carpeta raiz:

```powershell
docker compose config --quiet
docker compose up -d --build --wait
docker compose ps
Invoke-RestMethod http://localhost:18080/api/ready
```

ready comprueba PostgreSQL; health solo comprueba que Express responde.
Nginx espera a que el backend este saludable antes de arrancar.
Si falla la conexion, revisar las reglas de PostgreSQL para la red de Docker.
No habilitar acceso universal ni publicar el puerto 5432 en internet.

## Configuracion

Editar solamente los .env reales, sin compartirlos ni agregarlos a Git.
No se necesita ninguna plantilla .env.example.

- JWT_SECRET: al menos 32 caracteres propios y aleatorios.
- CORS_ORIGINS: origenes permitidos separados por coma, sin barra final.
- DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD: PostgreSQL de Windows.
- DB_POOL_MAX: por defecto 10 conexiones; rango admitido 1 a 50.
- JWT_EXPIRES_IN: por defecto 8h.
- LOGIN_MAX_INTENTOS: por defecto 5 por combinacion de IP y usuario.
- LOGIN_MAX_POR_IP: por defecto 30; cubre la rotacion de usuarios.
- LOGIN_BLOQUEO_MINUTOS: por defecto 15.
- TRUST_PROXY_HOPS: Compose fija 1 porque el backend solo recibe a Nginx.

Compose establece production y DB_HOST=host.docker.internal solo dentro del
contenedor. Nginx sobrescribe las cabeceras reenviadas antes de enviarlas a Node.
No aumentar los saltos confiables sin revisar la cadena real de proxies.
Los limites de solicitudes estan en memoria y se reinician con la API; esta
configuracion es para una sola instancia, no para replicas distribuidas.

Los nuevos tokens incluyen una version derivada de la credencial: al cambiar
una contrasena se invalidan los tokens anteriores. Las sesiones anteriores a
esta actualizacion deben volver a iniciar sesion. Las nuevas contrasenas deben
tener al menos 8 caracteres y no superar 72 bytes UTF-8 (limite de bcrypt).

## Antes del acceso externo

Configurar el tunel HTTPS o VPN y su identidad de acceso. Actualizar CORS_ORIGINS
con el origen elegido y recrear el backend para que relea .env:

```powershell
docker compose up -d --force-recreate backend
```

Todavia se debe configurar el nombre/enlace, comprobar autenticacion desde otra
red y verificar el origen real de clientes para los limites de solicitudes.
No se modifica el firewall ni se configura un tunel automaticamente.
Para datos reales, usar una cuenta PostgreSQL de aplicacion con privilegios
limitados: la configuracion local actual todavia utiliza el usuario postgres.

La computadora debe permanecer encendida, sin suspension, con internet y con
PostgreSQL y Docker iniciados. Comprobar el arranque despues de reiniciar Windows;
restart: unless-stopped no inicia Docker Desktop ni el servicio de PostgreSQL.

## Respaldos

El almacenamiento persistente no sustituye un respaldo. Respaldar tanto la BD
con pg_dump en formato custom como la carpeta src/uploads. Guardar copias en un
destino externo cifrado y restringido. Para una copia coherente de ambos,
pausar las escrituras de la aplicacion durante la copia. No se ha programado
un respaldo automatico ni realizado una restauracion en esta revision.

No borrar la carpeta de documentos, los datos de PostgreSQL o el disco de Docker.
Antes de cualquier limpieza de datos, comprobar el respaldo y su restauracion.
Los ZIP antiguos del proyecto se conservan como copias; no forman parte del deploy.

## Pruebas repetibles

```powershell
cd cruz-roja-backend
npm test
node src/scripts/qaCajaGris.js
npm audit --audit-level=moderate
```

En otra terminal, desde cruz-roja-frontend:

```powershell
npm run lint
npm run build
npm audit --audit-level=moderate
```

Las pruebas HTTP usan datos sinteticos y no escriben en PostgreSQL real.
No se ejecuta el script de correo durante las pruebas porque enviaria mensajes.
