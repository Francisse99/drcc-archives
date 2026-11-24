'use strict';

/**
 * models/categorie.js
 *
 * Modèle Categorie — correspond à la table `categories`.
 *
 * RÈGLE MÉTIER RG13 :
 * Une catégorie utilisée par des archives ne peut PAS être supprimée.
 * Elle peut être désactivée (actif = false). Le service categorie vérifiera
 * cette contrainte avant toute tentative de suppression.
 *
 * ASSOCIATIONS :
 * Une catégorie contient plusieurs archives (hasMany).
 */

const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Categorie extends Model {
    static associate(models) {
      Categorie.hasMany(models.Archive, {
        foreignKey: 'id_categorie',
        as: 'archives',
      });
    }
  }

  Categorie.init(
    {
      id_categorie: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
      },
      nom: {
        type: DataTypes.STRING(100),
        allowNull: false,
        unique: { msg: 'Une catégorie avec ce nom existe déjà' },
        validate: {
          notEmpty: { msg: 'Le nom de la catégorie est requis' },
          len: { args: [2, 100], msg: 'Le nom doit comporter entre 2 et 100 caractères' },
        },
      },
      description: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      actif: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true,
      },
    },
    {
      sequelize,
      modelName: 'Categorie',
      tableName: 'categories',
      timestamps: true,
      underscored: true,
    }
  );

  return Categorie;
};
