/**
 * Controles de filtrado y ordenamiento. Componente controlado: no guarda
 * estado propio, lo eleva al padre mediante onCambio.
 */
export function Filtros({ valores, onCambio, deshabilitado }) {
  const actualizar = (campo) => (evento) =>
    onCambio({ ...valores, [campo]: evento.target.value, page: 1 });

  return (
    <form className="filtros" onSubmit={(e) => e.preventDefault()}>
      <label className="campo">
        <span>Buscar en el texto</span>
        <input
          type="search"
          value={valores.buscar}
          onChange={actualizar('buscar')}
          placeholder="p. ej. CORS"
          disabled={deshabilitado}
        />
      </label>

      <label className="campo">
        <span>Calificación mínima</span>
        <select value={valores.minCalificacion} onChange={actualizar('minCalificacion')} disabled={deshabilitado}>
          <option value="">Todas</option>
          {[1, 2, 3, 4, 5].map((n) => (
            <option key={n} value={n}>{n} o más</option>
          ))}
        </select>
      </label>

      <label className="campo">
        <span>Publicado</span>
        <select value={valores.publicado} onChange={actualizar('publicado')} disabled={deshabilitado}>
          <option value="">Todos</option>
          <option value="true">Solo publicados</option>
          <option value="false">Solo borradores</option>
        </select>
      </label>

      <label className="campo">
        <span>Ordenar por</span>
        <select value={valores.ordenarPor} onChange={actualizar('ordenarPor')} disabled={deshabilitado}>
          <option value="calificacion">Calificación</option>
          <option value="createdAt">Fecha de creación</option>
          <option value="id">Identificador</option>
        </select>
      </label>

      <label className="campo">
        <span>Dirección</span>
        <select value={valores.orden} onChange={actualizar('orden')} disabled={deshabilitado}>
          <option value="desc">Descendente</option>
          <option value="asc">Ascendente</option>
        </select>
      </label>
    </form>
  );
}
