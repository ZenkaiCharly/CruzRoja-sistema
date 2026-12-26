# Publicar en Vercel + Supabase + Cloudflare R2

Las claves van en los paneles de cada servicio o en los `.env`. Nunca en el chat ni en Git.

## 1. Supabase (datos)

1. Crear un proyecto y guardar la contraseña de la base.
2. Exportar la base local (usuario y nombre salen de `cruz-roja-backend/.env`):

   ```powershell
   & "C:\Program Files\PostgreSQL\17\bin\pg_dump.exe" -h localhost -U USUARIO -d BASE --no-owner --no-privileges -f cruzroja.sql
   ```

3. En Supabase, botón **Connect**, copiar los datos del **Session pooler** e importar:

   ```powershell
   & "C:\Program Files\PostgreSQL\17\bin\psql.exe" "host=HOST port=5432 dbname=postgres user=USUARIO sslmode=require" -v ON_ERROR_STOP=1 --single-transaction -f cruzroja.sql
   & "C:\Program Files\PostgreSQL\17\bin\psql.exe" "host=HOST port=5432 dbname=postgres user=USUARIO sslmode=require" -f cruz-roja-backend\sql\migracion_006_almacenamiento.sql
   ```

4. Borrar `cruzroja.sql` al terminar: tiene datos personales.
5. En **Database > Settings > SSL**, descargar el certificado (se usa en `DB_SSL_CA`).
6. No agregar los esquemas del sistema a la Data API de Supabase.

## 2. Cloudflare R2 (documentos)

1. Crear un bucket **privado**, clase Standard.
2. **Manage API tokens**: crear un token *Object Read & Write* limitado a ese bucket.
3. En el bucket, **Settings > CORS policy**:

   ```json
   [{
     "AllowedOrigins": ["https://TU-PAGINA.vercel.app", "http://localhost:5173"],
     "AllowedMethods": ["GET", "PUT"],
     "AllowedHeaders": ["content-type"],
     "MaxAgeSeconds": 3600
   }]
   ```

## 3. Vercel: backend

Proyecto nuevo con **Root Directory** `cruz-roja-backend`. Variables:

| Variable | Valor |
|---|---|
| `NODE_ENV` | `production` |
| `JWT_SECRET` | secreto nuevo de al menos 32 caracteres |
| `CORS_ORIGINS` | `https://TU-PAGINA.vercel.app` (sin barra final) |
| `TRUST_PROXY_HOPS` | `1` |
| `DB_HOST`, `DB_USER` | del **Transaction pooler** de Supabase |
| `DB_PORT` | `6543` |
| `DB_NAME` | `postgres` |
| `DB_PASSWORD` | la del proyecto |
| `DB_SSL` | `true` |
| `DB_SSL_CA` | contenido del certificado descargado |
| `DB_POOL_MAX` | `3` |
| `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET` | de Cloudflare |

Comprobar: `https://TU-API.vercel.app/api/ready` debe responder `{"ok":true}`.

## 4. Vercel: frontend

Otro proyecto con **Root Directory** `cruz-roja-frontend` y la variable
`VITE_API_URL=https://TU-API.vercel.app/api`.

## Probar antes de entregar

Iniciar sesión, subir un PDF y una foto, abrirlos, eliminarlos y revisar la barra
de espacio en Inicio.

## Respaldos y cobros

- En **Inicio**, un Administrador tiene el botón **Descargar respaldo** (Chrome o Edge en computadora).
  Guarda cada tabla en CSV y todos los documentos en la carpeta elegida, sin contraseñas.
- Ese respaldo sirve para consultar y conservar; para **restaurar** la base usar además `pg_dump`
  contra el Session pooler de Supabase. Guardar los respaldos en un lugar privado.
- Las subidas se bloquean a los **9 GB** (R2 cobra pasando 10 GB). Para cambiarlo: `R2_LIMITE_BYTES`.
- No usar ese bucket para otras cosas: el sistema solo cuenta sus propios documentos.
- Conviene activar en Cloudflare una notificación de facturación por consumo.

## Límites conocidos

- El espacio se libera al **eliminar documentos**. "Eliminar" un voluntario solo lo marca Inactivo.
- El límite de intentos de inicio de sesión se guarda en memoria: en Vercel es menos estricto.
- El servidor de Vercel usa hora UTC, no la de Costa Rica: revisar fechas cercanas a medianoche.
- El resumen semanal por correo (`enviarAlertasCorreo.js`) no se ejecuta solo en Vercel.
- La importación de Excel acepta hasta 4 MB.
- Supabase gratis no incluye respaldos automáticos y pausa el proyecto tras una semana sin uso.
- Para usar el sistema en local también hacen falta las variables `R2_*` (con un bucket de pruebas)
  y ejecutar `migracion_006_almacenamiento.sql` en la base local.

## Seguridad

- En la base, Vercel entra como `cruzroja_app` (solo leer y escribir datos). Si se agregan tablas,
  darle permisos con `GRANT` desde el usuario principal y ejecutar allí las migraciones.
- `migracion_007_seguridad.sql` es obligatoria: sin ella no se puede iniciar sesión.
- Captcha: `TURNSTILE_SECRET_KEY` (backend) y `VITE_TURNSTILE_SITE_KEY` (frontend). El widget debe
  incluir el dominio de la página.
- La sesión se cierra tras 15 minutos sin uso. Contraseñas de 12 caracteres como mínimo.
- Solo un Administrador puede asignar roles, cambiar permisos o modificar a otro Administrador.
- Si cambia la dirección del backend, actualizar `connect-src` en `cruz-roja-frontend/vercel.json`.
