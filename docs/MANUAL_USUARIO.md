# Sistema Cruz Roja

Manual de instalación y uso paso a paso. Edición actualizada del 8 de noviembre de 2026.

Pensado para personal administrativo y operativo sin conocimientos de programación.

Las imágenes son ilustraciones orientativas basadas en las pantallas del código revisado. No son capturas reales. Los ejemplos son ficticios y no contienen datos personales ni contraseñas.

---page---
# Antes de empezar

## Elija por dónde comenzar
1. **¿Ya está instalado?** Vaya a «Encender, detener y actualizar» y después a «Ingresar y usar el menú».
2. **¿Es una computadora nueva?** Siga la instalación en orden. La preparación de la base de datos y las credenciales necesita acompañamiento del encargado técnico.
3. **¿Solo quiere aprender un módulo?** Use el índice o los marcadores del PDF para llegar directamente a su capítulo.

## Tres cosas que debe saber
- **Docker no guarda todo por sí solo.** En esta versión ejecuta la página y el servidor; PostgreSQL permanece instalado en Windows.
- **DBeaver no es la base de datos.** Es una herramienta para verla y administrarla. Puede cerrarse; PostgreSQL sí debe seguir encendido.
- **localhost significa «esta computadora».** El enlace de esta instalación no permite entrar desde otra casa ni desde un teléfono diferente.

## Reglas para todos los formularios
1. Entre al módulo desde el menú lateral.
2. Presione el botón para crear o agregar. Complete los campos marcados con **asterisco (*)**.
3. Revise lo escrito y presione **Guardar**, **Importar** o **Subir documento**, según la pantalla.
4. Espere el mensaje de confirmación. No haga clic muchas veces mientras dice «Guardando».
5. Verifique que el registro aparezca. **Cancelar** cierra sin guardar los cambios del formulario.

**Importante:** ver un botón no garantiza autorización. El servidor puede rechazar la operación si su rol no tiene permiso. Solicite el permiso al administrador; no intente modificar enlaces para evitarlo.

---page---
# Preparar la computadora

**Quién lo hace:** encargado de instalación, con apoyo técnico si el equipo es institucional.

[[fig:arquitectura]]

1. Use una computadora Windows compatible con la versión vigente de Docker Desktop, con al menos **8 GB de RAM**, espacio libre e internet para la instalación. Confirme los requisitos actuales en el enlace oficial de Docker al final del manual.
2. Instale las actualizaciones de Windows que autorice la institución. El encargado debe comprobar que la virtualización esté habilitada; no cambie el BIOS sin acompañamiento.
3. Tenga un navegador actualizado, como Edge, Chrome o Firefox.
4. Solicite la carpeta completa del sistema. Debe incluir **compose.yaml**, **cruz-roja-backend** y **cruz-roja-frontend**. No ejecute los comandos dentro de un archivo ZIP: primero extráigalo.
5. Para una computadora nueva, solicite también una copia autorizada de la base de datos y la carpeta de documentos **cruz-roja-backend/src/uploads**. Una carpeta con solo el código no contiene los registros de PostgreSQL.
6. El encargado técnico preparará el archivo real **cruz-roja-backend/.env** por un canal privado. No publique ese archivo ni lo mande junto al manual.

**Resultado esperado:** el proyecto está extraído en una carpeta estable, por ejemplo **C:\CruzRoja sistema**, y están disponibles los datos y la configuración necesarios.

**No hace falta instalar Node, npm o Vite para este procedimiento:** las imágenes Docker preparan las dependencias de la aplicación. PostgreSQL de Windows es una instalación separada.

---page---
# Instalar Docker Desktop

**Se hace una vez.** Si Docker ya funciona con contenedores Linux, pase al capítulo siguiente. Las palabras de los botones pueden cambiar con la versión.

1. Guarde sus documentos abiertos. Busque **PowerShell** en Inicio, haga clic derecho y elija **Ejecutar como administrador**. Solicite autorización si el equipo es institucional.
2. Si WSL no está instalado, escriba el siguiente comando, presione Enter y espere. WSL es el componente que permite ejecutar Linux dentro de Windows.

```powershell
wsl --install
```

3. Reinicie Windows cuando termine. Si Ubuntu solicita un usuario y una contraseña, créelos de forma privada; **no son las credenciales de Cruz Roja**. Si WSL ya existía y Docker pide actualizarlo, el encargado puede ejecutar **wsl --update** y volver a reiniciar.
4. Abra la página oficial: https://docs.docker.com/desktop/setup/install/windows-install/
5. Descargue Docker Desktop para la arquitectura de su equipo. Si no sabe si es Intel/AMD o ARM, pida ayuda antes de descargar.
6. Abra el instalador y siga sus indicaciones. Use **WSL 2** cuando ofrezca esa opción. Revise con la institución las condiciones de licencia; este manual no determina si su uso institucional requiere una suscripción.
7. Reinicie si el instalador lo solicita. Abra **Docker Desktop** desde Inicio y espere hasta que el motor indique que está funcionando, normalmente **Engine running**.
8. Confirme que se usan **contenedores Linux**, no Windows. El proyecto utiliza imágenes Linux.

[[fig:instalacion]]

**Si falla:** no desactive el antivirus ni el firewall. Envíe al encargado el mensaje exacto sobre WSL o virtualización.

---page---
# Preparar PostgreSQL y recuperar la base

**Con apoyo técnico.** No cree una base vacía para reemplazar una que ya contiene información.

## Si la base ya funciona en esta computadora
1. Abra **Servicios** desde Inicio de Windows.
2. Busque el servicio cuyo nombre comienza por **postgresql**. El nombre y la versión pueden variar.
3. Confirme que diga **En ejecución**. Si está detenido, el encargado debe iniciarlo con los permisos correspondientes.
4. No necesita dejar DBeaver o pgAdmin abiertos para que la página funcione.

## Si es una computadora nueva
1. Desde https://www.postgresql.org/download/windows/ obtenga el instalador oficial enlazado. Instale una versión estable compatible con la base de origen, preferiblemente la misma versión principal. Incluya **PostgreSQL Server** y **pgAdmin**.
2. Anote en un lugar seguro el puerto, la contraseña administrativa y la versión. El puerto configurado actualmente en el proyecto es **5432**; no lo cambie sin actualizar la configuración técnica.
3. Abra pgAdmin y conecte al servidor local con las credenciales definidas en la instalación.
4. Expanda **Databases / Bases de datos**. Haga clic derecho y elija **Create > Database / Crear > Base de datos**. Use el nombre acordado con el encargado; la instalación revisada usa **DBCruzRoja**.
5. Si recibió un respaldo en formato **Custom (.backup)**, haga clic derecho sobre la base nueva y vacía, elija **Restore / Restaurar**, seleccione el archivo y ejecute la restauración. Espere la confirmación y revise el registro de errores.
6. Si el respaldo es un **.sql de texto**, el encargado debe importarlo con la herramienta apropiada. No cambie su extensión a .backup: son formatos diferentes.
7. Copie también los documentos a **cruz-roja-backend/src/uploads** manteniendo sus nombres. La base guarda referencias; el respaldo de PostgreSQL no incluye esos PDF externos.

**Resultado esperado:** la base tiene sus tablas y registros. Si aparece un error de propietario o rol faltante al restaurar, deténgase y pida al técnico adaptar los roles; no ignore una restauración incompleta.

---page---
# Completar la base y la configuración

**Responsable:** encargado técnico. El personal de uso diario no debe inventar valores ni ejecutar SQL por su cuenta.

## Si la base está atrasada o todavía no tiene tablas
1. Haga un respaldo antes de actualizar una base existente.
2. Si no hay tablas, obtenga el archivo completo **schema_cruz_roja_postgresql.sql** del responsable del proyecto y ejecútelo primero en la base correcta. **Ese esquema base no está incluido en la carpeta sql revisada.** Sin él, la migración no crea el sistema desde cero.
3. En DBeaver o pgAdmin, confirme el nombre de la conexión y de la base antes de abrir un script.
4. Abra **cruz-roja-backend/sql/migracion_005_actualizacion_acumulativa.sql** y ejecute el archivo completo. Esta actualización acumulativa agrega los cambios recientes, incluidas las ventanas y limpieza. No es necesario aplicar además las migraciones 002, 003 y 004 como alternativa a esta actualización.
5. Compruebe que terminó sin errores. Si falla, no continúe con instrucciones sueltas ni borre tablas para «hacer espacio».

