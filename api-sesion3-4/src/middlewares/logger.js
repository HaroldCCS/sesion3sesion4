'use strict';

/**
 * Middleware de logging generico.
 *
 * Se ejecuta en el ciclo solicitud-respuesta ANTES de llegar a la ruta final
 * y registra el metodo, la ruta, el codigo de estado y la duracion.
 * No depende de ningun dominio de negocio: puede montarse en cualquier
 * aplicacion Express con `app.use(logger())`.
 *
 * @param {Object} [options]
 * @param {Console} [options.output=console] Destino del log.
 * @returns {import('express').RequestHandler}
 */
function logger(options = {}) {
  const output = options.output || console;

  return function loggerMiddleware(req, res, next) {
    const inicio = process.hrtime.bigint();

    // 'finish' se dispara cuando la respuesta termino de enviarse,
    // por eso ya se conoce el codigo de estado real.
    res.on('finish', () => {
      const ms = Number(process.hrtime.bigint() - inicio) / 1e6;
      output.log(
        `[${new Date().toISOString()}] ${req.method} ${req.originalUrl} ` +
        `-> ${res.statusCode} (${ms.toFixed(1)} ms)`
      );
    });

    next(); // cede el control al siguiente middleware o a la ruta final
  };
}

module.exports = logger;
