'use strict';

const express = require('express');
const { Op, literal } = require('sequelize');
const { Usuario, Comentario } = require('../models');
const ApiError = require('../utils/ApiError');
const { parseParametrosPaginacion } = require('../utils/paginate');
const { construirOrden, parseBooleano } = require('../utils/ordenamiento');

const router = express.Router();

const CAMPOS_ORDENABLES = ['nombre', 'ciudad', 'createdAt', 'id'];

/**
 * CONSULTA 2 — Usuarios con el conteo de sus comentarios (agregacion sobre
 * la relacion uno-a-muchos), con filtros y ordenamiento.
 *
 * GET /api/usuarios
 *   ?ciudad=Bogota   &activo=true
 *   &ordenarPor=nombre&orden=asc
 *   &page=1&limit=10
 */
router.get('/', async (req, res, next) => {
  try {
    const { page, limit, offset } = parseParametrosPaginacion(req.query);

    const where = {};
    if (req.query.ciudad) where.ciudad = { [Op.like]: `%${req.query.ciudad}%` };

    const activo = parseBooleano(req.query.activo, 'activo');
    if (activo !== undefined) where.activo = activo;

    const total = await Usuario.count({ where });

    const usuarios = await Usuario.findAll({
      where,
      attributes: {
        // Subconsulta correlacionada: cuenta los comentarios de cada usuario
        // sin traerlos todos a memoria.
        include: [[
          literal('(SELECT COUNT(*) FROM comentarios WHERE comentarios.usuarioId = Usuario.id)'),
          'totalComentarios'
        ]]
      },
      order: construirOrden(req.query, CAMPOS_ORDENABLES, 'nombre'),
      limit,
      offset
    });

    const totalPaginas = total === 0 ? 0 : Math.ceil(total / limit);

    res.set('X-Total-Count', String(total));
    res.status(200).json({
      data: usuarios,
      meta: { page, limit, total, totalPaginas,
              tieneSiguiente: page < totalPaginas,
              tieneAnterior: page > 1 && total > 0 }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/usuarios/:id — un usuario con sus comentarios publicados.
 * Demuestra la navegacion del lado "uno" hacia el lado "muchos".
 */
router.get('/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) {
      return next(ApiError.badRequest("El parametro 'id' debe ser un entero positivo"));
    }

    const usuario = await Usuario.findByPk(id, {
      include: [{
        model: Comentario,
        as: 'comentarios',
        where: { publicado: true },
        required: false,             // LEFT JOIN: incluye usuarios sin comentarios
        attributes: ['id', 'texto', 'calificacion', 'createdAt']
      }],
      order: [[{ model: Comentario, as: 'comentarios' }, 'calificacion', 'DESC']]
    });

    if (!usuario) {
      return next(ApiError.notFound(`No existe un usuario con id ${id}`));
    }

    res.status(200).json({ data: usuario });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
