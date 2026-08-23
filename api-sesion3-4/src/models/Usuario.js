'use strict';

const { DataTypes } = require('sequelize');

/**
 * Modelo Usuario — lado "uno" de la relacion uno-a-muchos.
 * Un usuario puede tener muchos comentarios.
 */
module.exports = (sequelize) => {
  return sequelize.define('Usuario', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    nombre: {
      type: DataTypes.STRING(120),
      allowNull: false,
      validate: {
        // Las validaciones viven en el modelo: el ORM las ejecuta antes
        // de emitir el INSERT, de modo que la regla no se duplica en cada ruta.
        len: { args: [3, 120], msg: 'El nombre debe tener al menos 3 caracteres' }
      }
    },
    correo: {
      type: DataTypes.STRING(160),
      allowNull: false,
      unique: { msg: 'Ya existe un usuario registrado con ese correo' },
      validate: {
        isEmail: { msg: 'Debe ser una direccion de correo valida' }
      }
    },
    ciudad: {
      type: DataTypes.STRING(80),
      allowNull: false,
      defaultValue: 'Bogota'
    },
    activo: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true
    }
  }, {
    tableName: 'usuarios',
    timestamps: true
  });
};
