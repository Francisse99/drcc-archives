'use strict';

/**
 * models/archiveSupport.js
 *
 * Modèle de liaison ArchiveSupport — table `archive_supports`.
 *
 * POURQUOI UN MODÈLE EXPLICITE POUR UNE TABLE DE LIAISON ?
 * Sequelize peut gérer les relations N-N avec juste un nom de table
 * (`through: 'archive_supports'`). Mais créer un modèle explicite permet :
 * 1. D'accéder directement à la table de liaison pour des requêtes spécifiques.
 * 2. D'ajouter facilement des attributs à la liaison dans le futur.
 * 3. D'avoir un contrôle total sur les migrations.
 *
 * Pas de timestamps (table de liaison pure).
 */

const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class ArchiveSupport extends Model {
    static associate() {
      // Les associations sont déclarées dans Archive et SupportPhysique
      // via belongsToMany. Pas d'association supplémentaire ici.
    }
  }

  ArchiveSupport.init(
    {
      id_archive: {
        type: DataTypes.INTEGER,
        allowNull: false,
        primaryKey: true,
      },
      id_support: {
        type: DataTypes.INTEGER,
        allowNull: false,
        primaryKey: true,
      },
    },
    {
      sequelize,
      modelName: 'ArchiveSupport',
      tableName: 'archive_supports',
      timestamps: false,
      underscored: true,
    }
  );

  return ArchiveSupport;
};
