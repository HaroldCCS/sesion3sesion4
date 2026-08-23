'use strict';

/**
 * Error de aplicacion generico que transporta el codigo de estado HTTP.
 *
 * Permite que cualquier capa lance `next(new ApiError(404, '...'))`
 * y que un unico manejador central traduzca el error a una respuesta HTTP.
 */
class ApiError extends Error {
  /**
   * @param {number} status Codigo de estado HTTP (400, 401, 404, 422, ...).
   * @param {string} message Mensaje legible para el cliente.
   * @param {Array<Object>} [detalles] Lista opcional de errores de campo.
   */
  constructor(status, message, detalles) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    if (detalles) this.detalles = detalles;
  }

  static badRequest(message, detalles) {
    return new ApiError(400, message, detalles);
  }

  static unauthorized(message = 'Credenciales ausentes o invalidas') {
    return new ApiError(401, message);
  }

  static notFound(message = 'Recurso no encontrado') {
    return new ApiError(404, message);
  }

  static unprocessable(message, detalles) {
    return new ApiError(422, message, detalles);
  }
}

module.exports = ApiError;
