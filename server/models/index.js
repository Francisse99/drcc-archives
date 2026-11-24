'use strict';

/**
 * models/index.js
 *
 * Point d'entrée de tous les modèles Sequelize.
 *
 * RÔLE :
 * 1. Importe l'instance Sequelize depuis config/database.js (correction C1 de l'audit).
 * 2. Charge automatiquement tous les fichiers .js du dossier models/ (sauf index.js lui-même).
 * 3. Appelle la méthode associate() de chaque modèle pour établir les relations.
 * 4. Exporte l'objet `db` qui contient tous les modèles + l'instance sequelize.
 *
 * UTILISATION dans le reste de l'application :
 *   const { Archive, Categorie, Utilisateur } = require('./models');
 *   const { sequelize } = require('./models');
 */

const fs = require('fs');
const path = require('path');
const sequelize = require('../config/database');
const { DataTypes } = require('sequelize');

const db = {};

// Charge tous les fichiers .js du dossier models/ sauf index.js et les fichiers de test
fs.readdirSync(__dirname)
  .filter((file) => {
    return (
      file.indexOf('.') !== 0 &&
      file !== 'index.js' &&
      file.slice(-3) === '.js' &&
      !file.includes('.test.js')
    );
  })
  .forEach((file) => {
    // Chaque modèle exporte une fonction qui reçoit (sequelize, DataTypes)
    const modelDefinition = require(path.join(__dirname, file));
    const model = modelDefinition(sequelize, DataTypes);
    db[model.name] = model;
  });

// Établit les associations entre modèles (clés étrangères, relations)
Object.keys(db).forEach((modelName) => {
  if (db[modelName].associate) {
    db[modelName].associate(db);
  }
});

// Exporte l'instance sequelize pour les migrations et les tests
db.sequelize = sequelize;
db.Sequelize = require('sequelize');

module.exports = db;