## Configurar la aplicación sin revelar secretos
1. Edite únicamente el archivo real **cruz-roja-backend/.env**. No se requieren archivos .env.example.
2. Configure **DB_PORT, DB_NAME, DB_USER y DB_PASSWORD** para la base preparada. Use un usuario de aplicación con privilegios limitados antes de exponer el sistema a otras redes.
3. Configure **JWT_SECRET** con una clave aleatoria propia de al menos 32 caracteres. Nunca la escriba en el manual ni en capturas.
4. Incluya en **CORS_ORIGINS** los orígenes locales usados, como **http://localhost:18080** y **http://127.0.0.1:18080**, separados por coma y sin barra final.
5. Docker ya establece **DB_HOST=host.docker.internal**, el puerto interno 4000 y el modo de producción. No cambie esos valores del archivo compose para resolver un error de contraseña.
6. El encargado debe permitir la conexión de Docker a PostgreSQL solo desde la red necesaria. No abra 5432 a internet ni autorice todas las direcciones.
7. Solicite una cuenta de acceso habilitada. Si se restauró una base, se conservan sus cuentas; no hay una contraseña universal. En una base vacía, el técnico debe crear el primer administrador usando el procedimiento del proyecto **crearAdmin.js**, después de crear las tablas y ventanas. La contraseña se elige y entrega en privado.

**Resultado esperado:** base actualizada, configuración privada y cuenta válida. Si falta alguno de estos elementos, Docker por sí solo no lo crea automáticamente.

---page---
# Levantar el sistema por primera vez

1. Abra Docker Desktop y espere a que el motor esté listo.
2. Confirme que PostgreSQL de Windows esté en ejecución.
3. Abra la carpeta del proyecto en el Explorador de archivos. Debe ver **compose.yaml** y las dos carpetas de la aplicación.
4. Haga clic en la barra de dirección del Explorador, escriba **powershell** y presione Enter. Se abrirá la consola en esa carpeta. Para estos comandos no necesita abrirla como administrador si Docker ya funciona.
5. Pegue el siguiente comando y presione Enter. Si no muestra nada y regresa la línea para escribir, la configuración pasó la validación.

```powershell
docker compose config --quiet
```

6. Ejecute el comando siguiente. La primera vez descarga imágenes y construye el sistema; necesita internet y puede tardar varios minutos. No cierre la ventana mientras trabaja.

```powershell
docker compose up -d --build --wait
```

7. Cuando termine, revise el estado:

```powershell
docker compose ps
```

8. Deben aparecer **backend** y **web** en ejecución; backend debe estar **healthy**. Si dice **unhealthy**, siga «Resolver problemas» antes de insistir con el usuario y la contraseña.
9. Abra el navegador y escriba en la barra de dirección **http://localhost:18080**. Debe aparecer la pantalla de ingreso de Cruz Roja.
10. Inicie sesión con su cuenta. Después de completar la instalación puede cerrar PowerShell; no debe salir de Docker Desktop ni detener PostgreSQL.

**No ejecute npm run dev.** Docker ya sirve la página y la API. La dirección del frontend no es el puerto interno 4000.

---page---
# Encender, detener y actualizar

## Al comenzar el día
1. Encienda la computadora. Abra Docker Desktop y espere a que termine de iniciar.
2. Confirme que PostgreSQL esté en ejecución.
3. Si el sistema no arrancó solo, abra PowerShell desde la carpeta que contiene compose.yaml y ejecute:

```powershell
docker compose up -d --wait
```

4. Entre a **http://localhost:18080**, inicie sesión y revise los pendientes en Inicio.

## Al finalizar el trabajo
1. Guarde los formularios abiertos y confirme los mensajes de éxito.
2. Presione **Cerrar sesion** en el menú lateral. Cerrar únicamente la pestaña no equivale a cerrar la sesión.
3. Si debe detener el sistema local, ejecute desde la carpeta del proyecto:

```powershell
docker compose stop
```

4. Luego apague Windows normalmente. No use el botón de apagado forzado salvo emergencia.

## Cuando el encargado entregue una actualización
1. Coordine una pausa de trabajo y respalde la base y los PDF antes de reemplazar archivos.
2. El encargado debe conservar el .env privado y uploads, aplicar los cambios de base que correspondan y actualizar el código.
3. Ejecute **docker compose up -d --build --wait** y compruebe inicio de sesión y módulos. Si solo cambió .env, el técnico puede recrear backend con **docker compose up -d --force-recreate backend**.

**Los datos guardados no se borran al cerrar el navegador, detener contenedores o apagar normalmente el equipo.** Permanecen en PostgreSQL y en uploads. Esto no protege contra daño del disco, borrado accidental o un corte de energía; necesita respaldos.

**Para acceso continuo:** la computadora debe permanecer encendida, sin suspensión, con Docker y PostgreSQL funcionando. El reinicio automático de contenedores no inicia por sí solo Docker Desktop ni Windows.

---page---
# Ingresar y usar el menú

[[fig:acceso]]

1. Abra **http://localhost:18080** en el equipo donde se instaló el sistema.
2. En **Usuario**, escriba el nombre de su cuenta del sistema. No necesariamente es su correo de Outlook o Brevo.
3. En **Contraseña**, escriba la clave entregada por el administrador y presione **Ingresar**.
4. Al entrar verá **Inicio** y el menú a la izquierda. Seleccione el nombre del módulo que necesita.
5. Para dar más espacio a las tablas, presione el botón de **Ocultar navegacion** o el botón de menú de tres líneas. Para recuperarlo, presione **Mostrar navegacion**. Si solo ve iconos, pase el cursor para ver sus nombres.
6. En pantallas pequeñas el menú puede tapar parte del contenido: ciérrelo después de elegir el módulo. En tablas anchas, use el desplazamiento horizontal; no interprete una columna oculta como un dato perdido.
7. Antes de alejarse del equipo, use **Cerrar sesion**, en la parte inferior del menú. Bloquee también Windows si deja el equipo encendido.

## Si no puede entrar
- Confirme mayúsculas, idioma del teclado y que no haya espacios al copiar el usuario.
- No pruebe muchas contraseñas. De forma predeterminada, cinco intentos fallidos por usuario y dirección pueden bloquear temporalmente el ingreso durante quince minutos; el encargado puede haber cambiado esos límites.
- Si olvidó la clave, solicite al administrador **Restablecer clave**. La pantalla actual no tiene recuperación por correo.
- Una sesión vencida, una cuenta desactivada o un cambio de contraseña puede exigir ingresar nuevamente. Los cambios sin guardar no se recuperan automáticamente.

**¿Falta un módulo?** Abra primero el menú. Si sigue sin aparecer, el administrador debe revisar que su cuenta, rol y ventana estén activos y que exista permiso **Ver**. Después cierre e inicie sesión para recargar el menú.

---page---
# Inicio y alertas

**Para qué sirve:** identificar pendientes de personal e inventario antes de iniciar el trabajo. Lo visible depende de sus permisos.

[[fig:inicio]]

1. Seleccione **Inicio** en el menú.
2. Revise **Licencias por vencer** y **Capacitaciones por vencer**. Confirme a qué persona y documento corresponde cada fecha.
3. Si aparece **Ver expedientes**, presiónelo. En Personas, busque a la persona y abra **Ver expediente** para revisar la información completa.
4. Revise **Cumpleaños del mes** y **Aniversarios del mes** para la coordinación institucional autorizada. No comparta estas listas fuera de la organización.
5. Revise **Inventario con stock bajo** y entre a Inventario para confirmar el artículo, su cantidad y su mínimo.
6. Coordine la renovación, revisión o reposición. Una alerta no cambia los datos por sí misma: debe registrar el movimiento o el documento que corresponda.

## Cómo interpretar los avisos
- **Sin pendientes por ahora:** esa lista no devolvió pendientes; no significa que ya se realizó una inspección física de todos los artículos o documentos.
- **Un número junto al título:** cantidad de elementos del resumen. Cada lista muestra hasta cinco detalles; consulte el módulo completo para revisar más información.
- **Sin alertas disponibles:** la cuenta no tiene habilitados los módulos de alertas. El administrador puede revisar los permisos.
- **Stock:** significa existencias, es decir, la cantidad disponible del artículo. «Bajo» incluye una cantidad igual o inferior al mínimo configurado.

