'use strict';

const ApiError = require('../utils/ApiError');

/**
 * Middleware de autenticacion simple por token (esquema Bearer).
 *
 * Es deliberadamente generico: recibe el token valido por parametro, de modo
 * que puede protegerse cualquier ruta de cualquier proyecto con
 * `router.get('/ruta', auth(process.env.API_TOKEN), handler)`.
 *
 * Nota academica: un token estatico NO es un mecanismo de produccion; el
 * proposito aqui es ilustrar el punto de corte del middleware en el ciclo
 * solicitud-respuesta. En produccion se usaria JWT firmado u OAuth 2.
 *
 * @param {string} tokenEsperado Token valido.
 * @returns {import('express').RequestHandler}
 */
function auth(tokenEsperado) {
  return function authMiddleware(req, _res, next) {
    const cabecera = req.get('authorization') || '';
    const [esquema, token] = cabecera.split(' ');

    if (esquema !== 'Bearer' || !token) {
      // El middleware CORTA el ciclo: la ruta final nunca se ejecuta.
      return next(ApiError.unauthorized('Falta la cabecera Authorization: Bearer <token>'));
    }

    if (token !== tokenEsperado) {
      return next(ApiError.unauthorized('El token suministrado no es valido'));
    }

    // Informacion del solicitante disponible para la ruta final.
    req.usuarioAutenticado = { token };
    next();
  };
}

module.exports = auth;
