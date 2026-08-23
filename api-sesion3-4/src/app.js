'use strict';

const express = require('express');
const logger = require('./middlewares/logger');
const configurarCors = require('./middlewares/cors');
const { notFoundHandler, errorHandler } = require('./middlewares/errorHandler');
const usuariosRouter = require('./routes/usuarios.routes');
const comentariosRouter = require('./routes/comentarios.routes');

const app = express();

// --- Middlewares de aplicacion (antes de cualquier ruta) ---
app.use(configurarCors());  // CORS: debe ir ANTES de las rutas para que
                            // el preflight OPTIONS reciba las cabeceras
app.use(express.json());
app.use(logger());

// --- Rutas ---
app.get('/api/salud', (_req, res) => {
  res.status(200).json({ estado: 'ok', hora: new Date().toISOString() });
});

app.use('/api/usuarios', usuariosRouter);
app.use('/api/comentarios', comentariosRouter);

// --- Middlewares terminales ---
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