**El correo es otro proceso.** Ver una alerta aquí no significa que ya se envió una notificación por correo ni que se avisó automáticamente a la persona del expediente.

---page---
# Personas y registro de expedientes

[[fig:personas]]

## Crear una persona
1. Entre a **Personas** y presione **+ Nueva persona**.
2. Seleccione **Tipo de persona** y **Estado**. Use el tipo real: **Permanente** o **Voluntario**.
3. Complete los obligatorios: **Código interno**, **Cédula**, **Nombre**, **Primer apellido**, **Fecha de nacimiento** y **Fecha de ingreso**. El código de personas todavía es obligatorio; no se debe confundir con el código opcional del inventario.
4. Si es **Permanente**, seleccione **Puesto**. Si corresponde, escriba el **Mes de vacaciones** como número del 1 al 12.
5. Si es **Voluntario**, seleccione **Sección de voluntariado**. Cambiar el tipo elimina del envío los datos de puesto o sección que ya no apliquen; revise antes de guardar.
6. Complete, cuando corresponda, segundo apellido, dirección, teléfonos, correos, escolaridad, ocupación y fecha de salida. Marque el permiso para manejar vehículos de emergencia solo si está autorizado y respaldado.
7. Revise contra los documentos originales y presione **Guardar**. Debe aparecer «Persona creada correctamente» y la fila del expediente.

## Buscar, corregir o dar de baja
1. Escriba parte del nombre, primer apellido, cédula o código en la búsqueda. Puede combinar **Todos los tipos** y **Todos los estados** con opciones específicas.
2. Para quitar el filtro, borre el texto y vuelva a **Todos**. Un filtro puede ocultar un registro sin borrarlo.
3. Use **Editar** para corregir los datos generales; revise y guarde.
4. Use **Ver expediente** para documentos e historial.
5. Use **Desactivar** solo al confirmar la baja. La persona queda Inactiva y se conserva su historial; la baja puede registrar la fecha de salida. Si necesita reactivarla, el administrador debe revisar Estado y fecha de salida mediante Editar.

**Alcance actual:** el formulario revisado tiene un campo «Cédula» de escritura manual. No ofrece selector de pasaporte/DIMEX ni autocompletado de nombre desde una API. No dependa de esas funciones para completar un registro.

---page---
# Importar personas desde Excel

**Esta opción crea personas nuevas; no actualiza las existentes.** Haga primero una prueba pequeña en una base de pruebas autorizada.

1. Entre a **Personas > Importar Excel**.
2. Presione **Descargar plantilla (.xlsx)** y abra el archivo en Excel o una herramienta compatible.
3. Mantenga la primera fila de encabezados y **el orden de las columnas**. Trabaje en la primera hoja.
4. Reemplace o elimine la fila de ejemplo antes de agregar sus datos reales. No copie personas ficticias al sistema.
5. Complete una persona por fila. Use el texto exacto del catálogo para el tipo, el puesto de permanentes o la sección de voluntarios. No escriba el número interno del catálogo.
6. Use fechas con formato **AAAA-MM-DD**, por ejemplo **2026-10-29**. Mantenga cédula, código y teléfono como texto para evitar perder ceros o introducir notación científica.
7. Guarde como **.xlsx**. No sirve cambiar el nombre de un .xls, .csv o PDF para que termine en .xlsx. El límite es **5 MB**; prepare lotes de hasta **1.000 personas**.
8. Vuelva a la ventana de importación, seleccione el archivo y presione **Importar**. Espere el resultado.
9. Revise la cantidad de personas creadas y la lista de errores por fila. Las filas válidas se guardan aunque otras fallen.
10. Corrija solo las filas rechazadas y súbalas en otro archivo con los mismos encabezados. No reimporte todo el lote exitoso: puede generar errores por códigos o cédulas repetidos.
11. Cierre la ventana y busque varias personas importadas para verificar nombres, fechas, tipo y puesto o sección.

## Orden de las doce columnas
1. tipo_persona; 2. codigo; 3. cedula; 4. nombre; 5. apellido1; 6. apellido2.

7. fecha_nacimiento; 8. telefono_principal; 9. correo_personal; 10. fecha_ingreso; 11. puesto; 12. seccion_voluntariado.

**Obligatorios:** tipo, código, cédula, nombre, primer apellido, nacimiento, ingreso y puesto o sección según el tipo. Los registros importados reciben el estado **Activo**. Para los demás datos generales, utilice después **Editar** en Personas.

**Si el resultado menciona que el código o la cédula ya existen:** busque primero el expediente. No cambie la identificación real para forzar una importación duplicada.

---page---
# Expediente y contactos de emergencia

1. Entre a **Personas**, busque a la persona y presione **Ver expediente**.
2. Verifique el nombre, código y cédula del encabezado antes de agregar información. Cada pestaña pertenece únicamente a esa persona.
3. Use las ocho pestañas: **Contactos de emergencia, Documentos, Licencias de conducir, Capacitaciones, Incapacidades, Evaluaciones, Reconocimientos e Incidentes**. Si no caben, desplace la barra de pestañas horizontalmente.

[[fig:expediente]]

## Agregar un contacto de emergencia
1. Abra **Contactos de emergencia**.
2. Presione **+ Agregar contacto**.
3. Complete **Nombre completo**, **Parentesco** y **Teléfono**. Los tres son obligatorios.
4. Confirme con la persona que el contacto sigue vigente y que el teléfono es correcto.
5. Presione **Guardar** y compruebe que aparezca en la tabla.
6. Para retirar un contacto incorrecto, use **Eliminar** y confirme solo después de revisar la fila. La pantalla actual no ofrece Editar para este subregistro; el cambio requiere retirar y registrar el dato correcto si está autorizado.

## Descargar el expediente
1. En la parte superior, presione **Descargar expediente (PDF)**.
2. Espere mientras dice **Generando** y revise la carpeta Descargas o el aviso del navegador.
3. Abra el PDF y confirme que corresponde a la persona solicitada.
4. Guárdelo únicamente en una ubicación institucional autorizada. El expediente descargado no es un respaldo de toda la aplicación ni garantiza incluir como páginas todos los archivos adjuntos.

**Privacidad:** un expediente puede contener datos laborales, de salud y disciplinarios. No lo envíe a cuentas personales ni a grupos abiertos.

---page---
# Documentos PDF del expediente

1. Abra **Personas > Ver expediente** y confirme la identidad.
2. Seleccione **Documentos** y presione **+ Subir documento**.
3. En **Tipo de documento**, elija el tipo correcto, por ejemplo la identificación o un comprobante según los catálogos disponibles.
4. En **Archivo PDF**, presione el selector, busque el documento en su computadora y ábralo.
5. Si desea, escriba una **Nota** breve que ayude a identificarlo sin incluir información sensible innecesaria.
6. Presione **Subir documento** y espere «Documento subido correctamente».
7. Confirme el nombre del archivo en la tabla. Haga clic sobre él para abrir o descargar el PDF con su sesión autorizada.

## Preparar un archivo válido
- Debe ser un **PDF real**, con un máximo de **10 MB por archivo**. Renombrar una foto de .jpg a .pdf no la convierte.
- Si tiene una foto o un documento de Word, use su función de **Exportar / Guardar como PDF**. Abra el resultado antes de subirlo.
- Si el archivo es grande, solicite una copia más ligera usando una herramienta institucional. No suba identificaciones o incapacidades a páginas públicas para comprimirlas.
- Use nombres descriptivos y evite poner la cédula completa u otros datos delicados en el nombre del archivo.

## Eliminar o reemplazar
1. Identifique con cuidado el archivo que debe retirar.
2. Si es un reemplazo, confirme primero cuál es la versión correcta y la política de conservación.
3. Presione **Eliminar** y confirme solo si está autorizado. No hay papelera de documentos en esta pantalla; no dé por hecho que se puede deshacer.
4. Suba la versión correcta y ábrala para comprobarla.

**La carpeta uploads no es un enlace público.** No comparta rutas internas; utilice la descarga autenticada del sistema. Los PDF de licencias, capacitaciones e incapacidades también se pueden adjuntar desde sus propias pestañas.

---page---
# Licencias de conducir y capacitaciones

