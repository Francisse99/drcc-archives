'use strict';

/**
 * models/archiveMotCle.js
 *
 * Modèle de liaison ArchiveMotCle — table `archive_mots_cles`.
 *
 * Table de liaison entre archives et mots_cles.
 * Clé primaire composée : (id_archive, id_mot_cle).
 * Pas de timestamps.
 */

const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class ArchiveMotCle extends Model {
    static associate() {
      // Associations déclarées dans Archive et MotCle via belongsToMany.
    }
  }

  ArchiveMotCle.init(
    {
      id_archive: {
        type: DataTypes.INTEGER,
        allowNull: false,
        primaryKey: true,
      },
      id_mot_cle: {
        type: DataTypes.INTEGER,
        allowNull: false,
        primaryKey: true,
      },
    },
    {
      sequelize,
      modelName: 'ArchiveMotCle',
      tableName: 'archive_mots_cles',
      timestamps: false,
      underscored: true,
    }
  );

  return ArchiveMotCle;
};
