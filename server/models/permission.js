'use strict';

/**
 * models/permission.js
 *
 * Modèle Permission — correspond à la table `permissions`.
 *
 * Les 4 codes de permission définis (V2) :
 *   - archive.read   : Consulter, rechercher et télécharger les archives
 *   - archive.create : Enregistrer une nouvelle archive et importer des fichiers
 *   - archive.update : Modifier une archive existante et gérer ses supports physiques
 *   - archive.delete : Effectuer la suppression logique d'une archive
 *
 * RG19 : archive.read est un prérequis pour archive.create, archive.update et archive.delete.
 * RG28 : Retirer archive.read retire automatiquement toutes les autres permissions.
 */

const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Permission extends Model {
    static associate(models) {
      // Une permission peut être accordée à plusieurs utilisateurs (N-N)
      Permission.belongsToMany(models.Utilisateur, {
        through: models.UtilisateurPermission,
        foreignKey: 'id_permission',
        otherKey: 'id_utilisateur',
        as: 'utilisateurs',
      });
    }
  }

  Permission.init(
    {
      id_permission: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
      },
      code: {
        type: DataTypes.STRING(100),
        allowNull: false,
        unique: true,
        validate: {
          notEmpty: { msg: 'Le code de permission est requis' },
        },
      },
      nom: {
        type: DataTypes.STRING(100),
        allowNull: false,
        validate: {
          notEmpty: { msg: 'Le nom de la permission est requis' },
        },
      },
      description: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
    },
    {
      sequelize,
      modelName: 'Permission',
      tableName: 'permissions',
      timestamps: true,
      underscored: true,
    }
  );

  return Permission;
};