## Registrar una licencia de conducir
1. Abra el expediente correcto y seleccione **Licencias de conducir**.
2. Presione **+ Agregar licencia**.
3. Seleccione **Tipo de licencia** y complete **Número de licencia**, **Fecha de emisión** y **Fecha de vencimiento** según el documento.
4. Si tiene una copia, adjunte un PDF válido en **Copia de la licencia en PDF (opcional)**. Sigue aplicando el límite de 10 MB.
5. Presione **Guardar**. Revise las fechas y el tipo en la tabla.
6. Si adjuntó un documento, use **Ver PDF** para verificarlo. Si aparece **Sin PDF**, no hay un adjunto vinculado a esa fila.
7. Cuando corresponda una renovación, registre los datos nuevos y siga la política institucional para conservar o retirar los anteriores. No elimine un registro vigente por equivocación.

**Aviso de vencimiento:** una fecha cercana puede resaltarse. Confirme siempre la fecha exacta; el color no es una certificación de vigencia. Revise también los documentos ya vencidos.

## Registrar una capacitación realizada
1. En el expediente, seleccione **Capacitaciones**.
2. Presione **+ Agregar capacitación**.
3. Elija la **Capacitación** del catálogo. Si no existe, pida al administrador crearla antes; no seleccione una parecida que no corresponda.
4. Complete **Fecha realizada** y, si la conoce, la **Institución que impartió**.
5. Adjunte opcionalmente el **Título / certificado en PDF** y presione **Guardar**.
6. Revise el curso, la fecha y la columna **Vence**. La recertificación y la vigencia en meses se configuran en el catálogo de capacitaciones; el formulario de la persona no solicita una fecha de vencimiento manual.
7. Abra el certificado con **Ver PDF** y compruebe que corresponde al curso y a la persona.

**Correcciones:** estas dos pestañas tienen Agregar y Eliminar, pero no Editar en la pantalla actual. Antes de retirar datos, coordine cómo conservar el historial. Eliminar una fila y eliminar un archivo de Documentos no deben asumirse como la misma operación.

---page---
# Incapacidades y evaluaciones

## Registrar una incapacidad
1. Entre a **Personas > Ver expediente > Incapacidades**.
2. Confirme nuevamente el nombre de la persona.
3. Presione **+ Agregar incapacidad**.
4. Complete **Fecha de inicio** y **Fecha de fin** según el comprobante. Revise que el periodo sea coherente.
5. En **Motivo**, registre únicamente lo necesario para la gestión autorizada. No agregue diagnósticos ni detalles médicos si no son indispensables.
6. Si corresponde, adjunte el comprobante en **Documento de incapacidad en PDF (opcional)**.
7. Presione **Guardar**. Revise el inicio, el fin y, cuando exista, el enlace **Ver PDF**.

**Control de acceso:** solo las personas autorizadas deben consultar o descargar estos datos. La pestaña actual no tiene botones Editar ni Eliminar; solicite al responsable un procedimiento controlado si detecta un error.

## Registrar una evaluación
1. Abra **Evaluaciones** en el expediente.
2. Presione **+ Agregar evaluación**.
3. Complete la **Fecha de evaluación**.
4. Si usa una calificación, ingrese el **Puntaje (0-100)** según la metodología aprobada. Respete ese rango aunque el navegador permita escribir otra cifra.
5. En **Comentarios**, describa los resultados de forma objetiva, respetuosa y verificable.
6. Presione **Guardar** y compruebe la fecha, el puntaje y los comentarios en la tabla.

**Evite duplicados:** revise si ya existe una evaluación de la misma fecha antes de agregar otra. Esta pestaña tampoco ofrece corrección ni borrado desde la pantalla; notifique los errores al encargado.

**Consejo común:** agregar un registro no firma ni aprueba un documento. Las aprobaciones institucionales deben seguir el procedimiento correspondiente fuera de esta pantalla cuando no exista un flujo específico.

---page---
# Reconocimientos e incidentes

## Registrar un reconocimiento
1. Abra **Personas > Ver expediente > Reconocimientos**.
2. Presione **+ Agregar reconocimiento**.
3. Seleccione **Tipo de reconocimiento**. Si falta la opción correcta, solicítela en Catálogos al administrador.
4. Complete la **Fecha** y una **Descripción** clara del mérito o reconocimiento otorgado.
5. Revise que exista el respaldo o aprobación institucional antes de incorporarlo al expediente.
6. Presione **Guardar** y confirme que la fila aparece con el tipo, la descripción y la fecha correctos.

## Registrar un incidente
1. Abra **Incidentes** en el expediente de la persona correcta.
2. Presione **+ Agregar incidente**.
3. Seleccione **Tipo de incidente** y complete **Fecha**.
4. Escriba una **Descripción** objetiva de los hechos. No presente suposiciones como hechos probados ni incluya datos de terceros innecesarios.
5. En **Resolución**, registre únicamente la decisión o el seguimiento confirmado. Si todavía no existe, no invente una conclusión.
6. Revise la información y presione **Guardar**.
7. Verifique el tipo, fecha, descripción y resolución de la fila guardada.

**Atención:** Reconocimientos e Incidentes no ofrecen Editar ni Eliminar en la pantalla revisada. Si un dato o una resolución debe corregirse después, avise al responsable para que lo gestione con trazabilidad. No agregue filas contradictorias para aparentar una corrección.

**Diferencia importante:** los **Incidentes del expediente** pertenecen a una persona. Un **Incidente en Reportes de limpieza** documenta un problema de un lugar o tarea; no sustituye un registro disciplinario ni implica responsabilidad de una persona.

**Antes de cerrar un expediente:** compruebe sus ocho pestañas, la calidad de los PDF y la exactitud de los datos. No es necesario que todas tengan registros cuando no aplica, pero sí revisar cuáles corresponden.

---page---
# Inventario general

**Uso:** equipo, uniformes y otros artículos asignados a unidades o a la estación. Los insumos de aseo tienen su propia ventana.

[[fig:inventario]]

## Registrar un artículo
1. Entre a **Inventario** y presione **+ Nuevo artículo**.
2. Seleccione la **Categoría** y escriba el **Nombre del artículo**. Ambos son obligatorios.
3. Seleccione el **Proveedor** y el **Vehículo / Estación asignado** si corresponden. Si falta la unidad, créela primero en Vehículos.
4. El **Código es opcional**. Si la institución no usa códigos para ese artículo, déjelo vacío; no invente uno solo para completar la pantalla.
5. Agregue **Descripción**, **Unidad de medida**, **Ubicación / detalle libre** y **Stock mínimo**. El mínimo es el punto para avisar que se necesita reposición, no la cantidad inicial.
6. Use una unidad consistente, por ejemplo «caja» o «unidad». No registre cajas en una entrada y piezas en otra sin una conversión acordada.
7. Presione **Guardar** y confirme el artículo en la lista.
8. Para registrar lo que ya hay físicamente, entre a **Movimientos** y agregue una **Entrada** con esa cantidad. El formulario de alta no pide stock inicial.

## Consultar y mantener
1. Busque por nombre o código. Use los filtros de categoría y vehículo/estación cuando lo necesite.
2. Marque **Solo stock bajo** para ver cantidades iguales o inferiores al mínimo. Quite los filtros para volver al listado completo.
3. Use **Editar** para cambiar los datos descriptivos, el mínimo o la asignación. La cantidad disponible se gestiona con movimientos, no desde este formulario.
4. Use **Desactivar** para dar de baja el artículo tras la revisión autorizada. Conserva el registro; la pantalla actual puede seguir listándolo. No lo interprete como eliminación física ni como ajuste de existencias.

**No confunda:** «Artículos» normalmente cuenta registros diferentes, no la suma de todas sus unidades. Tres artículos pueden representar cientos de unidades físicas.

---page---
# Entradas y salidas de inventario

1. En **Inventario**, localice el artículo y presione **Movimientos**.
2. Verifique el nombre del encabezado y el **Stock actual**. Confirme la cantidad física antes de registrar cambios.
3. Presione **+ Registrar movimiento**.
4. Elija **Entrada** si se reciben unidades o **Salida** si se consumen o entregan. Use esos tipos para la operación normal; otros nombres de catálogo no garantizan el mismo cálculo.
5. Ingrese una **Cantidad** mayor que cero, siempre positiva y en la unidad del artículo. Para una Salida no escriba un número negativo.
6. Escriba en **Motivo** una explicación breve, por ejemplo «Recepción de compra autorizada» o «Entrega para turno». Evite datos personales innecesarios.
7. Revise tipo y cantidad. Presione **Guardar** una sola vez.
8. Confirme la nueva fila con fecha, tipo, cantidad y motivo. Compruebe que cambió **Stock actual** según lo esperado.

