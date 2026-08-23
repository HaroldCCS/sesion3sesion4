import { useState, useMemo } from 'react';
import { useApiResource } from './hooks/useApiResource';
import { Cargando, ErrorApi, SinResultados } from './components/Estados';
import { Filtros } from './components/Filtros';
import { ListaComentarios } from './components/ListaComentarios';

const FILTROS_INICIALES = {
  buscar: '',
  minCalificacion: '',
  publicado: 'true',
  ordenarPor: 'calificacion',
  orden: 'desc',
  page: 1,
  limit: 5
};

export default function App() {
  const [filtros, setFiltros] = useState(FILTROS_INICIALES);

  // useMemo evita construir un objeto nuevo en cada render: el hook compara
  // los parametros por valor, pero mantener la referencia estable es mas
  // barato y hace explicita la intencion.
  const parametros = useMemo(() => {
    const p = { page: filtros.page, limit: filtros.limit,
                ordenarPor: filtros.ordenarPor, orden: filtros.orden };
    if (filtros.buscar) p.buscar = filtros.buscar;
    if (filtros.minCalificacion) p.minCalificacion = filtros.minCalificacion;
    if (filtros.publicado) p.publicado = filtros.publicado;
    return p;
  }, [filtros]);

  const { data, meta, loading, error, recargar } =
    useApiResource('/api/comentarios', parametros);

  const irAPagina = (n) => setFiltros((f) => ({ ...f, page: n }));

  return (
    <main className="contenedor">
      <header className="encabezado">
        <h1>Comentarios</h1>
        <p className="encabezado__sub">
          Frontend React (<code>:5173</code>) consumiendo la API Express
          (<code>:3000</code>) mediante CORS
        </p>
      </header>

      <Filtros valores={filtros} onCambio={setFiltros} deshabilitado={loading && !data} />

      {/* --------------------------------------------------------------
          LOS TRES ESTADOS, MANEJADOS DE FORMA EXPLICITA Y EXCLUYENTE.
          El orden importa: error primero, luego carga, luego datos.
          Nunca se renderiza `data` sin haber descartado antes error y
          carga, que es el origen del clasico "cannot read property of
          undefined" en pantalla.
         -------------------------------------------------------------- */}

      {/* Estado 3 — ERROR */}
      {error && <ErrorApi mensaje={error} onReintentar={recargar} />}

      {/* Estado 1 — LOADING (solo si no hay error) */}
      {!error && loading && <Cargando />}

      {/* Estado 2 — DATA (solo si no hay error ni carga) */}
      {!error && !loading && data && (
        data.length === 0
          ? <SinResultados />
          : (
            <>
              <p className="resumen">
                Mostrando {data.length} de {meta?.total ?? 0} comentarios
                {meta?.totalPaginas > 0 && ` · página ${meta.page} de ${meta.totalPaginas}`}
              </p>

              <ListaComentarios comentarios={data} />

              <nav className="paginacion" aria-label="Paginación">
                <button
                  type="button" className="boton"
                  onClick={() => irAPagina(meta.page - 1)}
                  disabled={!meta?.tieneAnterior}
                >
                  ← Anterior
                </button>
                <span>{meta?.page} / {meta?.totalPaginas}</span>
                <button
                  type="button" className="boton"
                  onClick={() => irAPagina(meta.page + 1)}
                  disabled={!meta?.tieneSiguiente}
                >
                  Siguiente →
                </button>
              </nav>
            </>
          )
      )}
    </main>
  );
}
