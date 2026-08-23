'use strict';

const sequelize = require('../config/database');

const Usuario = require('./Usuario')(sequelize);
const Comentario = require('./Comentario')(sequelize);

// ---------------------------------------------------------------------------
// RELACION UNO-A-MUCHOS
//
//   Usuario (1) ────────< (N) Comentario
//
// hasMany   -> declara el lado "uno"
// belongsTo -> declara el lado "muchos" y es quien materializa la clave
//              foranea `usuarioId` en la tabla `comentarios`.
//
// onDelete: 'CASCADE' -> al borrar un usuario se borran sus comentarios,
//           evitando filas huerfanas.
// ---------------------------------------------------------------------------
Usuario.hasMany(Comentario, {
  foreignKey: { name: 'usuarioId', allowNull: false },
  as: 'comentarios',
  onDelete: 'CASCADE'
});

Comentario.belongsTo(Usuario, {
  foreignKey: { name: 'usuarioId', allowNull: false },
  as: 'autor'
});

module.exports = { sequelize, Usuario, Comentario };