[[fig:movimientos]]

## Ejemplo de conteo
- Hay **10 cajas**. Registra **Entrada: 5**. El resultado esperado es **15 cajas**.
- Después registra **Salida: 3**. El resultado esperado es **12 cajas**.
- Si el mínimo es **12**, ya se considera en el punto de reposición porque la alerta compara «igual o menor».

**Si se equivoca:** no siga agregando movimientos al azar. La pantalla actual no ofrece Editar ni Eliminar movimientos. Informe al encargado, quien debe verificar el historial y autorizar el movimiento compensatorio correcto, con un motivo claro.

**Si aparece un error o el resultado no cambia:** no vuelva a presionar Guardar sin revisar el historial. Podría duplicar una operación. Solicite revisión del tipo de movimiento y de las reglas de base de datos.

**Cambiar de vehículo:** Editar la asignación del artículo no crea por sí solo un historial de traslado ni divide la cantidad entre dos unidades. Coordine ese proceso con el responsable de inventario.

---page---
# Vehículos y estación

[[fig:vehiculos]]

1. Entre a **Vehículos** y presione **+ Nuevo vehículo**.
2. Complete **Código**, por ejemplo un código institucional de ambulancia. En este módulo el código sí es obligatorio.
3. Elija **Tipo**: **Ambulancia**, **Estación** u **Otro**.
4. Complete el **Nombre**, también obligatorio. Use una descripción que el personal identifique fácilmente.
5. Para una unidad móvil, agregue **Placa, Marca, Modelo y Año** cuando los conozca. No invente una placa para registrar una estación.
6. Presione **Guardar**. Confirme el código, tipo, nombre y estado del registro.
7. Vuelva a **Inventario** y seleccione esa unidad al crear o editar los artículos que le pertenecen.

## Actualizar o desactivar
1. Use **Editar** para corregir los datos de identificación y presione Guardar.
2. Consulte **Artículos asignados** como referencia del número de registros vinculados; no equivale a la cantidad total de piezas.
3. Use **Desactivar** solamente cuando la unidad deje de usarse y confirme el aviso.
4. La desactivación no borra el inventario ya asignado. Revise si se debe reasignar a otra unidad y conserve la evidencia de ese proceso.

**Este módulo no es un control de mantenimiento vehicular.** La pantalla revisada no incluye kilometraje, combustible, mantenimientos, inspecciones ni agenda de reparaciones. No dé por registrados esos procesos solo por tener creada la ambulancia.

**Orden recomendado para empezar:** cree primero las unidades y la estación; luego registre los artículos y sus entradas iniciales. Así evitará artículos sin asignación por falta de opciones.

---page---
# Inventario de limpieza

**Uso:** cloro, bolsas, desinfectante y otros insumos de aseo. No solicita código.

[[fig:limpieza-inventario]]

## Registrar y consultar un insumo
1. Entre a **Inventario de limpieza** y presione **+ Nuevo insumo**.
2. Complete **Nombre del artículo**, **Cantidad actual** y **Lugar donde se guarda**. Son obligatorios.
3. Escriba la **Unidad de medida**, por ejemplo litro, bolsa o unidad.
4. Indique la **Cantidad mínima** para avisar cuándo reponer y agregue **Descripción / uso** si es útil.
5. Presione **Guardar**. Verifique cantidad, unidad y lugar.
6. Use la búsqueda por insumo o descripción y el campo **Filtrar por lugar** para localizarlo.
7. Marque **Solo bajo mínimo** para revisar reposiciones; incluye cantidades iguales al mínimo. Borre filtros y quite la casilla para ver de nuevo todos los insumos activos.

## Actualizar cuando se consume o repone
1. Localice el insumo y presione **Editar**.
2. En **Cantidad actual**, escriba el saldo final real, no la cantidad consumida o comprada.
3. Ejemplo: había 8 litros y se usaron 2. Escriba **6**, no 2 ni -2.
4. Si después se compran 5 litros, escriba el nuevo saldo **11**. Confirme con el conteo físico.
5. Presione Guardar y compruebe el nuevo saldo.

**Diferencia con Inventario general:** esta ventana modifica la cantidad directamente y no tiene una pantalla de movimientos de entrada/salida. No asuma que conserva un detalle de cada consumo.

**Indicadores:** Insumos activos, Bajo mínimo y Lugares con inventario se calculan con la lista mostrada; pueden cambiar al aplicar filtros. Use **Desactivar** para retirar un insumo del inventario activo, previa autorización.

---page---
# Limpieza y asignaciones semanales

**Pantalla:** **Reportes de limpieza**. Incluye indicadores y dos vistas: **Asignaciones** y **Reportes y avisos**.

[[fig:limpieza-reportes]]

1. Entre a **Reportes de limpieza** y seleccione la fecha en **Semana**. Para volver a la actual, presione **Semana actual**.
2. Para una organización consistente, use la fecha del **lunes** tanto en el filtro como en **Semana que inicia**. El sistema consulta esa fecha concreta; no suponga que cualquier día de la misma semana da el mismo resultado.
3. Seleccione **Asignaciones** y presione **+ Nueva asignación**.
4. Elija **Persona asignada**. Si no aparece, revise su registro en Personas y los permisos de lectura del módulo; no cree otra persona duplicada para resolverlo.
5. Complete **Semana que inicia**, **Lugar / zona** y **Tarea**. Agregue **Turno** y **Observaciones** cuando corresponda.
6. Use inicialmente **Pendiente** en Estado. Aunque el formulario permite «Sin persona asignada», asigne un responsable antes de considerar completo el plan de trabajo.
7. Presione **Guardar** y confirme persona, lugar, tarea, turno y estado en la tabla.

## Dar seguimiento
1. Presione **Editar** en la tarea correspondiente.
2. Cambie el Estado a **En proceso** cuando se esté realizando, **Completado** después de verificar el trabajo o **No realizado** si no se cumplió. Registre el motivo en Observaciones.
3. Guarde y revise que el indicador y el gráfico se actualicen.
4. Use **Eliminar** solo para un registro incorrecto y con autorización. Para conservar evidencia de una tarea incumplida, prefiera registrar su estado en lugar de borrarla.

**Cómo leer los números:** «Personas esta semana» cuenta asignaciones, no personas únicas. Si una persona tiene dos tareas, puede contar dos veces. «Tareas pendientes» incluye cualquier estado distinto de Completado, incluso No realizado.

**No es automático:** el sistema no distribuye por sí solo los turnos, no repite las asignaciones cada semana ni manda necesariamente un correo a cada responsable. Prepare y verifique el plan de la semana siguiente.

---page---
# Limpieza, reportes y avisos

1. En **Reportes de limpieza**, seleccione **Reportes y avisos**.
2. Presione **+ Nuevo reporte**.
3. Elija **Reportado por** si corresponde y complete **Lugar / zona**.
4. Seleccione **Tipo**: **Reporte**, **Aviso**, **Incidente** o **Solicitud**, según la situación y el criterio de la institución.
5. Elija **Prioridad**: Baja, Media, Alta o Critica. Use Alta o Critica cuando la atención deba escalarse, no para todos los casos.
6. Deje el estado **Abierto** al comenzar y describa el problema de forma concreta: qué ocurre, dónde y qué atención necesita. **Lugar y Descripción son obligatorios.**
7. Use **Resolución / seguimiento** para anotar acciones realizadas o acuerdos confirmados y presione **Guardar**.

## Atender y cerrar
1. Cuando alguien atienda el caso, use **Editar** y cambie a **En revision**.
2. Actualice Resolución / seguimiento con lo realizado.
3. Use **Resuelto** cuando se solucionó el problema y **Cerrado** al completar la verificación o cierre institucional. Guarde cada cambio.
4. Para retirar una fila creada por error, use **Eliminar** y confirme solo con autorización. Si el caso es real, consérvelo con su estado y seguimiento.

