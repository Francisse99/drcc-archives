'use strict';

/**
 * models/motCle.js
 *
 * Modèle MotCle — correspond à la table `mots_cles`.
 *
 * Les mots-clés forment un référentiel partagé entre toutes les archives.
 * Avant de créer un mot-clé, on vérifie s'il existe déjà (libelle UNIQUE)
 * et on le réutilise. Cela évite les doublons ("photographie" et "Photographie").
 *
 * ASSOCIATIONS :
 * Associé à plusieurs Archives (belongsToMany via archive_mots_cles).
 */

const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class MotCle extends Model {
    static associate(models) {
      MotCle.belongsToMany(models.Archive, {
        through: models.ArchiveMotCle,
        foreignKey: 'id_mot_cle',
        otherKey: 'id_archive',
        as: 'archives',
      });
    }
  }

  MotCle.init(
    {
      id_mot_cle: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
      },
      libelle: {
        type: DataTypes.STRING(100),
        allowNull: false,
        unique: { msg: 'Ce mot-clé existe déjà' },
        validate: {
          notEmpty: { msg: 'Le libellé du mot-clé est requis' },
          len: { args: [2, 100], msg: 'Le mot-clé doit comporter entre 2 et 100 caractères' },
        },
      },
    },
    {
      sequelize,
      modelName: 'MotCle',
      tableName: 'mots_cles',
      timestamps: true,
      underscored: true,
    }
  );

  return MotCle;
};
