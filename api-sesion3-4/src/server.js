'use strict';

const app = require('./app');
const { sequelize } = require('./models');

const PUERTO = process.env.PORT || 3000;

async function iniciar() {
  // Verifica la conexion y crea las tablas si no existen.
  await sequelize.authenticate();
  await sequelize.sync();

  app.listen(PUERTO, () => {
    console.log(`Servidor escuchando en http://localhost:${PUERTO}`);
    console.log('CORS habilitado para http://localhost:5173');
  });
}

iniciar().catch((e) => {
  console.error('No fue posible iniciar el servidor:', e);
  process.exit(1);
});
