'use strict';

/**
 * models/utilisateur.js
 *
 * Modèle Utilisateur — correspond à la table `utilisateurs`.
 *
 * SÉCURITÉ IMPORTANTE :
 * La méthode toJSON() est surchargée pour exclure systématiquement
 * mot_de_passe_hash de toutes les réponses JSON.
 * Cela empêche toute fuite accidentelle du hash du mot de passe.
 *
 * ASSOCIATIONS :
 * - Appartient à un Role (belongsTo)
 * - A enregistré plusieurs Archives (hasMany)
 */

const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Utilisateur extends Model {

    /**
     * SURCHARGE toJSON — CRITIQUE POUR LA SÉCURITÉ
     * Toutes les sérialisations JSON de cet objet (res.json(), JSON.stringify())
     * appelleront cette méthode. Elle supprime le hash avant l'envoi.
     */
    toJSON() {
      const values = super.toJSON();
      delete values.mot_de_passe_hash;
      return values;
    }

    static associate(models) {
      // Un utilisateur appartient à un rôle
      Utilisateur.belongsTo(models.Role, {
        foreignKey: 'id_role',
        as: 'role',
      });

      // Un utilisateur a enregistré plusieurs archives
      Utilisateur.hasMany(models.Archive, {
        foreignKey: 'id_utilisateur',
        as: 'archives',
      });

      // V2 — Un utilisateur (AGENT) peut avoir des permissions individuelles
      Utilisateur.belongsToMany(models.Permission, {
        through: models.UtilisateurPermission,
        foreignKey: 'id_utilisateur',
        otherKey: 'id_permission',
        as: 'permissions',
      });
    }
  }

  Utilisateur.init(
    {
      id_utilisateur: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
      },
      nom: {
        type: DataTypes.STRING(100),
        allowNull: false,
        validate: {
          notEmpty: { msg: 'Le nom est requis' },
          len: { args: [1, 100], msg: 'Le nom ne peut pas dépasser 100 caractères' },
        },
      },
      prenom: {
        type: DataTypes.STRING(100),
        allowNull: true,
        validate: {
          len: { args: [0, 100], msg: 'Le prénom ne peut pas dépasser 100 caractères' },
        },
      },
      email: {
        type: DataTypes.STRING(255),
        allowNull: true,
        unique: { msg: 'Cette adresse email est déjà utilisée' },
        validate: {
          isEmail: { msg: 'L\'adresse email n\'est pas valide' },
        },
      },
      login: {
        type: DataTypes.STRING(100),
        allowNull: false,
        unique: { msg: 'Ce login est déjà utilisé' },
        validate: {
          notEmpty: { msg: 'Le login est requis' },
          len: { args: [3, 100], msg: 'Le login doit comporter entre 3 et 100 caractères' },
        },
      },
      mot_de_passe_hash: {
        type: DataTypes.TEXT,
        allowNull: false,
        // Jamais exposé grâce à toJSON() ci-dessus
      },
      id_role: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      actif: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true,
      },
    },
    {
      sequelize,
      modelName: 'Utilisateur',
      tableName: 'utilisateurs',
      timestamps: true,
      underscored: true,
    }
  );

  return Utilisateur;
};
