'use strict';

const ApiError = require('../utils/ApiError');

/**
 * Middleware terminal para rutas inexistentes: produce siempre 404.
 * @type {import('express').RequestHandler}
 */
function notFoundHandler(req, _res, next) {
  next(ApiError.notFound(`La ruta ${req.method} ${req.originalUrl} no existe`));
}

/**
 * Manejador central de errores (4 argumentos: Express lo reconoce como
 * middleware de error). Traduce cualquier error a una respuesta JSON
 * uniforme, diferenciando:
 *   400 -> peticion mal formada (parametros invalidos, JSON roto)
 *   401 -> no autenticado
 *   404 -> recurso no encontrado
 *   422 -> entidad sintacticamente correcta pero semanticamente invalida
 *   500 -> error no controlado
 *
 * @type {import('express').ErrorRequestHandler}
 */
function errorHandler(err, _req, res, _next) {
  // JSON mal formado en el cuerpo -> 400, no 422.
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({
      error: { status: 400, mensaje: 'El cuerpo de la peticion no es JSON valido' }
    });
  }

  if (err instanceof ApiError) {
    return res.status(err.status).json({
      error: {
        status: err.status,
        mensaje: err.message,
        ...(err.detalles ? { detalles: err.detalles } : {})
      }
    });
  }

  console.error('Error no controlado:', err);
  return res.status(500).json({
    error: { status: 500, mensaje: 'Error interno del servidor' }
  });
}

module.exports = { notFoundHandler, errorHandler };
