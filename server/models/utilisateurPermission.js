'use strict';

/**
 * models/utilisateurPermission.js
 *
 * Modèle de jonction UtilisateurPermission — correspond à la table `utilisateur_permissions`.
 *
 * Associe un utilisateur (AGENT) à une ou plusieurs permissions individuelles.
 * L'ADMIN n'a pas de lignes dans cette table : ses droits sont implicites (bypass total).
 *
 * Colonnes clés :
 *   - id_utilisateur  : FK → utilisateurs (bénéficiaire de la permission)
 *   - id_permission   : FK → permissions
 *   - accorde_par     : FK → utilisateurs (l'ADMIN qui a accordé cette permission)
 *   - date_attribution : Date à laquelle la permission a été accordée
 */

const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class UtilisateurPermission extends Model {
    static associate() {
      // Les associations sont gérées via Permission.belongsToMany et Utilisateur.belongsToMany
    }
  }

  UtilisateurPermission.init(
    {
      id_utilisateur: {
        type: DataTypes.INTEGER,
        allowNull: false,
        primaryKey: true,
        references: {
          model: 'utilisateurs',
          key: 'id_utilisateur',
        },
      },
      id_permission: {
        type: DataTypes.INTEGER,
        allowNull: false,
        primaryKey: true,
        references: {
          model: 'permissions',
          key: 'id_permission',
        },
      },
      accorde_par: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
          model: 'utilisateurs',
          key: 'id_utilisateur',
        },
      },
      date_attribution: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
      },
    },
    {
      sequelize,
      modelName: 'UtilisateurPermission',
      tableName: 'utilisateur_permissions',
      timestamps: false,
    }
  );

  return UtilisateurPermission;
};
