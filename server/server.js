'use strict';

/**
 * server.js
 *
 * Point d'entrée de l'application.
 * Son seul rôle : vérifier la connexion DB, puis démarrer le serveur HTTP.
 *
 * SÉPARATION DES RESPONSABILITÉS :
 * Toute la configuration Express est dans app.js.
 * server.js se contente de "brancher" app.js sur un port réseau.
 */

require('dotenv').config();

const app = require('./app');
const sequelize = require('./config/database');

const PORT = process.env.PORT || 3000;
const NODE_ENV = process.env.NODE_ENV || 'development';

async function startServer() {
  try {
    // Vérifie que PostgreSQL est accessible avant de démarrer le serveur
    await sequelize.authenticate();
    console.log('✅  Connexion PostgreSQL établie avec succès');

    app.listen(PORT, () => {
      console.log('─────────────────────────────────────────');
      console.log(`🚀  Serveur DRCC démarré`);
      console.log(`    URL       : http://localhost:${PORT}`);
      console.log(`    Santé     : http://localhost:${PORT}/api/v1/health`);
      console.log(`    Swagger   : http://localhost:${PORT}/api-docs`);
      console.log(`    Env       : ${NODE_ENV}`);
      console.log('─────────────────────────────────────────');
    });
  } catch (error) {
    console.error('❌  Impossible de démarrer le serveur :');
    console.error(`    ${error.message}`);
    console.error('    Vérifiez les variables DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD dans .env');
    process.exit(1);
  }
}

startServer();
