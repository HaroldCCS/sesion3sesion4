# Frontend — Ingeniería Web II · Sesiones 3 y 4

Aplicación **React + Vite + Axios** que consume la API del backend manejando de
forma explícita los **tres estados**: `loading`, `error` y `data`.

Corre en el puerto **5173**, distinto del backend (**3000**), de modo que el
navegador aplica la *same-origin policy* y CORS es realmente necesario.

## Requisitos

- Node.js 18 o superior
- El backend (`api-sesion3-4`) ejecutándose en `http://localhost:3000`

## Instalación y ejecución

```bash
npm install
npm run dev      # http://localhost:5173
```

Para apuntar a otra URL de backend, copie `.env.example` a `.env` y ajuste
`VITE_API_URL`.

## Estructura

```
src/
├── main.jsx                     Punto de entrada
├── App.jsx                      Composición y render de los 3 estados
├── estilos.css
├── services/
│   └── api.js                   Instancia de Axios + traducción de errores
├── hooks/
│   └── useApiResource.js        Hook genérico: loading / error / data (reutilizable)
└── components/
    ├── Estados.jsx              Cargando · ErrorApi · SinResultados (genéricos)
    ├── Filtros.jsx              Controles de filtrado y ordenamiento
    └── ListaComentarios.jsx     Presentación de la colección
```

`useApiResource`, `Estados.jsx` y `traducirError` no conocen el recurso que
consumen: pueden reutilizarse en cualquier proyecto React que hable con una API.

## Nota sobre el proxy de Vite

`vite.config.js` **no** define un proxy hacia el backend de forma deliberada.
Un proxy haría que el navegador viera un único origen y CORS dejaría de ser
necesario, ocultando precisamente el mecanismo que esta guía pide demostrar.

## Los tres estados

| Estado    | Cuándo aparece                                | Qué se muestra                                |
|-----------|-----------------------------------------------|-----------------------------------------------|
| `loading` | Desde que se dispara la petición hasta que responde | Spinner + «Cargando datos…»              |
| `error`   | Fallo de red, CORS, o respuesta 4xx/5xx        | Mensaje explicativo + botón «Reintentar»      |
| `data`    | Respuesta exitosa                              | Lista de comentarios (o estado vacío)         |

El orden de evaluación en `App.jsx` es excluyente —error, luego carga, luego
datos— para que nunca se rendericen datos sin haber descartado antes los otros
dos casos.

## Cómo reproducir cada estado

- **loading**: recargar con el backend arrancando, o limitar la velocidad de red
  en las herramientas de desarrollo del navegador.
- **error**: detener el backend (`Ctrl+C`) y recargar la página.
- **error por CORS**: ejecutar el frontend en un puerto no autorizado
  (`npm run preview -- --port 5174`) y observar el mensaje bloqueado en la consola.
- **data**: backend arriba y filtros aplicados.
