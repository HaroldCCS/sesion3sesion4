'use strict';

const express = require('express');
const { Op, ValidationError, UniqueConstraintError } = require('sequelize');
const { Comentario, Usuario } = require('../models');
const auth = require('../middlewares/auth');
const ApiError = require('../utils/ApiError');
const { parseParametrosPaginacion } = require('../utils/paginate');
const { construirOrden, parseBooleano, parseEntero } = require('../utils/ordenamiento');

const router = express.Router();
const TOKEN = process.env.API_TOKEN || 'token-demo-ingweb2';

const CAMPOS_ORDENABLES = ['calificacion', 'createdAt', 'id'];

/**
 * CONSULTA 1 — Comentarios con filtros y ordenamiento.
 *
 * GET /api/comentarios
 *   ?usuarioId=1          filtro por clave foranea (lado "muchos")
 *   &minCalificacion=4    filtro por rango  (Op.gte)
 *   &publicado=true       filtro booleano
 *   &buscar=cors          filtro por texto  (Op.like)
 *   &ordenarPor=calificacion&orden=desc
 *   &page=1&limit=5
 *
 * Devuelve cada comentario junto con su autor (JOIN generado por el ORM).
 */
router.get('/', async (req, res, next) => {
  try {
    const { page, limit, offset } = parseParametrosPaginacion(req.query);

    // --- Construccion dinamica del WHERE ---
    // Solo se agregan las condiciones cuyo parametro fue enviado.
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

    const totalPaginas = count === 0 ? 0 : Math.ceil(count / limit);

    res.set('X-Total-Count', String(count)); // expuesta al frontend por CORS
    res.status(200).json({
      data: rows,
      meta: {
        page, limit, total: count, totalPaginas,
        tieneSiguiente: page < totalPaginas,
        tieneAnterior: page > 1 && count > 0,
        filtrosAplicados: {
          usuarioId: usuarioId ?? null,
          minCalificacion: minCalificacion ?? null,
          publicado: publicado ?? null,
          buscar: req.query.buscar || null
        }
      }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/comentarios — ruta protegida.
 * Las validaciones las ejecuta el MODELO (no la ruta): el ORM lanza
 * ValidationError antes de emitir el INSERT, y se traduce a 422.
 */
router.post('/', auth(TOKEN), async (req, res, next) => {
  try {
    const autor = await Usuario.findByPk(req.body.usuarioId);
    if (!autor) {
      return next(ApiError.notFound(`No existe un usuario con id ${req.body.usuarioId}`));
    }

    const creado = await Comentario.create({
      texto: req.body.texto,
      calificacion: req.body.calificacion,
      usuarioId: req.body.usuarioId
    });

    res.status(201).location(`/api/comentarios/${creado.id}`).json({ data: creado });
  } catch (error) {
    // Traduce los errores de validacion del ORM al 422 del contrato HTTP.
    if (error instanceof ValidationError || error instanceof UniqueConstraintError) {
      return next(ApiError.unprocessable(
        'Los datos enviados no superaron la validacion',
        error.errors.map((e) => ({ campo: e.path, mensaje: e.message }))
      ));
    }
    next(error);
  }
});

module.exports = router;
