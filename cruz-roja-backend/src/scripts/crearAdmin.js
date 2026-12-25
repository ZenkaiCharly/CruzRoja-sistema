/**
 * Script de un solo uso: crea el usuario administrador inicial,
 * lo asocia al rol "Administrador" y le da permiso total sobre
 * todas las ventanas registradas.
 *
 * Uso:
 *   node src/scripts/crearAdmin.js <nombre_usuario> <correo> <contrasena>
 *
 * Ejemplo:
 *   node src/scripts/crearAdmin.js admin admin@cruzroja.org MiPasswordSegura123
 */
require('dotenv').config();
const bcrypt = require('bcryptjs');
const pool = require('../config/db');
const { validarContrasena } = require('../utils/credenciales');

async function main() {
  const [, , nombre_usuario, correo, contrasena] = process.argv;

  if (!nombre_usuario || !correo || !contrasena) {
    console.error('Uso: node src/scripts/crearAdmin.js <nombre_usuario> <correo> <contrasena>');
    process.exit(1);
  }
  const errorContrasena = validarContrasena(contrasena);
  if (errorContrasena) throw new Error(errorContrasena);

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const { rows: rolRows } = await client.query(
      `SELECT id FROM seguridad.roles WHERE nombre = 'Administrador'`
    );
    if (rolRows.length === 0) {
      throw new Error('No existe el rol "Administrador". Corré primero el script del schema.');
    }
    const rolAdminId = rolRows[0].id;

    const contrasena_hash = await bcrypt.hash(contrasena, 10);

    const { rows: usuarioRows } = await client.query(
      `INSERT INTO seguridad.usuarios (nombre_usuario, correo, contrasena_hash)
       VALUES ($1, $2, $3) RETURNING id`,
      [nombre_usuario, correo, contrasena_hash]
    );
    const usuarioId = usuarioRows[0].id;

    await client.query(
      `INSERT INTO seguridad.usuarios_roles (usuario_id, rol_id) VALUES ($1, $2)`,
      [usuarioId, rolAdminId]
    );

    // Le da permiso total al rol Administrador sobre TODAS las ventanas existentes
    await client.query(
      `INSERT INTO seguridad.roles_ventanas (rol_id, ventana_id, puede_ver, puede_crear, puede_editar, puede_eliminar)
       SELECT $1, v.id, TRUE, TRUE, TRUE, TRUE
         FROM seguridad.ventanas v
        ON CONFLICT (rol_id, ventana_id)
        DO UPDATE SET puede_ver = TRUE, puede_crear = TRUE, puede_editar = TRUE, puede_eliminar = TRUE`,
      [rolAdminId]
    );

    await client.query('COMMIT');
    console.log(`Usuario administrador "${nombre_usuario}" creado correctamente.`);
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Error creando el administrador:', err.message);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch(async (err) => {
  console.error(err.message);
  await pool.end();
  process.exitCode = 1;
});
