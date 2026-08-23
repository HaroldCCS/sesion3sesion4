'use strict';

const { DataTypes } = require('sequelize');

/**
 * Modelo Comentario — lado "muchos" de la relacion uno-a-muchos.
 *
 * IMPORTANTE: la clave foranea (usuarioId) se define en el lado "muchos",
 * tal como indica el marco conceptual de la guia. Un comentario pertenece
 * a exactamente un usuario; un usuario puede tener muchos comentarios.
 */
module.exports = (sequelize) => {
  return sequelize.define('Comentario', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    texto: {
      type: DataTypes.STRING(500),
      allowNull: false,
      validate: {
        len: { args: [5, 500], msg: 'El comentario debe tener al menos 5 caracteres' }
      }
    },
    calificacion: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: {
        min: { args: [1], msg: 'La calificacion minima es 1' },
        max: { args: [5], msg: 'La calificacion maxima es 5' }
      }
    },
    publicado: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true
    }
    // usuarioId NO se declara aqui: lo crea la asociacion en models/index.js
  }, {
    tableName: 'comentarios',
    timestamps: true
  });
};
