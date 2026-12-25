# Frontend — Expediente Digital Cruz Roja

Aplicación web en **React + Vite** que consume el backend Node.js/Express
(`cruz-roja-backend`) para el sistema de expediente digital de personal
permanente y voluntariado.

## 1. Requisitos previos

- Node.js 22.12 o superior
- El backend (`cruz-roja-backend`) corriendo, con la base PostgreSQL ya
  configurada y al menos un usuario administrador creado (ver su propio README)

## 2. Instalación

```bash
cd cruz-roja-frontend
npm install
```

## 3. Configurar la URL del backend

Crea o editá directamente `.env`. Por defecto apunta a `http://localhost:4000/api`.
Si tu backend corre en otro puerto, dominio o computadora, editá `.env`:

```
VITE_API_URL=http://localhost:4000/api
```

## 4. Levantar en desarrollo

```bash
npm run dev
```

Abrí `http://localhost:5173`. Iniciá sesión con el usuario administrador que
creaste con `node src/scripts/crearAdmin.js` en el backend.

## 5. Compilar para producción

```bash
npm run build
```

Esto genera la carpeta `dist/` lista para servir con cualquier servidor
estático (Nginx, Apache, Vercel, Netlify, etc.). Recordá configurar la
variable `VITE_API_URL` apuntando a la URL real de tu backend en producción
**antes** de compilar (Vite incrusta las variables `VITE_*` en el build).

```bash
npm run preview   # sirve el build de dist/ localmente para probarlo
```

## 6. Qué incluye

| Módulo | Ruta | Qué hace |
|---|---|---|
| Login | `/login` | Autenticación con JWT contra el backend |
| Inicio | `/` | Dashboard con alertas: licencias/capacitaciones por vencer, cumpleaños, aniversarios, stock bajo |
| Personas | `/personas` | Listado con filtros y búsqueda, alta/edición, baja lógica |
| Expediente de persona | `/personas/:id` | Datos generales + 8 pestañas: contactos de emergencia, documentos (subida de PDF), licencias, capacitaciones, incapacidades, evaluaciones, reconocimientos, incidentes |
| Inventario | `/inventario` | Listado con filtros (categoría, stock bajo), alta/edición |
| Movimientos de inventario | `/inventario/:id` | Historial y registro de entradas/salidas |
| Usuarios | `/usuarios` | Alta de cuentas, asignación de roles, reseteo de contraseña |
| Roles | `/roles` | Alta/edición de roles + matriz de permisos por ventana (ver/crear/editar/eliminar) |
| Ventanas | `/ventanas` | Administración del menú del sistema |
| Catálogos | `/catalogos` | Gestor único para los 13 catálogos (puestos, tipos de licencia, capacitaciones, etc.) |

El menú lateral se arma **dinámicamente** según los permisos que el usuario
logueado tenga en `seguridad.roles_ventanas` — si un rol no tiene `puede_ver`
sobre una ventana, esa opción directamente no aparece.

## 7. Estructura del proyecto

```
src/
├── api/            funciones que llaman al backend (una por módulo)
├── context/        AuthContext: sesión, token, menú dinámico
├── components/      piezas reutilizables (tabla, modal, formulario genérico, etc.)
├── hooks/          useCatalogo: carga catálogos para selects
└── pages/          una carpeta por módulo (personas, inventario, usuarios...)
```

Los formularios de sub-recursos del expediente (contactos, licencias,
capacitaciones, etc.) y los catálogos usan componentes **genéricos**
(`AutoForm`, `DataTable`, `SubrecursoPanel`) configurados por objetos simples
en vez de repetir el mismo código ocho o trece veces — para agregar un campo
nuevo a un catálogo o sub-recurso alcanza con tocar su configuración, no hay
que tocar la lógica del componente.

## 8. Siguiente paso

Con el backend y el frontend corriendo en paralelo, ya tenés el sistema
completo funcionando de punta a punta contra tu base PostgreSQL real en
DBeaver. Cualquier ajuste de campos, catálogos o reglas de negocio nuevas
se reflejan primero en el schema SQL, después en el backend y por último acá.

## 9. Novedades

- **Notificaciones de "Guardado correctamente"** — todas las acciones de crear/editar/eliminar
  ahora muestran un aviso (toast) abajo a la derecha confirmando que sí funcionó.
- **Chips de alerta en Personas** — un badge "⚠ N por vencer" aparece junto al nombre
  de la persona en el listado si tiene licencias o capacitaciones por vencer en 30 días.
- **Descargar expediente en PDF** — botón en la ficha de cada persona.
- **Importar Excel** — botón en Personas para cargar varias personas de una vez
  (incluye plantilla descargable).
- **Vehículos** (`/vehiculos`) — administración de ambulancias/estación, y ahora
  Inventario permite asignar cada artículo a un vehículo puntual (además de la
  ubicación libre).
- **Reportes** (`/reportes`) — estadísticas con gráficos.
- **Auditoría** (`/auditoria`) — historial de quién hizo qué en el sistema.

Estas 3 ventanas nuevas (Vehículos, Reportes, Auditoría) requieren que hayas corrido
`sql/migracion_002_mejoras.sql` del backend — si no las ves en el menú, revisá que
tu usuario tenga el rol con permiso `puede_ver` sobre esas ventanas (el rol
Administrador ya lo tiene automáticamente después de la migración).
