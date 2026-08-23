import { useState, useEffect, useCallback } from 'react';
import { api, traducirError } from '../services/api';

/**
 * Hook generico para consumir cualquier endpoint GET manejando los TRES
 * estados de forma explicita: loading, error y data.
 *
 * Es agnostico del recurso: recibe la ruta y los parametros, por lo que
 * sirve para /api/comentarios, /api/usuarios o cualquier otro endpoint.
 *
 * CONCEPTOS DE REACT QUE ILUSTRA (glosario de la guia):
 *  - side effect  : pedir datos a un servidor es un efecto secundario, algo
 *                   que ocurre FUERA del calculo del render.
 *  - effect       : useEffect es donde React permite ejecutar ese efecto.
 *  - dependency   : [ruta, parametrosSerializados] indica cuando repetirlo.
 *    array          Si se omitiera, el efecto correria en CADA render y
 *                   provocaria un bucle infinito de peticiones.
 *  - cleanup      : la funcion devuelta por useEffect aborta la peticion en
 *                   vuelo. Sin ella, una respuesta lenta de una consulta ya
 *                   descartada podria sobrescribir a una mas reciente
 *                   (condicion de carrera) o intentar actualizar el estado
 *                   de un componente ya desmontado.
 *
 * @param {string} ruta Ruta relativa, p. ej. '/api/comentarios'.
 * @param {Object} parametros Parametros de consulta.
 * @returns {{data, meta, loading, error, recargar}}
 */
export function useApiResource(ruta, parametros = {}) {
  const [data, setData] = useState(null);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [contadorRecarga, setContadorRecarga] = useState(0);

  // Se serializan los parametros para que el array de dependencias compare
  // por VALOR. Un objeto literal seria una referencia nueva en cada render
  // y dispararia el efecto indefinidamente.
  const parametrosSerializados = JSON.stringify(parametros);

  useEffect(() => {
    // AbortController es la herramienta estandar del navegador para cancelar
    // una peticion en curso; Axios la soporta mediante `signal`.
    const controlador = new AbortController();

    async function cargar() {
      // Estado 1 — LOADING: se activa ANTES de la peticion y se limpia el
      // error anterior, para que la interfaz no muestre a la vez un error
      // viejo y un spinner nuevo.
      setLoading(true);
      setError(null);

      try {
        const respuesta = await api.get(ruta, {
          params: JSON.parse(parametrosSerializados),
          signal: controlador.signal
        });

        // Estado 2 — DATA
        setData(respuesta.data.data);
        setMeta(respuesta.data.meta ?? null);
      } catch (e) {
        // Estado 3 — ERROR. traducirError devuelve null si la peticion fue
        // cancelada por el cleanup: en ese caso no se toca el estado.
        const mensaje = traducirError(e);
        if (mensaje !== null) {
          setError(mensaje);
          setData(null);
        }
        return;
      } finally {
        // Solo se apaga el spinner si esta peticion sigue siendo la vigente.
        if (!controlador.signal.aborted) setLoading(false);
      }
    }

    cargar();

    // CLEANUP: React lo ejecuta antes de repetir el efecto y al desmontar.
    return () => controlador.abort();
  }, [ruta, parametrosSerializados, contadorRecarga]); // dependency array

  const recargar = useCallback(() => setContadorRecarga((n) => n + 1), []);

  return { data, meta, loading, error, recargar };
}
