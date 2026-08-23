/**
 * Presenta la coleccion de comentarios. Cada comentario incluye su autor,
 * que llega desde el backend gracias al JOIN de la relacion uno-a-muchos.
 */
export function ListaComentarios({ comentarios }) {
  return (
    <ul className="lista">
      {comentarios.map((c) => (
        <li key={c.id} className="tarjeta">
          <div className="tarjeta__cabecera">
            <span className="calificacion" title={`${c.calificacion} de 5`}>
              {'★'.repeat(c.calificacion)}
              <span className="calificacion--vacia">{'★'.repeat(5 - c.calificacion)}</span>
            </span>
            {!c.publicado && <span className="etiqueta">borrador</span>}
          </div>

          <p className="tarjeta__texto">{c.texto}</p>

          <footer className="tarjeta__pie">
            {/* c.autor proviene del include del ORM (relacion uno-a-muchos) */}
            <strong>{c.autor?.nombre ?? 'Autor desconocido'}</strong>
            <span>·</span>
            <span>{c.autor?.ciudad}</span>
            <span>·</span>
            <time dateTime={c.createdAt}>
              {new Date(c.createdAt).toLocaleDateString('es-CO')}
            </time>
          </footer>
        </li>
      ))}
    </ul>
  );
}