## Indicadores y alcance del filtro
- **Reportes abiertos:** estados que no son Resuelto ni Cerrado.
- **Críticos abiertos:** prioridad Critica todavía sin resolver o cerrar.
- **Insumos bajo mínimo:** referencia del inventario de limpieza; la reposición se actualiza desde aquella ventana.
- El gráfico de asignaciones usa la fecha seleccionada. **La lista de reportes y avisos no se limita a esa semana** en la pantalla actual; incluye reportes de otras fechas.

**Ejemplo:** «Solicitud / Media / Bodega: faltan bolsas de residuos». Después de reponerlas, actualice el inventario de limpieza y el seguimiento del reporte. Cerrar el reporte no repone cantidades automáticamente.

**Emergencias reales:** use de inmediato los canales institucionales establecidos. Registrar un aviso aquí no sustituye una llamada ni garantiza lectura inmediata.

---page---
# Reportes generales

[[fig:reportes]]

1. Entre a **Reportes** desde el menú.
2. Revise **Total de personas** y **Activos**. Son totales distintos: tener un expediente no significa estar activo.
3. Revise **Artículos de inventario** y cuántos tienen stock bajo. El total de artículos representa registros, no la suma de unidades físicas.
4. Consulte **Vehículos / unidades**.
5. Desplácese hacia abajo para revisar los cinco gráficos: **Personas por tipo**, **Personas por estado**, **Voluntarios por sección**, **Permanentes por puesto** y **Personas por escolaridad**.
6. Pase el cursor sobre una barra para consultar su valor cuando aparezca el detalle del gráfico.
7. Si necesita corregir una cifra, vaya al módulo de origen y corrija el registro autorizado. No se edita un total directamente en Reportes.
8. Vuelva a abrir o recargue Reportes para obtener los datos más recientes después de un cambio.

**Sin datos todavía:** puede indicar que faltan registros, no necesariamente una falla. Si hay un error de carga, revise conexión y permisos con el administrador.

**Alcance actual:** esta pantalla es un resumen general. No tiene filtros por fecha ni un botón propio para exportar estadísticas a Excel o PDF. El PDF del expediente y el PDF del correo de alertas son documentos distintos.

**Uso responsable:** antes de compartir cifras, confirme la fecha de consulta, los filtros usados en el módulo de origen y el significado de cada total. Evite publicar listas de personal junto a las estadísticas sin autorización.

---page---
# Catálogos del sistema

**Solo administración autorizada.** Un catálogo es una lista de opciones que aparece en otros formularios.

1. Entre a **Catálogos** y seleccione el nombre de la lista que necesita. Hay **catorce** listas en la versión revisada.
2. Revise primero si ya existe la opción, para no duplicarla con otra escritura.
3. Presione **+ Nuevo registro**, complete los campos y presione **Guardar**.
4. Use **Editar** para corregir una opción con aprobación del responsable. Los cambios pueden afectar muchos registros relacionados.
5. Use **Eliminar** solo para opciones realmente incorrectas o sin uso. La base puede rechazar la operación si tienen relaciones. No borre registros relacionados para forzarla.

| Catálogo | Para qué se usa |
| --- | --- |
| Tipos de persona | Permanente o Voluntario en Personas. |
| Niveles de escolaridad | Escolaridad en el expediente general. |
| Puestos (Permanentes) | Puesto del personal permanente. |
| Secciones de voluntariado | Sección de las personas voluntarias. |
| Estados de persona | Estado Activo o Inactivo del expediente. |
| Tipos de licencia | Código de categoría de licencia de conducir. |
| Tipos de documento | Clasificación de los PDF del expediente. |
| Tipos de reconocimiento | Opciones de reconocimientos. |
| Tipos de incidente | Clasificación de incidentes del expediente. |
| Tipos de alerta | Lista de clasificación; no programa correos por sí sola. |
| Capacitaciones | Curso, descripción, recertificación y vigencia en meses. |
| Categorías de inventario | Clasificación de los artículos generales. |
| Proveedores | Nombre, teléfono, correo, dirección y estado Activo. |
| Tipos de movimiento | Entrada y Salida del inventario. |

**No cambie sin revisión técnica:** Permanente, Voluntario, Activo, Inactivo, Entrada y Salida. Algunas reglas dependen de esos nombres. Conserve también los tipos de documento que vinculan PDF a licencias, capacitaciones e incapacidades.

**Capacitaciones:** si requieren recertificación, configure correctamente la vigencia en meses antes de usarlas. No suponga que cambiar el catálogo recalcula automáticamente todos los vencimientos históricos; solicite verificación.

---page---
# Usuarios y contraseñas

**Usuario no es lo mismo que persona:** Personas guarda expedientes; Usuarios crea cuentas para entrar al sistema. Registrar un expediente o un correo no crea acceso.

[[fig:usuarios]]

## Crear una cuenta
1. Entre a **Usuarios** y presione **+ Nuevo usuario**.
2. Complete **Nombre de usuario**, **Correo** y una **Contraseña** privada de al menos **8 caracteres**. Evite claves reutilizadas y nombres fáciles de adivinar.
3. Marque el rol que corresponda a sus funciones. Sin rol con permisos no verá los módulos necesarios.
4. Presione **Guardar** y confirme la cuenta, los roles y el estado **Activo**.
5. Entregue las credenciales por un canal privado autorizado y pruebe el acceso con esa persona. La aplicación no muestra un envío automático de bienvenida o recuperación por correo.

## Cambiar datos y accesos
1. Use **Editar** para modificar el correo o los roles y guarde. El nombre de usuario no se cambia en este formulario.
2. Para una clave olvidada, presione **Restablecer clave**, escriba una nueva clave privada y presione **Guardar**. El límite técnico es 72 bytes UTF-8; si rechaza una clave muy larga o con muchos caracteres especiales, solicite al encargado una frase compatible.
3. Avise a la persona que sus sesiones anteriores dejan de servir y debe volver a ingresar. No incluya la clave en capturas o mensajes de soporte.
4. Use **Desactivar** cuando deba retirarse el acceso y confirme. No borra automáticamente el expediente de Personas.
5. Revise **Último acceso** y el estado para detectar cuentas que ya no se necesitan.

**Precaución:** no desactive la única cuenta administradora ni quite sus permisos durante una prueba. Mantenga un procedimiento de recuperación con el responsable técnico. No comparta una misma cuenta entre varias personas.

---page---
# Roles y permisos por ventana

**Rol:** conjunto de permisos que se asigna a una o más cuentas. Use el mínimo acceso necesario para cada función.

1. Entre a **Roles** y presione **+ Nuevo rol**.
2. Escriba un **Nombre del rol** claro y una **Descripción**, por ejemplo el alcance de las funciones que realizará. Presione **Guardar**.
3. En la fila del rol, presione **Permisos**.
4. Busque cada ventana y marque solo las acciones autorizadas. **Ver** permite consultar; **Crear**, agregar; **Editar**, modificar; **Eliminar**, ejecutar bajas o eliminaciones según el módulo.
5. Marque también **Ver** en los módulos que se deban abrir, aunque se autoricen otras acciones. Presione **Guardar permisos**.
6. Entre a **Usuarios > Editar**, marque el nuevo rol a la cuenta correspondiente y guarde.
7. Pida a la persona cerrar sesión e ingresar de nuevo. Compruebe qué módulos aparecen y pruebe una operación permitida y una no permitida en datos de prueba.

## Relaciones entre módulos
- Para asignar personas a tareas de limpieza, la pantalla consulta **Personas**. Si la lista no carga, revise también ese permiso con el encargado y evalúe el acceso a datos personales que implica concederlo.
- Para inventario, la pantalla usa **Vehículos** y catálogos de categoría y proveedor. Una lista vacía puede deberse a permisos o a falta de datos.
- Un usuario con varios roles puede recibir acceso por cualquiera de ellos. Revise todos los roles antes de concluir que quitó un permiso.

## Mantener los roles
1. Use **Editar** para ajustar la descripción o un nombre aprobado. No cambie el nombre especial **Administrador** sin revisión técnica.
2. Si usa **Eliminar**, confirme el impacto: las cuentas asociadas perderán los permisos de ese rol. No asuma que se borran físicamente todos sus registros.
3. No otorgue control total a todo el personal para resolver un módulo ausente. Revise ventana, estado y permiso concreto.

**Alcance:** los permisos son por módulo y acción. No prometa acceso solo al expediente propio sin una implementación adicional verificada.

---page---
# Ventanas y menú del sistema

