'use strict';

/**
 * models/supportPhysique.js
 *
 * Modèle SupportPhysique — correspond à la table `supports_physiques`.
 *
 * Ce modèle représente les supports de stockage physiques existants
 * (CD, DVD, disque dur externe, clé USB, etc.) de la DRCC.
 *
 * L'application ne lit pas ces supports automatiquement.
 * Elle enregistre uniquement leurs métadonnées et leur emplacement
 * pour permettre leur localisation physique (RG09, RG10).
 *
 * ASSOCIATIONS :
 * Associé à plusieurs Archives (belongsToMany via archive_supports).
 */

const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class SupportPhysique extends Model {
    static associate(models) {
      SupportPhysique.belongsToMany(models.Archive, {
        through: models.ArchiveSupport,
        foreignKey: 'id_support',
        otherKey: 'id_archive',
        as: 'archives',
      });
    }
  }

  SupportPhysique.init(
    {
      id_support: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
      },
      type_support: {
        type: DataTypes.STRING(50),
        allowNull: false,
        validate: {
          notEmpty: { msg: 'Le type de support est requis' },
        },
      },
      reference_support: {
        type: DataTypes.STRING(255),
        allowNull: false,
        unique: { msg: 'Cette référence de support existe déjà' },
        validate: {
          notEmpty: { msg: 'La référence du support est requise' },
        },
      },
      capacite: {
        type: DataTypes.STRING(100),
        allowNull: true,
      },
      emplacement: {
        type: DataTypes.TEXT,
        allowNull: false,
        validate: {
          notEmpty: { msg: 'L\'emplacement du support est requis' },
        },
      },
    },
    {
      sequelize,
      modelName: 'SupportPhysique',
      tableName: 'supports_physiques',
      timestamps: true,
      underscored: true,
    }
  );

  return SupportPhysique;
};
