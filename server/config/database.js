'use strict';

/**
 * config/database.js
 *
 * Crée et exporte l'instance Sequelize unique de l'application.
 *
 * POURQUOI UN FICHIER SÉPARÉ ?
 * Tous les modèles, services et tests importeront cet objet.
 * S'il y avait plusieurs instances, Sequelize perdrait le suivi des associations.
 * Un seul export = une seule connexion réutilisée partout (pool de connexions).
 *
 * POOL DE CONNEXIONS :
 * Sequelize maintient un pool de connexions ouvertes vers PostgreSQL.
 * Plutôt qu'ouvrir/fermer une connexion à chaque requête (coûteux),
 * il réutilise des connexions existantes.
 */

require('dotenv').config();
const { Sequelize } = require('sequelize');

const env = process.env.NODE_ENV || 'development';
const configFile = require('./config');
const config = configFile[env];

const sequelize = new Sequelize(config.database, config.username, config.password, {
  host: config.host,
  port: config.port,
  dialect: config.dialect,

  // Logging : affiche les requêtes SQL en développement, désactivé en production.
  logging: env === 'development' ? (msg) => console.log(`[SQL] ${msg}`) : false,

  // Pool de connexions PostgreSQL
  pool: {
    max: 10,     // Maximum de connexions simultanées
    min: 0,      // Minimum maintenu en veille
    acquire: 30000, // Délai max (ms) pour obtenir une connexion
    idle: 10000,    // Délai avant de fermer une connexion inactive
  },

  // Indique à Sequelize que les colonnes sont en snake_case dans la DB
  define: {
    underscored: true,
    timestamps: true,
  },
});

module.exports = sequelize;
