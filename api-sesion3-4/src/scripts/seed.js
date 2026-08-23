'use strict';

/**
 * Puebla la base de datos con datos de prueba.
 * `force: true` recrea las tablas desde cero en cada ejecucion.
 */

const { sequelize, Usuario, Comentario } = require('../models');

const USUARIOS = [
  { nombre: 'Ana Gomez',      correo: 'ana.gomez@umb.edu.co',      ciudad: 'Bogota',     activo: true  },
  { nombre: 'Carlos Rincon',  correo: 'carlos.rincon@umb.edu.co',  ciudad: 'Medellin',   activo: true  },
  { nombre: 'Diana Salazar',  correo: 'diana.salazar@umb.edu.co',  ciudad: 'Cali',       activo: true  },
  { nombre: 'Esteban Pardo',  correo: 'esteban.pardo@umb.edu.co',  ciudad: 'Bogota',     activo: false },
  { nombre: 'Laura Beltran',  correo: 'laura.beltran@umb.edu.co',  ciudad: 'Bucaramanga',activo: true  }
];

const COMENTARIOS = [
  { usuario: 1, texto: 'La documentacion con OpenAPI me ahorro mucho tiempo de integracion', calificacion: 5, publicado: true },
  { usuario: 1, texto: 'El manejo de errores 422 es claro y facil de consumir',             calificacion: 4, publicado: true },
  { usuario: 1, texto: 'Borrador sin terminar sobre el middleware',                          calificacion: 3, publicado: false },
  { usuario: 2, texto: 'La paginacion responde muy rapido incluso con filtros',              calificacion: 5, publicado: true },
  { usuario: 2, texto: 'Faltaria un endpoint de busqueda por texto completo',                calificacion: 3, publicado: true },
  { usuario: 3, texto: 'Excelente separacion entre middleware y rutas',                      calificacion: 5, publicado: true },
  { usuario: 3, texto: 'Tuve problemas con CORS hasta que revise el puerto del frontend',    calificacion: 2, publicado: true },
  { usuario: 4, texto: 'No logre autenticarme, el token no era el correcto',                 calificacion: 1, publicado: true },
  { usuario: 5, texto: 'El modelo ORM con relaciones simplifico mucho las consultas',        calificacion: 5, publicado: true },
  { usuario: 5, texto: 'Sugerencia: exponer la cabecera X-Total-Count',                      calificacion: 4, publicado: true },
  { usuario: 5, texto: 'Comentario en revision, aun no publicado',                           calificacion: 4, publicado: false }
];

async function sembrar() {
  await sequelize.sync({ force: true });   // recrea el esquema
  const creados = await Usuario.bulkCreate(USUARIOS);

  await Comentario.bulkCreate(
    COMENTARIOS.map((c) => ({
      texto: c.texto,
      calificacion: c.calificacion,
      publicado: c.publicado,
      usuarioId: creados[c.usuario - 1].id
    }))
  );

  console.log(`\nBase de datos poblada: ${USUARIOS.length} usuarios, ${COMENTARIOS.length} comentarios.`);
  await sequelize.close();
}

sembrar().catch((e) => { console.error(e); process.exit(1); });
