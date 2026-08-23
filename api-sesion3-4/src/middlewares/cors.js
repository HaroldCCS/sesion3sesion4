'use strict';

const cors = require('cors');
const ApiError = require('../utils/ApiError');

/**
 * Configuracion de CORS (Cross-Origin Resource Sharing).
 *
 * POR QUE HACE FALTA
 * El navegador aplica la "same-origin policy": una pagina servida desde
 * http://localhost:5173 no puede leer la respuesta de http://localhost:3000
 * porque el PUERTO forma parte del origen (esquema + host + puerto). CORS es
 * el mecanismo por el cual el servidor autoriza explicitamente ese cruce
 * mediante cabeceras de respuesta.
 *
 * Nota: la restriccion la impone el NAVEGADOR, no el servidor. Por eso curl
 * obtiene respuesta aunque no haya CORS: curl no aplica la same-origin policy.
 *
 * Se declara una lista blanca en lugar de `origin: '*'` porque el comodin es
 * incompatible con `credentials: true` y porque en produccion conviene
 * autorizar unicamente los origenes conocidos.
 *
 * @param {string[]} [origenesPermitidos] Lista blanca de origenes.
 * @returns {import('express').RequestHandler}
 */
function configurarCors(origenesPermitidos) {
  const listaBlanca = origenesPermitidos || [
    'http://localhost:5173', // Vite (frontend de esta guia)
    'http://127.0.0.1:5173'
  ];

  return cors({
    origin(origin, callback) {
      // `origin` es undefined en peticiones sin navegador (curl, Postman)
      // o del mismo origen: se permiten.
      if (!origin) return callback(null, true);

      if (listaBlanca.includes(origin)) return callback(null, true);

      // 403: la peticion se entendio pero el origen no esta autorizado.
      return callback(new ApiError(403, `Origen no permitido por CORS: ${origin}`));
    },
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    // Permite que el frontend lea estas cabeceras desde JavaScript.
    // Sin esto, `response.headers.get('X-Total-Count')` devuelve null
    // aunque la cabecera viaje en la respuesta.
    exposedHeaders: ['X-Total-Count'],
    credentials: true,
    maxAge: 600 // cachea el preflight OPTIONS 10 minutos
  });
}

module.exports = configurarCors;
