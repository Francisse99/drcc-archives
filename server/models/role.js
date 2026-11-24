'use strict';

/**
 * models/role.js
 *
 * Modèle Role — correspond à la table `roles`.
 *
 * RÔLE DANS L'APPLICATION :
 * Détermine ce qu'un utilisateur peut faire. Deux rôles : ADMIN et AGENT.
 * Toute la logique d'autorisation est dans les middlewares, pas ici.
 *
 * ASSOCIATIONS :
 * Un rôle → plusieurs utilisateurs (hasMany).
 */

const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Role extends Model {
    static associate(models) {
      // Un rôle est attribué à plusieurs utilisateurs
      Role.hasMany(models.Utilisateur, {
        foreignKey: 'id_role',
        as: 'utilisateurs',
      });
    }
  }

  Role.init(
    {
      id_role: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
      },
      nom: {
        type: DataTypes.STRING(50),
        allowNull: false,
        unique: true,
        validate: {
          notEmpty: { msg: 'Le nom du rôle ne peut pas être vide' },
          len: { args: [2, 50], msg: 'Le nom du rôle doit comporter entre 2 et 50 caractères' },
        },
      },
    },
    {
      sequelize,
      modelName: 'Role',
      tableName: 'roles',
      timestamps: false,    // Pas de created_at / updated_at pour les rôles
      underscored: true,
    }
  );

  return Role;
};
