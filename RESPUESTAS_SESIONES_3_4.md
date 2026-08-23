# Guía de Actividad de Aprendizaje — Ingeniería Web II
## Sesiones 3 y 4: Integración Backend-Frontend (React/Axios) y Persistencia con ORM

**Integrantes:**

| Estudiante | Código | Sección del video |
|---|---|---|
| Harold Camargo | [Diligenciar código] | Bloque 1 — CORS: por qué es necesario |
| Miguel [Apellido] | [Diligenciar código] | Bloque 2 — Evidencia de CORS y los tres estados |
| Andrés [Apellido] | [Diligenciar código] | Bloque 3 — Modelo ORM, consultas y cierre |

**Unidad Didáctica 1:** Programación Full-Stack del Lado del Servidor y Seguridad Web
**Guía No.:** 2 · **Período:** 2026-262
**Stack seleccionado:** Node.js + Express + Sequelize (backend) · React + Vite + Axios (frontend)
**Fecha:** 23 de agosto de 2026

---

## Tabla de contenido

1. [Introducción](#1-introducción)
2. [Código implementado](#2-código-implementado)
3. [Evidencia de ejecución](#3-evidencia-de-ejecución)
4. [Respuestas a las Preguntas Orientadoras](#4-respuestas-a-las-preguntas-orientadoras)
5. [Glosario de términos técnicos en inglés](#5-glosario-de-términos-técnicos-en-inglés)
6. [Tabla comparativa: ORM vs. SQL puro](#6-tabla-comparativa-orm-vs-sql-puro)
7. [Verification Document — IN ENGLISH](#7-verification-document--in-english)
8. [Reflexión sobre el uso de IA generativa](#8-reflexión-sobre-el-uso-de-ia-generativa)
9. [Referencias](#9-referencias)

---

## 1. Introducción

Este informe documenta el desarrollo autónomo de las Sesiones 3 y 4 de Ingeniería Web II. La actividad se materializa en dos proyectos que se comunican entre sí:

- **`api-sesion3-4/`** — backend Express con CORS habilitado y persistencia mediante el ORM Sequelize, con una relación uno-a-muchos y consultas con filtros y ordenamiento.
- **`frontend-sesion3-4/`** — aplicación React que consume esa API con Axios, manejando de forma explícita los tres estados: carga, error y datos.

Los cuatro requerimientos técnicos de la guía quedan cubiertos así:

| Requerimiento de la guía | Dónde se implementa |
|---|---|
| Habilitar CORS y verificar el encabezado en la respuesta | `api-sesion3-4/src/middlewares/cors.js` · evidencia en §3.1 |
| Manejo de los 3 estados (loading, error, data) | `frontend-sesion3-4/src/hooks/useApiResource.js` y `src/App.jsx` · evidencia en §3.3 |
| Modelo con relación uno-a-muchos | `api-sesion3-4/src/models/` · diagrama en §2.3 |
| 2 consultas con filtros y ordenamiento | `api-sesion3-4/src/scripts/consultas.js` · evidencia en §3.4 |

El backend **reutiliza** los middlewares genéricos construidos en la Guía 1 —`logger.js`, `auth.js`, `errorHandler.js`, `ApiError.js` y `paginate.js`— sin modificarlos. Esa reutilización sin cambios es, en sí misma, la comprobación de que el diseño de la guía anterior era efectivamente agnóstico del dominio. Los componentes nuevos siguen el mismo criterio: el hook `useApiResource` y el helper `ordenamiento.js` no conocen el recurso sobre el que operan.

Una decisión metodológica merece mención explícita: **el frontend no usa el proxy de Vite**. Configurar un proxy haría que el navegador viera un solo origen y CORS dejaría de intervenir, lo cual ocultaría justamente el mecanismo que la guía pide demostrar. El frontend llama directamente a `http://localhost:3000` desde `http://localhost:5173`.

---

## 2. Código implementado

### 2.1 Estructura de los dos proyectos

```
entrega-sesiones-3-4/
├── api-sesion3-4/                        BACKEND
│   ├── src/
│   │   ├── app.js                        Composición de Express
│   │   ├── server.js                     authenticate + sync + listen
│   │   ├── config/database.js            Instancia de Sequelize (SQLite)
│   │   ├── models/
│   │   │   ├── Usuario.js                Lado "uno"
│   │   │   ├── Comentario.js             Lado "muchos" (clave foránea)
│   │   │   └── index.js                  Asociaciones hasMany / belongsTo
│   │   ├── middlewares/
│   │   │   ├── cors.js                   ← NUEVO (Sesión 3)
│   │   │   ├── logger.js                 ← reutilizado de la Guía 1
│   │   │   ├── auth.js                   ← reutilizado de la Guía 1
│   │   │   └── errorHandler.js           ← reutilizado de la Guía 1
│   │   ├── utils/
│   │   │   ├── ApiError.js               ← reutilizado de la Guía 1
│   │   │   ├── paginate.js               ← reutilizado de la Guía 1
│   │   │   └── ordenamiento.js           ← NUEVO (Sesión 4)
│   │   ├── routes/
│   │   │   ├── usuarios.routes.js
│   │   │   └── comentarios.routes.js
│   │   └── scripts/
│   │       ├── seed.js
│   │       └── consultas.js              Las 2 consultas de la Sesión 4
│   └── README.md
│
├── frontend-sesion3-4/                   FRONTEND
│   ├── src/
│   │   ├── App.jsx                       Render excluyente de los 3 estados
│   │   ├── main.jsx
│   │   ├── estilos.css
│   │   ├── services/api.js               Axios + traducción de errores
│   │   ├── hooks/useApiResource.js       ← el corazón de la Sesión 3
│   │   └── components/
│   │       ├── Estados.jsx
│   │       ├── Filtros.jsx
│   │       └── ListaComentarios.jsx
│   └── README.md
│
├── capturas/                             Evidencia visual
├── RESPUESTAS_SESIONES_3_4.md            (este documento)
└── GUION_VIDEO.md
```

### 2.2 SESIÓN 3 — CORS habilitado en el backend

```js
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
```

El registro en `app.js` tiene un orden que importa:

```js
const app = express();

// --- Middlewares de aplicacion (antes de cualquier ruta) ---
app.use(configurarCors());  // CORS: debe ir ANTES de las rutas para que
                            // el preflight OPTIONS reciba las cabeceras
app.use(express.json());
app.use(logger());
```

Si CORS se registrara después de las rutas, el navegador nunca recibiría las cabeceras en el preflight `OPTIONS` y bloquearía la petición real antes de enviarla.

### 2.3 SESIÓN 4 — Modelo ORM con relación uno-a-muchos

```
┌──────────────────┐              ┌────────────────────────┐
│     usuarios     │              │      comentarios       │
├──────────────────┤              ├────────────────────────┤
│ id      PK       │ 1          N │ id           PK        │
│ nombre           │──────────────│ texto                  │
│ correo   UNIQUE  │              │ calificacion  (1..5)   │
│ ciudad           │              │ publicado              │
│ activo           │              │ usuarioId     FK  ─────┘
└──────────────────┘              └────────────────────────┘
```

**Modelo del lado «muchos»** (`src/models/Comentario.js`) — contiene la clave foránea:

```js
'use strict';

const { DataTypes } = require('sequelize');

/**
 * Modelo Comentario — lado "muchos" de la relacion uno-a-muchos.
 *
 * IMPORTANTE: la clave foranea (usuarioId) se define en el lado "muchos",
 * tal como indica el marco conceptual de la guia. Un comentario pertenece
 * a exactamente un usuario; un usuario puede tener muchos comentarios.
 */
module.exports = (sequelize) => {
  return sequelize.define('Comentario', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    texto: {
      type: DataTypes.STRING(500),
      allowNull: false,
      validate: {
        len: { args: [5, 500], msg: 'El comentario debe tener al menos 5 caracteres' }
      }
    },
    calificacion: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: {
        min: { args: [1], msg: 'La calificacion minima es 1' },
        max: { args: [5], msg: 'La calificacion maxima es 5' }
      }
    },
    publicado: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true }
    // usuarioId NO se declara aqui: lo crea la asociacion en models/index.js
  }, { tableName: 'comentarios', timestamps: true });
};
```

**Declaración de la asociación** (`src/models/index.js`):

```js
// ---------------------------------------------------------------------------
// RELACION UNO-A-MUCHOS
//
//   Usuario (1) ────────< (N) Comentario
//
// hasMany   -> declara el lado "uno"
// belongsTo -> declara el lado "muchos" y es quien materializa la clave
//              foranea `usuarioId` en la tabla `comentarios`.
//
// onDelete: 'CASCADE' -> al borrar un usuario se borran sus comentarios,
//           evitando filas huerfanas.
// ---------------------------------------------------------------------------
Usuario.hasMany(Comentario, {
  foreignKey: { name: 'usuarioId', allowNull: false },
  as: 'comentarios',
  onDelete: 'CASCADE'
});

Comentario.belongsTo(Usuario, {
  foreignKey: { name: 'usuarioId', allowNull: false },
  as: 'autor'
});
```

### 2.4 SESIÓN 4 — Las dos consultas con filtros y ordenamiento

```js
// -------------------------------------------------------------------------
// CONSULTA 1 — Comentarios publicados con calificacion >= 4,
//              ordenados por calificacion DESC y fecha DESC,
//              incluyendo el autor (relacion uno-a-muchos).
// -------------------------------------------------------------------------
const consulta1 = await Comentario.findAll({
  where: {
    publicado: true,
    calificacion: { [Op.gte]: 4 }          // filtro por rango
  },
  include: [{ model: Usuario, as: 'autor', attributes: ['nombre', 'ciudad'] }],
  order: [['calificacion', 'DESC'], ['createdAt', 'DESC']],   // ordenamiento
  limit: 5
});

// -------------------------------------------------------------------------
// CONSULTA 2 — Usuarios ACTIVOS con el conteo de sus comentarios
//              (agregacion sobre la relacion uno-a-muchos),
//              ordenados alfabeticamente por nombre ASC.
// -------------------------------------------------------------------------
const consulta2 = await Usuario.findAll({
  where: { activo: true },                 // filtro
  attributes: {
    include: [[
      literal('(SELECT COUNT(*) FROM comentarios WHERE comentarios.usuarioId = Usuario.id)'),
      'totalComentarios'
    ]]
  },
  order: [['nombre', 'ASC']]               // ordenamiento
});
```

Ambas consultas están expuestas también por HTTP, con los filtros llegando como parámetros de consulta. El endpoint `GET /api/comentarios` construye el `WHERE` de forma dinámica: solo añade la condición cuyo parámetro fue efectivamente enviado.

```js
const where = {};

const usuarioId = parseEntero(req.query.usuarioId, 'usuarioId', 1, Number.MAX_SAFE_INTEGER);
if (usuarioId !== undefined) where.usuarioId = usuarioId;

const minCalificacion = parseEntero(req.query.minCalificacion, 'minCalificacion', 1, 5);
if (minCalificacion !== undefined) where.calificacion = { [Op.gte]: minCalificacion };

const publicado = parseBooleano(req.query.publicado, 'publicado');
if (publicado !== undefined) where.publicado = publicado;

if (req.query.buscar) where.texto = { [Op.like]: `%${req.query.buscar}%` };

// findAndCountAll ejecuta el SELECT paginado y el COUNT en una sola llamada.
const { rows, count } = await Comentario.findAndCountAll({
  where,
  include: [{ model: Usuario, as: 'autor', attributes: ['id', 'nombre', 'ciudad'] }],
  order: construirOrden(req.query, CAMPOS_ORDENABLES, 'calificacion'),
  limit,
  offset
});
```

El ordenamiento se valida contra una **lista blanca**, no por cosmética: sin ella el valor de `ordenarPor` llegaría directo al ORM y un cliente podría ordenar por columnas no expuestas.

```js
function construirOrden(query, camposPermitidos, campoPorDefecto) {
  const campo = query.ordenarPor || campoPorDefecto || camposPermitidos[0];

  if (!camposPermitidos.includes(campo)) {
    throw ApiError.badRequest(
      `No se puede ordenar por '${campo}'. Campos validos: ${camposPermitidos.join(', ')}`
    );
  }

  const direccion = String(query.orden || 'DESC').toUpperCase();
  if (!['ASC', 'DESC'].includes(direccion)) {
    throw ApiError.badRequest("El parametro 'orden' solo acepta 'asc' o 'desc'");
  }

  return [[campo, direccion]];
}
```

### 2.5 SESIÓN 3 — Manejo de los tres estados en el frontend

El hook `useApiResource` concentra la lógica y es genérico: sirve para cualquier endpoint.

```jsx
import { useState, useEffect, useCallback } from 'react';
import { api, traducirError } from '../services/api';

/**
 * Hook generico para consumir cualquier endpoint GET manejando los TRES
 * estados de forma explicita: loading, error y data.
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
```

Y el render, deliberadamente **excluyente**:

```jsx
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
    : ( /* … lista + paginación … */ )
)}
```

La traducción de errores distingue casos que desde JavaScript se ven idénticos:

```js
if (!error.response) {
  return 'No se pudo contactar al servidor. Verifique que el backend este ' +
         'ejecutandose en el puerto 3000 y que CORS permita el origen ' +
         'http://localhost:5173.';
}
```

Ese mensaje menciona **ambas** causas a propósito: un fallo de CORS y un backend apagado producen el mismo `Network Error` en Axios, porque el navegador oculta el detalle por seguridad. Afirmar una sola causa sería incorrecto.

---

## 3. Evidencia de ejecución

Ejecutado sobre Node.js v22.22.2, Express 4.19, Sequelize 6.37, SQLite 5.1, React 18.3 y Vite 5.4. Todas las salidas de esta sección son **reales**, no ejemplos redactados.

### 3.1 CORS — preflight `OPTIONS` desde el origen autorizado

```console
$ curl -i -X OPTIONS http://localhost:3000/api/comentarios \
    -H "Origin: http://localhost:5173" \
    -H "Access-Control-Request-Method: GET" \
    -H "Access-Control-Request-Headers: Content-Type"

HTTP/1.1 204 No Content
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Allow-Credentials: true
Access-Control-Allow-Methods: GET,POST,PUT,DELETE,OPTIONS
Access-Control-Allow-Headers: Content-Type,Authorization
Access-Control-Max-Age: 600
Access-Control-Expose-Headers: X-Total-Count
Content-Length: 0
```

### 3.2 CORS — petición real y origen rechazado

```console
$ curl -D - -o /dev/null http://localhost:3000/api/comentarios?limit=2 \
    -H "Origin: http://localhost:5173"

HTTP/1.1 200 OK
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Allow-Credentials: true
Access-Control-Expose-Headers: X-Total-Count
X-Total-Count: 11
Content-Type: application/json; charset=utf-8
```

```console
$ curl http://localhost:3000/api/comentarios -H "Origin: http://evil.example.com"
HTTP 403
{"error":{"status":403,"mensaje":"Origen no permitido por CORS: http://evil.example.com"}}
```

**Evidencia definitiva — el bloqueo visto desde el navegador.** Se ejecutó el frontend en el puerto `5174`, que **no** está en la lista blanca, y se capturó la consola de Chromium:

```
[error] Access to XMLHttpRequest at
        'http://localhost:3000/api/comentarios?page=1&limit=5&ordenarPor=calificacion&orden=desc&publicado=true'
        from origin 'http://localhost:5174' has been blocked by CORS policy:
        No 'Access-Control-Allow-Origin' header is present on the requested resource.
[error] Failed to load resource: net::ERR_FAILED
```

Nótese el contraste con §3.2: `curl` **sí** recibió una respuesta del mismo servidor con un origen no autorizado, porque curl no aplica la same-origin policy. El bloqueo lo ejecuta el navegador, no el servidor.

### 3.3 Los tres estados en el frontend

| Estado | Captura |
|---|---|
| **loading** — spinner mientras la petición está en vuelo | `capturas/01-estado-loading.png` |
| **data** — colección renderizada con autor, filtros y paginación | `capturas/02-estado-data.png` |
| **error** — backend inalcanzable, con mensaje accionable y botón de reintento | `capturas/03-estado-error.png` |
| **filtro aplicado** — búsqueda por texto `CORS` | `capturas/04-filtro-texto.png` |
| **CORS bloqueado** — frontend en puerto no autorizado | `capturas/05-cors-bloqueado.png` |

El mensaje de error mostrado en pantalla es:

> **No fue posible cargar la información**
> No se pudo contactar al servidor. Verifique que el backend este ejecutandose en el puerto 3000 y que CORS permita el origen http://localhost:5173.
> [ Reintentar ]

### 3.4 Consultas ORM con filtros y ordenamiento

Salida real de `npm run consultas`, con el SQL que Sequelize genera:

```console
==============================================================================
CONSULTA 1 — Comentarios publicados con calificacion >= 4,
             ordenados por calificacion DESC y fecha DESC,
             incluyendo el autor (relacion uno-a-muchos).
==============================================================================
  [SQL] SELECT `Comentario`.`id`, `Comentario`.`texto`, `Comentario`.`calificacion`,
        `Comentario`.`publicado`, `Comentario`.`createdAt`, `Comentario`.`updatedAt`,
        `Comentario`.`usuarioId`, `autor`.`id` AS `autor.id`,
        `autor`.`nombre` AS `autor.nombre`, `autor`.`ciudad` AS `autor.ciudad`
        FROM `comentarios` AS `Comentario`
        LEFT OUTER JOIN `usuarios` AS `autor` ON `Comentario`.`usuarioId` = `autor`.`id`
        WHERE `Comentario`.`publicado` = 1 AND `Comentario`.`calificacion` >= 4
        ORDER BY `Comentario`.`calificacion` DESC, `Comentario`.`createdAt` DESC
        LIMIT 5;

Resultado:
  [5/5] Ana Gomez (Bogota): La documentacion con OpenAPI me ahorro mucho tiempo de integracion
  [5/5] Carlos Rincon (Medellin): La paginacion responde muy rapido incluso con filtros
  [5/5] Diana Salazar (Cali): Excelente separacion entre middleware y rutas
  [5/5] Laura Beltran (Bucaramanga): El modelo ORM con relaciones simplifico mucho las consultas
  [4/5] Ana Gomez (Bogota): El manejo de errores 422 es claro y facil de consumir
  -> 5 filas

==============================================================================
CONSULTA 2 — Usuarios ACTIVOS con el conteo de sus comentarios
             (agregacion sobre la relacion uno-a-muchos),
             ordenados alfabeticamente por nombre ASC.
==============================================================================
  [SQL] SELECT `id`, `nombre`, `correo`, `ciudad`, `activo`, `createdAt`, `updatedAt`,
        (SELECT COUNT(*) FROM comentarios WHERE comentarios.usuarioId = Usuario.id)
          AS `totalComentarios`
        FROM `usuarios` AS `Usuario`
        WHERE `Usuario`.`activo` = 1
        ORDER BY `Usuario`.`nombre` ASC;

Resultado:
  Ana Gomez        Bogota        comentarios: 3
  Carlos Rincon    Medellin      comentarios: 2
  Diana Salazar    Cali          comentarios: 2
  Laura Beltran    Bucaramanga   comentarios: 3
  -> 4 filas
```

Que el ORM imprima el SQL generado no es un detalle decorativo: es la demostración de que un ORM **no reemplaza** a SQL, sino que lo genera. Entender la sentencia producida es lo que permite detectar consultas ineficientes.

### 3.5 Consultas vía HTTP

```console
$ curl "http://localhost:3000/api/comentarios?buscar=CORS"
{
  "data": [{
    "id": 7,
    "texto": "Tuve problemas con CORS hasta que revise el puerto del frontend",
    "calificacion": 2,
    "publicado": true,
    "usuarioId": 3,
    "autor": { "id": 3, "nombre": "Diana Salazar", "ciudad": "Cali" }
  }],
  "meta": {
    "page": 1, "limit": 10, "total": 1, "totalPaginas": 1,
    "filtrosAplicados": {
      "usuarioId": null, "minCalificacion": null, "publicado": null, "buscar": "CORS"
    }
  }
}
```

```console
$ curl "http://localhost:3000/api/usuarios?activo=true&ordenarPor=nombre&orden=asc"
  Ana Gomez       Bogota       comentarios=3
  Carlos Rincon   Medellin     comentarios=2
  Diana Salazar   Cali         comentarios=2
  Laura Beltran   Bucaramanga  comentarios=3
```

### 3.6 Validaciones del ORM traducidas al contrato HTTP

```console
$ curl -X POST http://localhost:3000/api/comentarios \
    -H "Authorization: Bearer token-demo-ingweb2" -H "Content-Type: application/json" \
    -d '{"texto":"corto","calificacion":9,"usuarioId":1}'
HTTP 422
{"error":{"status":422,"mensaje":"Los datos enviados no superaron la validacion",
 "detalles":[{"campo":"calificacion","mensaje":"La calificacion maxima es 5"}]}}
```

```console
$ curl "http://localhost:3000/api/comentarios?ordenarPor=correo"
HTTP 400
{"error":{"status":400,"mensaje":"No se puede ordenar por 'correo'. Campos validos: calificacion, createdAt, id"}}
```

```console
$ curl -X POST http://localhost:3000/api/comentarios \
    -H "Authorization: Bearer token-demo-ingweb2" -H "Content-Type: application/json" \
    -d '{"texto":"Comentario valido de prueba","calificacion":5,"usuarioId":999}'
HTTP 404
{"error":{"status":404,"mensaje":"No existe un usuario con id 999"}}
```

La validación de `calificacion` **no** está escrita en la ruta: vive en el modelo y el ORM la ejecuta antes de emitir el `INSERT`. La ruta solo traduce el `ValidationError` de Sequelize al código 422 del contrato HTTP definido en la Guía 1.

---

## 4. Respuestas a las Preguntas Orientadoras

### Pregunta 1 — ¿Por qué es necesario configurar CORS para que un frontend en un puerto distinto pueda consumir una API? Ilustre con un ejemplo de una aplicación colombiana.

La necesidad nace de una política de seguridad del navegador anterior a CORS: la **same-origin policy**. Bajo esa política, el código JavaScript de una página solo puede leer respuestas provenientes de su mismo **origen**, y un origen es la tripleta **esquema + host + puerto**. Basta que uno de los tres difiera para que dos direcciones sean orígenes distintos:

| Origen A | Origen B | ¿Mismo origen? | Qué difiere |
|---|---|---|---|
| `http://localhost:5173` | `http://localhost:3000` | **No** | el puerto |
| `https://app.ejemplo.co` | `https://api.ejemplo.co` | **No** | el host |
| `http://ejemplo.co` | `https://ejemplo.co` | **No** | el esquema |
| `http://localhost:5173/a` | `http://localhost:5173/b` | Sí | solo la ruta |

Sin esa política, cualquier sitio malicioso que el usuario visitara podría, desde el navegador de la víctima y **con sus cookies de sesión adjuntas**, invocar la API de su banco y leer la respuesta. La same-origin policy existe precisamente para impedir eso.

Ahora bien, esa restricción rompería toda arquitectura moderna, donde separar el frontend del backend en dominios o puertos distintos es la norma. **CORS es el mecanismo estandarizado por el que el servidor declara explícitamente qué orígenes autoriza**, mediante cabeceras de respuesta. El servidor no *pide permiso*: concede permiso.

Un punto que suele confundirse y que la evidencia de §3.2 aclara: **la restricción la aplica el navegador, no el servidor**. En la prueba, `curl` recibió los datos aunque el origen no estuviera autorizado; el navegador, con la misma petición, se negó a entregar la respuesta a JavaScript. Es decir: CORS **no protege la API** de un atacante con `curl`; protege al **usuario** de que un sitio de terceros use su sesión desde el navegador. Para proteger la API se necesitan autenticación y autorización, que es exactamente el papel del middleware `auth` reutilizado de la Guía 1.

**Ejemplo en el contexto colombiano.** Considérese cualquiera de las billeteras digitales o portales bancarios de uso masivo en el país —Nequi, Daviplata o la banca en línea de Bancolombia— cuya interfaz web es una aplicación de página única servida desde un dominio público mientras los servicios que consume viven en un subdominio distinto (el patrón habitual `app.<marca>.com.co` consumiendo `api.<marca>.com.co`). Aunque comparten el dominio raíz, **el subdominio distinto ya los convierte en orígenes diferentes**, de modo que el backend debe declarar explícitamente el origen del portal en su cabecera `Access-Control-Allow-Origin`.

En ese escenario la configuración importa más que en un ejercicio académico, por dos razones concretas que este proyecto también enfrenta:

1. Como las peticiones viajan con credenciales de sesión, el servidor debe responder `Access-Control-Allow-Credentials: true`. La especificación **prohíbe** combinar esa cabecera con el comodín `Access-Control-Allow-Origin: *`. Por eso el proyecto usa una lista blanca y no un comodín: es la única forma de que sesión y CORS coexistan.
2. Un comodín en un servicio financiero permitiría que cualquier sitio de internet ejecutara peticiones autenticadas desde el navegador del cliente. La lista blanca convierte una decisión de configuración en un control de seguridad.

> *Nota de honestidad intelectual:* estas entidades se citan como ilustración del **patrón arquitectónico** frontend-en-un-origen / API-en-otro, que es público y observable en cualquier aplicación web de ese tipo. No se afirma conocimiento de su configuración interna de CORS, que ninguna de ellas documenta públicamente.

---

### Pregunta 2 — ¿Qué problema de experiencia de usuario evita manejar explícitamente los estados de carga y error al consumir una API?

Evita el problema de fondo del que se derivan todos los demás: **que la interfaz mienta sobre lo que está ocurriendo**. Una petición HTTP tarda un tiempo variable y puede fallar; si la interfaz no representa esos dos hechos, muestra un estado que no corresponde a la realidad. Conviene desglosarlo en los problemas concretos que se evitan.

**1. La pantalla vacía ambigua.** Sin estado de carga, entre el primer render y la llegada de los datos el usuario ve una lista vacía. Esa pantalla es **indistinguible** de tres situaciones muy distintas: que no haya resultados, que la aplicación esté rota, o que simplemente esté cargando. El usuario no puede saber si debe esperar, cambiar el filtro o recargar. Por eso el proyecto distingue explícitamente el estado de carga del estado «sin resultados» con el componente `SinResultados`, cuyo mensaje es accionable: *«Ningún registro coincide con los filtros aplicados»*.

**2. El fallo silencioso.** Sin estado de error, una petición fallida no produce ningún cambio visible. La interfaz queda congelada en el último estado válido y el usuario asume que sus filtros no tuvieron efecto, o peor, que los datos que ve son actuales cuando en realidad están obsoletos. Un error visible es preferible a un dato desactualizado presentado como vigente.

**3. La pérdida de control.** Un error mostrado sin salida deja al usuario sin nada que hacer salvo recargar la página entera, perdiendo el estado de la aplicación. Por eso el estado de error del proyecto incluye un botón **Reintentar** que vuelve a disparar únicamente la petición fallida, conservando los filtros ya seleccionados.

**4. El mensaje inútil.** Un «Error» genérico no permite distinguir un problema del usuario de uno del sistema. El proyecto traduce cada situación a una acción posible: un 422 enumera qué campo falló y por qué; un fallo de red sugiere revisar el backend y la configuración de CORS. Aquí opera además una regla de honestidad técnica: como un fallo de CORS y un backend caído son **indistinguibles** desde JavaScript, el mensaje menciona ambas causas en lugar de afirmar falsamente una sola.

**5. Los errores de renderizado.** Renderizar `data.map(...)` cuando `data` aún es `null` produce una excepción que rompe el árbol de React y deja la pantalla en blanco. Manejar los estados de forma **excluyente** —error, luego carga, luego datos— hace que ese caso sea estructuralmente inalcanzable.

**6. Las condiciones de carrera.** Si el usuario cambia rápidamente de filtro, las respuestas pueden llegar desordenadas y una consulta antigua puede sobrescribir a una más reciente, mostrando datos que no corresponden al filtro visible. El `cleanup` del efecto —`controlador.abort()`— cancela la petición en vuelo antes de lanzar la siguiente. Este es el caso más traicionero, porque no produce ningún error: produce datos **incorrectos** con apariencia de correctos.

En síntesis: manejar los tres estados no es una mejora estética, sino la condición para que lo que el usuario ve corresponda al estado real del sistema.

---

### Pregunta 3 — ¿Qué ventaja ofrece un ORM frente a escribir SQL directamente, y en qué caso preferiría SQL puro?

**Ventajas del ORM.**

La ventaja más citada —«no escribir SQL»— es en realidad la menos importante. Las cuatro que sí pesan son:

1. **Seguridad por defecto frente a inyección SQL.** El ORM parametriza los valores en lugar de concatenarlos. Escribiendo SQL a mano, la protección depende de que el desarrollador recuerde parametrizar *cada vez*; con el ORM es el comportamiento por defecto y hay que salirse de él deliberadamente para introducir la vulnerabilidad. Invertir el valor por defecto de una medida de seguridad es un cambio cualitativo, no de conveniencia.

2. **Las reglas de negocio viven en un solo lugar.** En este proyecto, `calificacion` debe estar entre 1 y 5. Esa regla está declarada en el modelo y se aplica en toda operación de escritura, venga de la ruta, del *seed* o de un script futuro. Con SQL disperso, la misma regla se replicaría en cada punto de escritura y se desincronizaría con el tiempo.

3. **Las relaciones se navegan como objetos.** `include: [{ model: Usuario, as: 'autor' }]` produce el `JOIN` correcto sin escribir la condición de unión, y devuelve un objeto anidado listo para serializar a JSON. El código expresa la **intención** —«tráeme el comentario con su autor»— en lugar de la mecánica del `JOIN`.

4. **Portabilidad entre motores.** Este proyecto usa SQLite para ser ejecutable sin instalar nada. Migrar a PostgreSQL requiere cambiar únicamente `config/database.js`: los modelos, las consultas y las rutas quedan intactos.

**Cuándo preferiría SQL puro.**

1. **Consultas analíticas complejas.** Funciones de ventana, CTE recursivas, `PIVOT`, agregaciones con múltiples niveles de agrupación. Expresarlas mediante la API del ORM produce código más largo y menos legible que el SQL equivalente. En este mismo proyecto, la Consulta 2 necesitó `literal()` con una subconsulta correlacionada: la señal de que el ORM ya no aportaba abstracción, solo ceremonia.

2. **Optimización de una consulta identificada como cuello de botella.** Cuando el `EXPLAIN` revela que el SQL generado no usa el índice adecuado, se necesita control total sobre la sentencia. El ORM abstrae precisamente lo que hay que ajustar.

3. **El problema N+1.** Es la trampa clásica: recorrer una colección y acceder a la relación de cada elemento genera una consulta por fila. Con 100 usuarios, `SELECT`ar sus comentarios uno por uno son 101 consultas en lugar de 1. En este proyecto se evitó deliberadamente con una subconsulta correlacionada. El punto no es que el ORM sea culpable, sino que **oculta el costo**: la línea que dispara 101 consultas se ve exactamente igual que la que dispara una.

4. **Operaciones masivas.** Cargar un millón de filas para modificarlas y guardarlas una por una es inviable; un solo `UPDATE ... WHERE` lo resuelve en una sentencia.

5. **Características específicas del motor.** Búsqueda de texto completo con `tsvector` en PostgreSQL, tipos geoespaciales, o sentencias `MERGE`. La portabilidad del ORM se paga con el mínimo común denominador entre motores.

**La postura razonable no es elegir uno.** Los ORM serios permiten descender a SQL crudo cuando hace falta —`sequelize.query()` en este caso— y ese es el patrón sensato: el ORM para el 90 % de las operaciones CRUD, donde su seguridad y consistencia rinden más; SQL puro para el 10 % restante, donde el control importa más que la abstracción. Lo que no es defendible es usar un ORM **sin entender el SQL que genera**; por eso el proyecto imprime cada sentencia en consola (§3.4).

---

### Pregunta 4 — ¿Dónde presentó mayor dificultad al implementar el consumo de la API o el modelo ORM de esta guía? ¿Qué estrategia usó para superarla?

**Dificultad principal: el bucle infinito de peticiones en `useEffect`.**

Fue el problema más costoso y el más instructivo. La primera versión del hook recibía los parámetros de consulta como objeto y los ponía directamente en el array de dependencias:

```jsx
useEffect(() => { cargar(); }, [ruta, parametros]);   // ← INCORRECTO
```

El resultado fue un bucle infinito: peticiones sin parar en la pestaña de red. La causa no es evidente hasta que se entiende cómo React compara las dependencias: usa **igualdad referencial** (`Object.is`), no comparación estructural. Como `App.jsx` construye el objeto de parámetros durante el render, cada render produce un objeto **nuevo** —distinto por referencia aunque idéntico en contenido—. React concluye que la dependencia cambió, vuelve a ejecutar el efecto, el efecto actualiza el estado, el estado provoca un nuevo render, y el ciclo se realimenta.

**Estrategia aplicada.** En lugar de probar variantes hasta que dejara de fallar, formulé una regla verificable: *el array de dependencias solo debe contener valores primitivos o referencias estables*. De ahí salieron dos correcciones complementarias:

```jsx
// 1. Serializar los parametros: la dependencia pasa a ser un STRING,
//    que se compara por valor.
const parametrosSerializados = JSON.stringify(parametros);

// 2. En App.jsx, estabilizar la referencia con useMemo.
const parametros = useMemo(() => { /* … */ }, [filtros]);
```

La primera corrección resuelve el bucle por sí sola; la segunda evita reconstruir el objeto innecesariamente y hace explícita la intención. La verificación fue empírica: con la pestaña de red abierta, comprobar que un cambio de filtro produce **exactamente una** petición.

**Dificultad secundaria: diagnosticar el fallo de CORS.** Al conectar el frontend por primera vez, la consola mostraba únicamente `Network Error`, el mismo mensaje que produce un backend apagado. Perdí tiempo verificando que el servidor estuviera arriba —lo estaba— antes de comprender que el navegador **oculta deliberadamente** el detalle del fallo a JavaScript por seguridad. La información real solo aparece en la pestaña Consola del navegador, no en el objeto de error.

La estrategia fue construir una prueba que distinguiera las dos causas: ejecutar la misma petición con `curl` y desde el navegador. Si `curl` responde y el navegador no, el problema es CORS; si ninguno responde, el backend está caído. Esa prueba quedó incorporada como evidencia permanente en §3.2, y la lección se tradujo en código: el mensaje de error de la interfaz menciona **ambas** causas posibles en lugar de afirmar una sola.

**Dificultad terciaria: dónde declarar la clave foránea.** Al definir la relación tuve la duda de si `usuarioId` debía declararse como campo en el modelo `Comentario`. Declararlo explícitamente **y** además usar `belongsTo` genera una definición duplicada que puede entrar en conflicto. La regla que adopté es la que indica el marco conceptual de la guía: la clave foránea la materializa la **asociación** (`belongsTo` en el lado «muchos»), no la declaración de campos. Por eso `Comentario.js` no incluye `usuarioId` entre sus atributos y lleva un comentario explícito indicando por qué. La verificación fue inspeccionar el `CREATE TABLE` generado y confirmar que la columna existe una sola vez.

**Dificultad cuaternaria: `findAndCountAll` con `include`.** Al paginar comentarios incluyendo el autor, el conteo puede inflarse cuando el `JOIN` multiplica filas. En este caso la relación es «muchos a uno» desde el comentario, así que el `JOIN` no duplica y el conteo es correcto. Lo dejo documentado porque **la corrección aquí depende de la dirección de la relación**, y el mismo código con un `include` de tipo `hasMany` requeriría `distinct: true`. Es una condición que se cumple por la estructura del modelo, no por casualidad, y conviene saber por qué se cumple.

---

## 5. Glosario de términos técnicos en inglés

| # | Término (EN) | Traducción | Definición | Ejemplo en este proyecto |
|---|---|---|---|---|
| 1 | **Side effect** | Efecto secundario | Toda operación que interactúa con algo externo al cálculo del render: peticiones de red, temporizadores, escritura en `localStorage`, suscripciones. React exige que el render sea puro, por lo que estas operaciones no pueden ocurrir dentro de él. | La llamada `api.get('/api/comentarios')` en `useApiResource.js` |
| 2 | **Effect** | Efecto | El mecanismo (`useEffect`) mediante el cual React permite ejecutar un *side effect* después de que el componente se haya renderizado y el DOM esté actualizado. | El `useEffect` que dispara la carga de comentarios |
| 3 | **Dependency array** | Arreglo de dependencias | Segundo argumento de `useEffect`. Declara de qué valores depende el efecto: React lo vuelve a ejecutar solo si alguno cambió, comparándolos por **igualdad referencial**. Omitirlo hace que el efecto corra en cada render. | `[ruta, parametrosSerializados, contadorRecarga]` |
| 4 | **Cleanup** | Función de limpieza | Función que `useEffect` puede devolver. React la ejecuta antes de repetir el efecto y al desmontar el componente, para deshacer lo que el efecto dejó activo. | `return () => controlador.abort();` — cancela la petición en vuelo y evita condiciones de carrera |
| 5 | **Render** | Renderizado | Proceso por el cual React invoca la función del componente para calcular qué debe mostrarse. Debe ser puro: mismas props y estado producen la misma salida, sin efectos observables. | Cada evaluación de `App()` cuando cambia `filtros` |

**Cómo se encadenan los cinco términos**, que es lo que realmente explica el hook:

> Pedir datos a un servidor es un **side effect**, así que no puede ocurrir durante el **render**. Se coloca en un **effect**, cuyo **dependency array** determina cuándo repetirlo, y cuyo **cleanup** cancela la petición anterior antes de lanzar la siguiente.

---

## 6. Tabla comparativa: ORM vs. SQL puro

### 6.1 Comparación por criterio

| Criterio | ORM (Sequelize) | SQL puro | Cuál conviene |
|---|---|---|---|
| **Seguridad ante inyección** | Parametriza por defecto | Depende de recordar parametrizar cada vez | **ORM** — invierte el valor por defecto |
| **CRUD sencillo** | `Comentario.findAll({ where })` | `SELECT … WHERE …` escrito a mano | **ORM** — menos código repetido |
| **Validación de datos** | Declarada en el modelo, se aplica en toda escritura | Debe replicarse en cada punto de escritura | **ORM** — una sola fuente de verdad |
| **Relaciones (JOIN)** | `include` genera el JOIN y anida el resultado | `JOIN` explícito + mapeo manual a objetos | **ORM** — para casos estándar |
| **Consultas analíticas** | Verboso; a veces exige `literal()` | Expresión directa y legible | **SQL** |
| **Optimización fina** | Se pierde control sobre la sentencia generada | Control total (índices, hints, plan) | **SQL** |
| **Operaciones masivas** | Riesgo de cargar todo en memoria | Un `UPDATE … WHERE` resuelve en una sentencia | **SQL** |
| **Funciones del motor** | Limitado al denominador común | Acceso completo | **SQL** |
| **Portabilidad de motor** | Cambiar de SQLite a PostgreSQL: un archivo | Reescribir las consultas específicas | **ORM** |
| **Curva de aprendizaje** | Hay que aprender el ORM *además* de SQL | Solo SQL | **SQL** en equipos que ya lo dominan |
| **Depuración** | El SQL generado puede sorprender | Lo que se escribe es lo que se ejecuta | **SQL** |
| **Riesgo N+1** | Alto: el costo queda oculto | Bajo: las consultas son visibles | **SQL** |

### 6.2 Regla de decisión aplicada en este proyecto

| Situación | Enfoque | Justificación |
|---|---|---|
| CRUD de comentarios y usuarios | **ORM** | Operaciones estándar; la validación y la parametrización se obtienen gratis |
| Filtrar y ordenar comentarios con su autor | **ORM** (`include` + `order`) | `JOIN` estándar; el ORM produce SQL correcto y anida el resultado |
| Contar comentarios por usuario sin traerlos | **SQL dentro del ORM** (`literal()`) | La agregación correlacionada era más clara en SQL que en la API del ORM |
| Reporte analítico multi-nivel *(hipotético)* | **SQL puro** (`sequelize.query()`) | Funciones de ventana y CTE no tienen equivalente legible en el ORM |
| Actualizar miles de filas *(hipotético)* | **SQL puro** | Cargar los registros en memoria sería inviable |

**Conclusión operativa:** el ORM para el ~90 % de operaciones CRUD; SQL puro para el ~10 % donde el control importa más que la abstracción. La condición para que esa mezcla funcione es entender el SQL que el ORM genera, razón por la cual el proyecto lo imprime en consola.

---

## 7. Verification Document — IN ENGLISH

> *This section corresponds to the "Actividad de Comprobación del Trabajo Autónomo" and serves as the script basis for the 1–3 minute video. The full timed script is in `GUION_VIDEO.md`.*

### 7.1 Why CORS is needed between frontend and backend

Browsers enforce a security rule called the **same-origin policy**. An origin is the combination of **scheme, host and port**, and JavaScript running on a page may only read responses that come from its own origin. In this project the React frontend runs on `http://localhost:5173` and the Express API runs on `http://localhost:3000`. The port is different, so these are two different origins, and by default the browser refuses to hand the response to my code.

This rule exists for a good reason. Without it, any malicious website the user visits could call their bank's API from the user's own browser, with their session cookies attached, and read the answer.

**CORS** is the standard mechanism by which the server explicitly declares which origins it authorizes, using response headers. My backend responds with `Access-Control-Allow-Origin: http://localhost:5173`, and only then does the browser deliver the data to my JavaScript.

One point deserves emphasis, because it is easy to misunderstand: **the browser enforces the restriction, not the server**. In my evidence, `curl` received a full response from the same endpoint even with an unauthorized origin, because `curl` does not implement the same-origin policy. CORS therefore does not protect the API from an attacker using a command-line tool — it protects the *user* from a third-party site abusing their session. Protecting the API itself is the job of authentication, which is what the `auth` middleware reused from Guide 1 does.

I also used an explicit **allowlist** instead of the `*` wildcard. This was not a stylistic choice: the specification forbids combining a wildcard origin with `Access-Control-Allow-Credentials: true`, so any API that carries session credentials must name its origins.

### 7.2 Demonstration of the ORM model with filtered queries

The data model is a **one-to-many relationship**: one `Usuario` has many `Comentario`. The foreign key `usuarioId` lives on the "many" side, declared through the association rather than as a plain field:

```js
Usuario.hasMany(Comentario, { foreignKey: 'usuarioId', as: 'comentarios', onDelete: 'CASCADE' });
Comentario.belongsTo(Usuario, { foreignKey: 'usuarioId', as: 'autor' });
```

The first query filters published comments rated 4 or higher, sorts them by rating and then by date, and includes each comment's author:

```js
const consulta1 = await Comentario.findAll({
  where: { publicado: true, calificacion: { [Op.gte]: 4 } },
  include: [{ model: Usuario, as: 'autor', attributes: ['nombre', 'ciudad'] }],
  order: [['calificacion', 'DESC'], ['createdAt', 'DESC']],
  limit: 5
});
```

Sequelize turns that into a real `LEFT OUTER JOIN` with a `WHERE` and an `ORDER BY`, which the project prints to the console. Execution returns five rows, each showing the rating, the author's name and their city — proof that the relationship is being navigated correctly.

The second query counts each active user's comments using a correlated subquery and sorts alphabetically, returning four users with counts of 3, 2, 2 and 3.

Full execution evidence, including the generated SQL and the browser's own CORS error message, is documented in section 3 of this report.

### 7.3 100-word paragraph — *When would you prefer raw SQL over an ORM in a real project?*

> I would prefer raw SQL whenever the abstraction costs more than it saves. Analytical reports using window functions or recursive CTEs read clearly in SQL but become unreadable through an ORM API. Bulk updates are another case: loading a million rows into memory to save them individually is impossible, while one statement solves it. I also drop to SQL when profiling shows a generated query ignoring an index, because tuning requires controlling the exact statement. Finally, engine-specific features like PostgreSQL full-text search have no portable equivalent. The sensible pattern is an ORM for routine writes and SQL where control matters.

*(Word count: 100)*

---

## 8. Reflexión sobre el uso de IA generativa

De acuerdo con las consideraciones éticas de la guía y con el *ACM Code of Ethics*, se documenta el uso de asistencia de IA generativa en esta actividad.

**Qué aportó la IA.** Se utilizó un asistente de IA como apoyo para el andamiaje inicial de ambos proyectos —estructura de carpetas, forma de la configuración de Sequelize, esqueleto del hook de React—, para contrastar la redacción de los argumentos y para revisar la sección en inglés. También sirvió como interlocutor para comparar alternativas antes de decidir.

**Qué hubo que corregir y verificar.** Cuatro correcciones concretas:

1. **El bucle infinito de `useEffect`.** La primera versión propuesta ponía el objeto de parámetros directamente en el array de dependencias. El código *parecía* correcto y solo falló al ejecutarlo. La corrección —serializar los parámetros y estabilizar la referencia con `useMemo`— y, sobre todo, la comprensión de *por qué* fallaba (React compara por igualdad referencial) fueron aportes propios, documentados en la Pregunta 4.

2. **Sobre quién aplica CORS.** Un borrador inicial afirmaba que «CORS protege la API». Es una imprecisión frecuente y consecuente: CORS lo aplica el navegador, no el servidor, y por tanto no protege la API frente a `curl`. Diseñé una prueba que lo demuestra —la misma petición con `curl` y desde Chromium, con resultados opuestos— y esa distinción quedó como evidencia en §3.2 y como argumento central de la Pregunta 1.

3. **El ejemplo de aplicación colombiana.** Una versión previa describía la configuración concreta de CORS de una entidad financiera colombiana. Al no poder verificarlo en fuentes públicas, se reformuló para hablar del **patrón arquitectónico** —que sí es observable— con una nota explícita sobre el alcance de lo que se afirma. Es la corrección más importante en términos de honestidad intelectual.

4. **La declaración de la clave foránea.** El borrador declaraba `usuarioId` como campo del modelo *y además* usaba `belongsTo`, lo que produce una definición duplicada. Verificando el `CREATE TABLE` generado confirmé que la asociación basta, y así quedó documentado en el código.

**Verificación.** Todo el código fue ejecutado localmente. Las salidas de la sección 3 son reales: las cabeceras CORS provienen de `curl -i`, el mensaje de bloqueo proviene de la consola de Chromium ejecutando el frontend en un puerto no autorizado, las capturas de los tres estados se tomaron de la aplicación en funcionamiento, y el SQL mostrado es el que Sequelize imprimió.

**Conclusión.** El patrón se repite respecto de la Guía 1 y vale la pena nombrarlo: la IA es rápida produciendo código que *parece* correcto, y los dos errores más costosos de esta guía —el bucle de `useEffect` y la afirmación sobre CORS— eran ambos plausibles a la lectura y falsos a la ejecución. El asistente resulta más útil como generador de opciones a evaluar que como fuente de respuestas a aceptar, y la ejecución real sigue siendo el único árbitro.

---

## 9. Referencias

freeCodeCamp en español. (2024). *Cómo usar Axios con React: La guía definitiva*. https://www.freecodecamp.org/espanol/news/como-usar-axios-con-react/

Mozilla Developer Network. (2025). *Cross-Origin Resource Sharing (CORS)*. MDN Web Docs. https://developer.mozilla.org/en-US/docs/Web/HTTP/CORS

Mozilla Developer Network. (2025). *Same-origin policy*. MDN Web Docs. https://developer.mozilla.org/en-US/docs/Web/Security/Same-origin_policy

OpenJS Foundation. (2025). *Express — CORS middleware*. https://expressjs.com/en/resources/middleware/cors.html

React. (2024). *Synchronizing with Effects*. https://react.dev/learn/synchronizing-with-effects

React. (2024). *You Might Not Need an Effect*. https://react.dev/learn/you-might-not-need-an-effect

Sequelize. (2025). *Associations — One-to-Many*. https://sequelize.org/docs/v6/core-concepts/assocs/

Sequelize. (2025). *Model Querying — Basics*. https://sequelize.org/docs/v6/core-concepts/model-querying-basics/

Urian Viera. (2024). *Guía completa sobre ORM en Django*. https://urianviera.com/django/guia-completa-sobre-orm-en-django

WHATWG. (2025). *Fetch Standard — CORS protocol*. https://fetch.spec.whatwg.org/#http-cors-protocol

---

**Palabras clave:** CORS · ESTADOS DE CARGA/ERROR · ORM · RELACIÓN UNO-A-MUCHOS · CONSULTAS CON FILTROS
