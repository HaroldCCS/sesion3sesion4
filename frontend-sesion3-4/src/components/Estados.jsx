/**
 * Componentes de presentacion para los estados LOADING y ERROR.
 * Genericos: no conocen el recurso que se esta cargando.
 */

export function Cargando({ mensaje = 'Cargando datos…' }) {
  return (
    <div className="estado estado--cargando" role="status" aria-live="polite">
      <span className="spinner" aria-hidden="true" />
      <p>{mensaje}</p>
    </div>
  );
}

export function ErrorApi({ mensaje, onReintentar }) {
  return (
    <div className="estado estado--error" role="alert">
      <p className="estado__titulo">No fue posible cargar la información</p>
      <p className="estado__detalle">{mensaje}</p>
      {onReintentar && (
        <button type="button" className="boton" onClick={onReintentar}>
          Reintentar
        </button>
      )}
    </div>
  );
}

export function SinResultados({ mensaje = 'Ningún registro coincide con los filtros aplicados.' }) {
  return (
    <div className="estado estado--vacio">
      <p>{mensaje}</p>
    </div>
  );
}
