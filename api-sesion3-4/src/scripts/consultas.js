'use strict';

/**
 * Demostracion de las DOS consultas con filtros y ordenamiento que exige la
 * guia, ejecutadas directamente contra el ORM (sin pasar por HTTP).
 *
 * Ejecutar con:  npm run consultas
 * El SQL que Sequelize genera se imprime marcado como [SQL].
 */

const { Op, literal } = require('sequelize');
const { sequelize, Usuario, Comentario } = require('../models');

function titulo(t) {
  console.log('\n' + '='.repeat(78) + '\n' + t + '\n' + '='.repeat(78));
}

async function main() {
  // -------------------------------------------------------------------------
  titulo('CONSULTA 1 — Comentarios publicados con calificacion >= 4,\n' +
         '             ordenados por calificacion DESC y fecha DESC,\n' +
         '             incluyendo el autor (relacion uno-a-muchos).');
  // -------------------------------------------------------------------------
  const consulta1 = await Comentario.findAll({
    where: {
      publicado: true,
      calificacion: { [Op.gte]: 4 }
    },
    include: [{ model: Usuario, as: 'autor', attributes: ['nombre', 'ciudad'] }],
    order: [['calificacion', 'DESC'], ['createdAt', 'DESC']],
    limit: 5
  });

  console.log('\nResultado:');
  consulta1.forEach((c) => {
    console.log(`  [${c.calificacion}/5] ${c.autor.nombre} (${c.autor.ciudad}): ${c.texto}`);
  });
  console.log(`  -> ${consulta1.length} filas`);

  // -------------------------------------------------------------------------
  titulo('CONSULTA 2 — Usuarios ACTIVOS con el conteo de sus comentarios\n' +
         '             (agregacion sobre la relacion uno-a-muchos),\n' +
         '             ordenados alfabeticamente por nombre ASC.');
  // -------------------------------------------------------------------------
  const consulta2 = await Usuario.findAll({
    where: { activo: true },   // filtro
    attributes: {
      include: [[
        literal('(SELECT COUNT(*) FROM comentarios WHERE comentarios.usuarioId = Usuario.id)'),
        'totalComentarios'
      ]]
    },
    order: [['nombre', 'ASC']]
  });

  console.log('\nResultado:');
  consulta2.forEach((u) => {
    console.log(`  ${u.nombre.padEnd(16)} ${u.ciudad.padEnd(13)} comentarios: ${u.get('totalComentarios')}`);
  });
  console.log(`  -> ${consulta2.length} filas`);

  await sequelize.close();
}

main().catch((e) => { console.error(e); process.exit(1); });
