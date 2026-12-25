// Entrada para Vercel: la app de Express funciona como una sola función.
require('dotenv').config();
const { validarEntorno } = require('../src/config/environment');
const { crearApp } = require('../src/app');

module.exports = crearApp(validarEntorno());
