"use strict";

/**
 * models/archive.js
 *
 * Modèle Archive — correspond à la table `archives`.
 * C'est la table centrale du système.
 *
 * ASSOCIATIONS (toutes les relations de ce modèle) :
 * - Appartient à une Categorie (belongsTo)
 * - Enregistrée par un Utilisateur (belongsTo)
 * - Supprimée par un Utilisateur (belongsTo, alias supprimePar) — V2
 * - Possède plusieurs FichierNumerique (hasMany)
 * - Associée à plusieurs SupportPhysique (belongsToMany via archive_supports)
 * - Taguée par plusieurs MotCle (belongsToMany via archive_mots_cles)
 *
 * type_contenu vs id_categorie :
 * Ce sont deux notions INDÉPENDANTES.
 * - type_contenu : nature technique du contenu (photo, vidéo, audio, document)
 * - id_categorie : classification thématique ou métier (événement, formation, etc.)
 *
 * V2 — Suppression logique (soft delete) :
 * - paranoid: true  → Sequelize n'effectue pas de DELETE physique ; il positionne deleted_at
 * - deletedAt: 'deleted_at' → nom réel de la colonne en base
 * - Les requêtes courantes excluent automatiquement les archives dont deleted_at IS NOT NULL
 * - Pour inclure les supprimées : { paranoid: false }
 */

const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class Archive extends Model {
    static associate(models) {
      // Une archive appartient à une catégorie
      Archive.belongsTo(models.Categorie, {
        foreignKey: "id_categorie",
        as: "categorie",
      });

      // Une archive a été enregistrée par un utilisateur
      Archive.belongsTo(models.Utilisateur, {
        foreignKey: "id_utilisateur",
        as: "enregistreePar",
      });

      // Une archive peut être supprimée logiquement par un utilisateur (ADMIN)
      Archive.belongsTo(models.Utilisateur, {
        foreignKey: "supprime_par",
        as: "supprimePar",
      });

      // Une archive possède plusieurs fichiers numériques
      Archive.hasMany(models.FichierNumerique, {
        foreignKey: "id_archive",
        as: "fichiers",
      });

      // Une archive est associée à plusieurs supports physiques (N-N)
      Archive.belongsToMany(models.SupportPhysique, {
        through: models.ArchiveSupport,
        foreignKey: "id_archive",
        otherKey: "id_support",
        as: "supports",
      });

      // Une archive est taguée par plusieurs mots-clés (N-N)
      Archive.belongsToMany(models.MotCle, {
        through: models.ArchiveMotCle,
        foreignKey: "id_archive",
        otherKey: "id_mot_cle",
        as: "motsCles",
      });
    }
  }

  Archive.init(
    {
      id_archive: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
      },
      titre: {
        type: DataTypes.STRING(255),
        allowNull: false,
        validate: {
          notEmpty: { msg: "Le titre de l'archive est requis" },
          len: {
            args: [1, 255],
            msg: "Le titre ne peut pas dépasser 255 caractères",
          },
        },
      },
      date_production: {
        type: DataTypes.DATEONLY,
        allowNull: true,
        validate: {
          isDate: { msg: "La date de production doit être une date valide" },
        },
      },
      description: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      type_contenu: {
        type: DataTypes.STRING(50),
        allowNull: false,
        validate: {
          notEmpty: { msg: "Le type de contenu est requis" },
          isIn: {
            args: [["photo", "vidéo", "audio", "document", "autre"]],
            msg: "Le type de contenu doit être : photo, vidéo, audio, document ou autre",
          },
        },
      },
      id_categorie: {
        type: DataTypes.INTEGER,
        allowNull: false,
        validate: {
          notNull: { msg: "La catégorie est obligatoire" },
        },
      },
      id_utilisateur: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      // V2 — Soft delete : identifiant de l'utilisateur qui a effectué la suppression logique
      supprime_par: {
        type: DataTypes.INTEGER,
        allowNull: true,
        defaultValue: null,
      },
    },
    {
      sequelize,
      modelName: "Archive",
      tableName: "archives",
      timestamps: true,
      underscored: true,
      // V2 — Suppression logique (soft delete)
      paranoid: true,
      deletedAt: "deleted_at",
      createdAt: "date_creation",
      updatedAt: "date_modification",
    },
  );

  return Archive;
};
