'use strict';

const ApiError = require('./ApiError');

/**
 * Construye la clausula ORDER BY a partir de los parametros de consulta,
 * validando contra una LISTA BLANCA de campos.
 *
 * La lista blanca no es cosmetica: sin ella, el valor de `ordenarPor` llegaria
 * directo al ORM y un cliente podria ordenar por columnas no expuestas. Es la
 * misma razon por la que un ORM parametriza los valores en lugar de
 * concatenarlos en la sentencia SQL.
 *
 * Generico: no conoce ningun modelo, solo la lista de campos que le pasen.
 *
 * @param {Object} query req.query
 * @param {string[]} camposPermitidos Campos por los que se puede ordenar.
 * @param {string} [campoPorDefecto] Campo usado si no se envia `ordenarPor`.
 * @returns {Array<[string, string]>} Clausula `order` de Sequelize.
 */
function construirOrden(query, camposPermitidos, campoPorDefecto) {
  const campo = query.ordenarPor || campoPorDefecto || camposPermitidos[0];

  if (!camposPermitidos.includes(campo)) {
    throw ApiError.badRequest(
      `No se puede ordenar por '${campo}'. Campos validos: ${camposPermitidos.join(', ')}`
    );
  }

  const direccion = String(query.orden || 'DESC').toUpperCase();
  if (!['ASC', 'DESC'].includes(direccion)) {
    throw ApiError.badRequest("El parametro 'orden' solo acepta 'asc' o 'desc'");
  }

  return [[campo, direccion]];
}

/**
 * Interpreta un parametro de consulta booleano ('true' / 'false').
 * Devuelve undefined si el parametro no viene, para no aplicar el filtro.
 */
function parseBooleano(valor, nombre) {
  if (valor === undefined || valor === '') return undefined;
  if (valor === 'true') return true;
  if (valor === 'false') return false;
  throw ApiError.badRequest(`El parametro '${nombre}' solo acepta 'true' o 'false'`);
}

/**
 * Interpreta un parametro de consulta entero dentro de un rango.
 */
function parseEntero(valor, nombre, min, max) {
  if (valor === undefined || valor === '') return undefined;

  const numero = Number(valor);
  if (!Number.isInteger(numero) || numero < min || numero > max) {
    throw ApiError.badRequest(
      `El parametro '${nombre}' debe ser un entero entre ${min} y ${max}`
    );
  }
  return numero;
}

module.exports = { construirOrden, parseBooleano, parseEntero };
