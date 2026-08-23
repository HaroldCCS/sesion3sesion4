import axios from 'axios';

/**
 * Instancia unica de Axios apuntando al backend.
 *
 * La URL base es un ORIGEN DISTINTO al del frontend (5173 vs 3000). El
 * navegador aplicara la same-origin policy y solo entregara la respuesta a
 * este codigo si el backend responde con la cabecera
 * `Access-Control-Allow-Origin: http://localhost:5173`.
 */
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3000',
  timeout: 8000,
  headers: { 'Content-Type': 'application/json' }
});

/**
 * Traduce cualquier fallo de Axios a un mensaje util para el usuario final.
 *
 * Distinguir estos casos importa: un fallo de CORS y un backend apagado se
 * ven IGUAL desde JavaScript (Axios reporta "Network Error" en ambos, porque
 * el navegador oculta el detalle por seguridad). Por eso el mensaje sugiere
 * revisar ambas causas en lugar de afirmar una sola.
 */
export function traducirError(error) {
  if (axios.isCancel(error) || error.code === 'ERR_CANCELED') {
    return null; // peticion cancelada por el cleanup: no es un error real
  }

  if (error.code === 'ECONNABORTED') {
    return 'La solicitud tardo demasiado. Verifique su conexion.';
  }

  if (!error.response) {
    return 'No se pudo contactar al servidor. Verifique que el backend este ' +
           'ejecutandose en el puerto 3000 y que CORS permita el origen ' +
           'http://localhost:5173.';
  }

  const { status, data } = error.response;
  const mensajeServidor = data?.error?.mensaje;

  if (status === 400) return mensajeServidor || 'Parametros de consulta invalidos.';
  if (status === 401) return 'No autorizado: falta el token o no es valido.';
  if (status === 404) return mensajeServidor || 'El recurso solicitado no existe.';
  if (status === 422) {
    const detalles = (data?.error?.detalles || []).map((d) => `${d.campo}: ${d.mensaje}`);
    return detalles.length
      ? `Datos invalidos — ${detalles.join('; ')}`
      : (mensajeServidor || 'Los datos enviados no son validos.');
  }
  if (status >= 500) return 'Error interno del servidor. Intente de nuevo mas tarde.';

  return mensajeServidor || `Error inesperado (HTTP ${status}).`;
}
