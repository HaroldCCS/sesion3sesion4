'use strict';

const path = require('path');
const { Sequelize } = require('sequelize');

/**
 * Instancia unica de Sequelize.
 *
 * Se usa SQLite en archivo para que el proyecto sea ejecutable sin instalar
 * ningun servidor de base de datos. Cambiar de motor (PostgreSQL, MySQL)
 * solo requiere modificar este archivo: los modelos y las consultas no cambian.
 * Esa portabilidad es, precisamente, una de las ventajas del ORM.
 */
const sequelize = new Sequelize({
  dialect: 'sqlite',
  storage: process.env.DB_FILE || path.join(__dirname, '..', '..', 'datos.sqlite'),
  // Muestra en consola el SQL que el ORM genera. Es la evidencia de que
  // el ORM traduce metodos de objetos a sentencias SQL reales.
  logging: process.env.SQL_LOG === 'off' ? false : (sql) => console.log('  [SQL]', sql)
});

module.exports = sequelize;
