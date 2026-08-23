# Backend — Ingeniería Web II · Sesiones 3 y 4

API REST en **Node.js / Express** con **CORS** habilitado y persistencia mediante el
ORM **Sequelize** sobre SQLite, con una relación **uno-a-muchos** (Usuario → Comentario)
y consultas con filtros y ordenamiento.

Reutiliza los middlewares genéricos desarrollados en la Guía 1
(`logger.js`, `auth.js`, `errorHandler.js`, `ApiError.js`, `paginate.js`).

## Requisitos

- Node.js 18 o superior (no requiere servidor de base de datos: usa SQLite en archivo)

## Instalación y ejecución

```bash
npm install
npm run seed     # crea las tablas y carga datos de prueba
npm start        # http://localhost:3000
```

Scripts adicionales:

```bash
npm run consultas    # ejecuta las 2 consultas ORM con filtros y ordenamiento
```

Variables de entorno opcionales:

| Variable    | Valor por defecto      | Descripción                                  |
|-------------|------------------------|----------------------------------------------|
| `PORT`      | `3000`                 | Puerto de escucha                            |
| `API_TOKEN` | `token-demo-ingweb2`   | Token válido para las rutas protegidas        |
| `DB_FILE`   | `./datos.sqlite`       | Ruta del archivo SQLite                      |
| `SQL_LOG`   | *(activo)*             | `off` para silenciar el SQL generado          |

## Estructura

```
src/
├── app.js                        Composición de la aplicación Express
├── server.js                     Arranque (authenticate + sync + listen)
├── config/
│   └── database.js               Instancia de Sequelize (SQLite)
├── models/
│   ├── Usuario.js                Lado "uno"
│   ├── Comentario.js             Lado "muchos" (contiene la clave foránea)
│   └── index.js                  Asociaciones hasMany / belongsTo
├── middlewares/
│   ├── cors.js                   CORS con lista blanca de orígenes
│   ├── logger.js                 (reutilizado de la Guía 1)
│   ├── auth.js                   (reutilizado de la Guía 1)
│   └── errorHandler.js           (reutilizado de la Guía 1)
├── utils/
│   ├── ApiError.js               (reutilizado de la Guía 1)
│   ├── paginate.js               (reutilizado de la Guía 1)
│   └── ordenamiento.js           ORDER BY validado con lista blanca (genérico)
├── routes/
│   ├── usuarios.routes.js        Consulta 2: conteo de comentarios por usuario
│   └── comentarios.routes.js     Consulta 1: filtros + orden + JOIN con autor
└── scripts/
    ├── seed.js                   Poblado de la base de datos
    └── consultas.js              Demostración de las 2 consultas ORM
```

## Modelo de datos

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

La clave foránea `usuarioId` vive en el lado **muchos**, tal como exige la guía.

## Endpoints

| Ruta                  | Verbo | Parámetros de consulta                                                        | Códigos           |
|-----------------------|-------|-------------------------------------------------------------------------------|-------------------|
| `/api/salud`          | GET   | —                                                                             | 200               |
| `/api/comentarios`    | GET   | `usuarioId`, `minCalificacion`, `publicado`, `buscar`, `ordenarPor`, `orden`, `page`, `limit` | 200, 400, 403 |
| `/api/comentarios`    | POST  | *(body)* `texto`, `calificacion`, `usuarioId` — requiere `Bearer`             | 201, 401, 404, 422|
| `/api/usuarios`       | GET   | `ciudad`, `activo`, `ordenarPor`, `orden`, `page`, `limit`                    | 200, 400          |
| `/api/usuarios/:id`   | GET   | —                                                                             | 200, 400, 404     |

## Verificación de CORS

```bash
# Preflight desde el origen autorizado
curl -i -X OPTIONS http://localhost:3000/api/comentarios \
  -H "Origin: http://localhost:5173" \
  -H "Access-Control-Request-Method: GET"

# Origen NO autorizado -> 403
curl -i http://localhost:3000/api/comentarios -H "Origin: http://evil.example.com"
```

## Consultas de ejemplo

```bash
# Filtros + ordenamiento sobre datos relacionados
curl "http://localhost:3000/api/comentarios?minCalificacion=4&publicado=true&ordenarPor=calificacion&orden=desc&limit=3"

# Filtro por texto
curl "http://localhost:3000/api/comentarios?buscar=CORS"

# Usuarios activos con el conteo de sus comentarios
curl "http://localhost:3000/api/usuarios?activo=true&ordenarPor=nombre&orden=asc"
```
