const { test } = require('node:test');
const assert = require('node:assert/strict');
const { validarContrasena } = require('../src/utils/credenciales');

test('contrasenas de menos de 12 caracteres se rechazan', () => {
  for (const clave of ['', '12345678901']) {
    assert.equal(validarContrasena(clave), 'La contrasena debe tener al menos 12 caracteres.');
  }
});

test('contrasenas de exactamente 12 caracteres se aceptan', () => {
  assert.equal(validarContrasena('Clave1234567'), null);
});

test('contrasenas deben ser texto', () => {
  for (const clave of [undefined, null, 12345678, [], {}]) {
    assert.equal(validarContrasena(clave), 'La contrasena debe tener al menos 12 caracteres.');
  }
});

test('se conserva el limite bcrypt de 72 bytes ASCII', () => {
  assert.equal(validarContrasena('a'.repeat(72)), null);
  assert.equal(validarContrasena('a'.repeat(73)), 'La contrasena supera el limite de 72 bytes de bcrypt.');
});

test('el limite bcrypt se mide en bytes UTF-8, no solo caracteres', () => {
  assert.equal(validarContrasena('\u00f1'.repeat(36)), null);
  assert.equal(validarContrasena('\u00f1'.repeat(37)), 'La contrasena supera el limite de 72 bytes de bcrypt.');
});
