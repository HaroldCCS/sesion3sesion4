'use strict';

const ApiError = require('./ApiError');

const LIMITE_POR_DEFECTO = 10;
const LIMITE_MAXIMO = 100;

/**
 * Valida y normaliza los parametros de paginacion `page` y `limit`.
 *
 * Lanza ApiError 400 cuando los parametros no son enteros validos
 * (error de sintaxis de la peticion), diferenciandolo del 422 que se
 * reserva para datos semanticamente invalidos en el cuerpo.
 *
 * @param {Object} query req.query
 * @returns {{page: number, limit: number, offset: number}}
 */
function parseParametrosPaginacion(query = {}) {
  const page = parseEnteroPositivo(query.page, 1, 'page');
  const limit = parseEnteroPositivo(query.limit, LIMITE_POR_DEFECTO, 'limit');

  if (limit > LIMITE_MAXIMO) {
    throw ApiError.badRequest(
      `El parametro 'limit' no puede ser mayor que ${LIMITE_MAXIMO}`
    );
  }

  return { page, limit, offset: (page - 1) * limit };
}

function parseEnteroPositivo(valor, porDefecto, nombre) {
  if (valor === undefined || valor === '') return porDefecto;

  const numero = Number(valor);
  if (!Number.isInteger(numero) || numero < 1) {
    throw ApiError.badRequest(
      `El parametro '${nombre}' debe ser un numero entero mayor o igual a 1`
    );
  }
  return numero;
}

/**
 * Pagina un arreglo en memoria y devuelve la envoltura estandar de respuesta.
 * Es agnostica del tipo de elemento, por lo que sirve para cualquier coleccion.
 *
 * @param {Array} coleccion Coleccion completa.
 * @param {Object} query req.query
 * @returns {{data: Array, meta: Object}}
 */
function paginar(coleccion, query) {
  const { page, limit, offset } = parseParametrosPaginacion(query);
  const total = coleccion.length;
  const totalPaginas = total === 0 ? 0 : Math.ceil(total / limit);

  return {
    data: coleccion.slice(offset, offset + limit),
    meta: {
      page,
      limit,
      total,
      totalPaginas,
      tieneSiguiente: page < totalPaginas,
      tieneAnterior: page > 1 && total > 0
    }
  };
}

module.exports = { paginar, parseParametrosPaginacion, LIMITE_MAXIMO };