**Solo el administrador o encargado técnico.** Aquí se registran los módulos que pueden mostrarse en el menú y recibir permisos.

[[fig:ventanas]]

## Revisar o cambiar una ventana
1. Entre a **Ventanas** y compruebe **Nombre**, **Ruta**, **Orden** y **Estado**.
2. Para ajustar un nombre visible o el orden aprobado, presione **Editar**, haga el cambio y presione **Guardar**.
3. No cambie una ruta sin confirmación técnica. Debe coincidir con una pantalla que realmente exista.
4. Use **+ Nueva ventana** solo si el técnico confirmó que el módulo ya está implementado. Complete Nombre visible, Ruta, Icono y Orden; guarde y configure después los permisos del rol.
5. Cierre sesión e ingrese de nuevo para verificar el menú actualizado.

## Rutas reales de esta versión
**Personas:** /personas. **Inventario:** /inventario. **Vehículos:** /vehiculos.

**Inventario de limpieza:** /limpieza-inventario. **Reportes de limpieza:** /limpieza-reportes. **Reportes:** /reportes.

**Catálogos:** /catalogos. **Usuarios:** /usuarios. **Roles:** /roles. **Ventanas:** /ventanas. **Auditoría:** /auditoria.

Inicio usa **/** y está fijo en la navegación. Los expedientes y movimientos se abren desde sus listas.

**Crear una ventana aquí no programa un módulo nuevo:** agregar una fila con una ruta inventada no construye formularios, tablas ni permisos del servidor.

**Eliminar:** la interfaz advierte que la ventana deja de estar disponible y se pierden los permisos asociados. Confirme su impacto con el técnico antes de usarlo; no pruebe esa acción sobre Ventanas, Roles o Usuarios de la única cuenta administradora.

**Si faltan las ventanas de limpieza en una base antigua:** el encargado debe verificar la migración acumulativa y los permisos. No es necesario duplicar registros con nombres similares.

---page---
# Auditoría y seguimiento de cambios

**Uso:** consultar la bitácora de acciones que la aplicación registra. Es una pantalla de lectura.

[[fig:auditoria]]

1. Entre a **Auditoría** con una cuenta autorizada.
2. Revise la columna **Fecha** y ubique el momento aproximado del cambio.
3. Consulte **Usuario**. Si dice **Sistema**, la entrada no tiene una cuenta de usuario presentada en esa fila.
4. Revise **Acción**, **Tabla** y **Detalle** para entender qué operación se registró.
5. Compare con el registro afectado en su módulo original. Anote la fecha y acción al informar una situación al responsable.

## Qué puede y qué no puede hacer
- Muestra los **últimos 200 registros** que devuelve esta pantalla. No ofrece filtros ni un buscador propio.
- No tiene botones para editar o borrar la bitácora, restaurar datos ni deshacer movimientos.
- No equivale a un respaldo ni a una garantía de que cada lectura, descarga o cambio del sistema tenga una entrada. La cobertura depende de lo que registra cada operación.
- Si el hecho es más antiguo o no aparece, solicite al encargado una revisión autorizada de la base y los registros del servicio.

**Ejemplo de uso:** si se reporta una cantidad inesperada, ubique la acción de movimiento de inventario, revise quién la registró y confronte la fecha con el historial de Movimientos del artículo. No atribuya responsabilidad solo por una cifra aislada.

**Evidencias para soporte:** comparta únicamente la parte necesaria. Oculte nombres, identificaciones y otros datos si quien recibe la evidencia no tiene autorización para verlos. Nunca adjunte el archivo .env.

---page---
# Correos de alertas y PDF adjunto

**El remitente y el destinatario son distintos.** Brevo entrega el mensaje; el destinatario autorizado lo recibe. Escribir un correo en el expediente no suscribe automáticamente a esa persona.

## Configuración inicial con el encargado
1. En Brevo, valide el remitente institucional y obtenga el usuario y la clave **SMTP**. La clave SMTP no es necesariamente la contraseña para entrar a Brevo ni a Outlook.
2. En el .env privado del backend, el encargado configura **SMTP_HOST=smtp-relay.brevo.com**, **SMTP_PORT=587** y **SMTP_SECURE=false**. El código exige STARTTLS automáticamente en este modo; no necesita una variable adicional para activarlo.
3. Configure **SMTP_USER** con el inicio de sesión SMTP entregado por Brevo y **SMTP_PASSWORD** con su clave SMTP, sin compartirla en el manual.
4. Configure **SMTP_FROM** con el remitente validado y **ALERTAS_EMAIL_DESTINO** con el correo del destinatario autorizado. No envíe el resumen completo a todo el personal.
5. Recree backend para que lea el .env actualizado y compruebe el envío con un destinatario institucional de prueba autorizado.

## Envío manual de comprobación
1. Revise primero el destinatario: el archivo contiene información de personas e inventarios.
2. Con autorización, abra PowerShell desde la carpeta raíz y ejecute **una sola vez** el comando siguiente. **Este comando envía un correo real.**

```powershell
docker compose exec -T backend node src/scripts/enviarAlertasCorreo.js
```

3. Revise la bandeja de entrada y correo no deseado. Abra el adjunto y confirme sus tablas.
4. El PDF separa licencias, capacitaciones, inventario general, inventario de limpieza, asignaciones de la semana, reportes de limpieza abiertos y fechas institucionales. Los apartados pueden estar vacíos si no hay registros.

**No hay envío programado en compose.yaml.** Para que salga solo, el técnico debe configurar y comprobar una tarea programada. El script genera un resumen para el destinatario configurado; no manda avisos individuales a cada persona. No se ejecutó ningún envío al preparar este manual.

**Si falla:** confirme SMTP, remitente validado, internet y restricciones de Brevo. Un error de correo no significa que se perdieron registros. No cambie a la contraseña de Outlook para intentar resolver la autenticación SMTP de Brevo.

---page---
# Respaldar y recuperar la información

**Respaldo completo = base de datos + carpeta uploads + configuración privada resguardada aparte.** Guardar solo el proyecto o sus ZIP no basta.

## Hacer una copia coordinada
1. Avise al personal y termine los formularios pendientes. Detenga temporalmente el sistema con **docker compose stop** para evitar cambios durante la copia. Mantenga PostgreSQL encendido.
2. En pgAdmin, conecte a la base correcta. Haga clic derecho sobre **la base completa** y elija **Backup / Copia de seguridad**.
3. Elija formato **Custom** y un nombre con fecha, por ejemplo **cruzroja-2026-10-29.backup**. Guárdelo en un destino protegido y ejecute la copia. Revise que haya terminado sin errores.
4. Desde el Explorador de archivos, copie la carpeta completa **cruz-roja-backend/src/uploads** a una carpeta del mismo respaldo, sin renombrar sus archivos.
5. El encargado debe guardar la configuración .env y la versión del código en un respaldo privado separado, con acceso restringido. No deje secretos en una carpeta pública o compartida sin protección.
6. Guarde una copia externa cifrada y verifique su disponibilidad. Una segunda carpeta en el mismo disco no protege si el disco falla.
7. Vuelva a iniciar con **docker compose up -d --wait** y compruebe el ingreso.

## Recuperar con el encargado
1. No restaure encima de la única base actual ni borre carpetas para probar. Conserve primero el estado existente.
2. Restaure la copia en una base nueva o equipo de pruebas, usando los pasos de PostgreSQL de este manual.
3. Recupere la carpeta uploads de **la misma fecha del respaldo**. Ajuste la configuración privada para esa base y compruebe registros y PDF.
4. Solo después de verificar la recuperación, el encargado debe coordinar el cambio de servicio y avisar qué fecha de información se recuperó.

**Frecuencia sugerida:** diariamente si hay cambios y siempre antes de migraciones o actualizaciones. El responsable debe definir retención y acceso institucionales. Esta instalación no incluye una tarea automática de respaldo ni una restauración periódica comprobada.

**Nunca use como mantenimiento rutinario:** borrar uploads, borrar datos de PostgreSQL, reiniciar Docker a valores de fábrica o ejecutar limpiezas que eliminen volúmenes sin revisar qué información contienen.

---page---
# Resolver problemas de instalación

## «No abre la página»
1. Revise que esté en **http://localhost:18080**, en la misma computadora instalada. No busque la dirección en Google.
2. Confirme Docker Desktop abierto y PostgreSQL en ejecución.
3. Desde la carpeta de compose.yaml ejecute **docker compose ps**. Si no hay servicios, use **docker compose up -d --wait**.
4. Si backend no está healthy, use la comprobación y registros de abajo; no reinstale todo como primer intento.

## «No encuentra compose.yaml» o «no configuration file»
1. Cierre esa consola y vuelva al Explorador de archivos.
2. Abra la carpeta que contiene compose.yaml, no la carpeta frontend o backend.
3. Abra PowerShell allí y repita el comando.

## «Cannot connect», «docker daemon» o «pipe ... no existe»
1. Abra Docker Desktop y espere a que el motor termine de arrancar.
2. Si Docker muestra un error de WSL o virtualización, solicite asistencia. No desactive las protecciones de Windows.

## «Error del servidor» al iniciar sesión
1. El técnico debe verificar PostgreSQL, nombre de base y credenciales del .env.
2. Verifique que la restauración o migración terminó. Mensajes sobre tablas inexistentes indican preparación incompleta, no necesariamente una clave de usuario incorrecta.
3. Revise que PostgreSQL acepte la conexión desde la red de Docker. No solucione esto abriendo la base a internet.

## Comprobaciones para el encargado
Ejecute cada línea por separado desde la carpeta raíz. **ready** verifica también la conexión a la base; no es lo mismo que comprobar solo que el servidor responde.

```powershell
Invoke-RestMethod http://localhost:18080/api/ready
docker compose logs --tail 80 backend
docker compose logs --tail 80 web
```

**Antes de enviar un registro a soporte:** revise y oculte información sensible. No comparta la salida completa de **docker compose config** sin --quiet: puede mostrar secretos. Si el puerto está ocupado, el técnico debe elegir uno libre y actualizar configuración y enlaces de forma consistente.

---page---
# Resolver problemas durante el uso

| Lo que observa | Qué hacer |
| --- | --- |
| Falta un módulo en el menú | Abra la barra lateral. Pida revisar usuario, rol, ventana activa y permiso Ver. Cierre e inicie sesión después. |
| Ve un botón, pero dice sin permisos | Solicite la acción específica: Crear, Editar o Eliminar. No use otra cuenta compartida. |
| No aparece un registro | Borre la búsqueda y quite filtros. En Personas revise también Inactivos. Confirme que está conectado al entorno correcto. |
| Lista desplegable vacía | Pida revisar los catálogos, los registros relacionados y permisos. No invente valores similares. |
| PDF rechazado | Confirme que sea un PDF real y no supere 10 MB. Abra el original antes de reintentar. |
| No abre un PDF guardado | Revise sesión y permisos; permita ventanas del sitio solo si el navegador las bloquea. El técnico debe comprobar que el archivo siga en uploads. |
| Excel rechazado | Use la plantilla .xlsx, no .xls o CSV; máximo 5 MB y lotes de hasta 1.000 personas. Revise el orden de columnas. |
| Algunas filas Excel fallaron | Lea el motivo de cada fila. Reimporte únicamente las rechazadas corregidas. |
| Stock distinto del esperado | Compare conteo físico e historial. Revise unidad, tipo de movimiento y posible duplicado antes de volver a guardar. |
| Limpieza no aparece esta semana | Use el mismo lunes en el filtro y en Semana que inicia. Revise Asignaciones, no solo Reportes y avisos. |
| Correo no llega | Revise destino, Spam y ejecución del envío. El técnico revisa Brevo; no repita el envío muchas veces. |
| La sesión vuelve al ingreso | Puede haber vencido o cambiado la clave/cuenta. Ingrese de nuevo; informe si se repite inmediatamente. |

## Pedir ayuda sin filtrar datos
1. Anote fecha y hora, módulo y acción exacta que intentó.
2. Copie el mensaje de error o prepare una captura ocultando nombres, cédulas, correos, información médica y claves.
3. Indique si ocurre con una cuenta o con todas y si ya había guardado el registro.
4. No envíe el .env ni contraseñas. No cambie tablas, borre filas o reinstale para intentar resolverlo sin diagnóstico.

---page---
# Acceso remoto, seguridad y entrega

## ¿Puede entrar desde cualquier lugar?
**Todavía no con esta configuración.** El puerto está vinculado únicamente a **127.0.0.1**. localhost en otra computadora apunta a esa otra computadora, no al servidor de Cruz Roja.

1. Para uso remoto, solicite al técnico una solución de **VPN o túnel HTTPS con control de acceso**. Esta guía no crea ese enlace ni cambia el firewall.
2. El encargado debe revisar usuarios, permisos, origen permitido, cifrado, registros de acceso y respaldo antes de habilitarlo.
3. Acceda únicamente desde el enlace aprobado. No abra puertos del router ni publique PostgreSQL o uploads.
4. El equipo que sirve el sistema debe permanecer encendido. Docker reduce tareas de instalación, pero no elimina el consumo de recursos ni vuelve disponible una computadora apagada.

## Hábitos de protección de datos
- Use una cuenta por persona y el mínimo permiso necesario. Cierre sesión y bloquee el equipo al retirarse.
- No use datos reales para demostraciones públicas. Practique en una base de pruebas separada y autorizada.
- Proteja los PDF descargados, los respaldos y la configuración. No comparta resúmenes completos con quien solo necesita una tarea o un aviso.
- Mantenga Windows, Docker, PostgreSQL y el sistema actualizados mediante el encargado. Docker no garantiza por sí solo que los archivos sean inaccesibles o que el sistema sea invulnerable.

## Lista de aceptación antes de entregar
1. La página abre después de reiniciar el equipo y arrancar los servicios.
2. Cada cuenta ve solo los módulos autorizados y no puede realizar acciones prohibidas.
3. Se comprobó un expediente con sus ocho pestañas y un PDF de prueba.
4. Se comprobaron inventario, movimientos, vehículos y las dos ventanas de limpieza con datos de prueba autorizados.
5. Se revisaron Reportes, Catálogos, Usuarios, Roles, Ventanas y Auditoría.
6. Se realizó un respaldo de base y uploads y una recuperación de prueba coordinada.
7. Se documentó quién administra las cuentas, los correos, el equipo y los respaldos. Estas comprobaciones son tareas de entrega; no se consideran realizadas por leer este manual.

---page---
# Palabras útiles y fuentes

## Glosario sencillo
- **Docker Desktop:** programa que ejecuta los contenedores en Windows.
- **Contenedor:** entorno donde funciona una parte del sistema; aquí hay backend y web.
- **Backend:** servidor que valida permisos y consulta o modifica la base de datos.
- **Frontend / web:** página que usa la persona en el navegador.
- **PostgreSQL:** programa que almacena los registros del sistema.
- **DBeaver / pgAdmin:** herramientas para administrar PostgreSQL; no sustituyen al servidor.
- **.env:** archivo privado con configuración y secretos. No se comparte con usuarios finales.
- **compose.yaml:** instrucciones para construir y arrancar los servicios Docker.
- **healthy / unhealthy:** comprobación del servicio correcta / con fallos.
- **uploads:** carpeta donde permanecen los archivos PDF subidos.
- **localhost:** dirección de la misma computadora desde la que se navega.
- **SMTP:** mecanismo utilizado para entregar correos mediante el proveedor.

## Documentación oficial consultada
**Docker Desktop para Windows:** requisitos, descarga e instalación. Consulta: 29/10/2026.

https://docs.docker.com/desktop/setup/install/windows-install/

**Microsoft WSL:** instalación con PowerShell y reinicio de Windows.

https://learn.microsoft.com/es-es/windows/wsl/install

**PostgreSQL para Windows:** servidor y herramientas de administración.

https://www.postgresql.org/download/windows/

**pgAdmin:** copia completa de base y restauración de archivos Custom.

https://www.pgadmin.org/docs/pgadmin4/latest/backup_dialog.html

https://www.pgadmin.org/docs/pgadmin4/latest/restore_dialog.html

## Sobre esta edición
Los procedimientos de la aplicación se contrastaron con las rutas, formularios, controladores, scripts y compose.yaml disponibles en el proyecto. No se alteraron registros reales ni se enviaron correos para preparar el manual. Las ilustraciones no documentan una prueba funcional ni sustituyen capturas de evidencia QA.

Si el sistema cambia de pantallas o configuración, el encargado debe actualizar este manual antes de entregarlo como guía de esa nueva versión.
