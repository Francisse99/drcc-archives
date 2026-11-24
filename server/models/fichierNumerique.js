'use strict';

/**
 * models/fichierNumerique.js
 *
 * Modèle FichierNumerique — correspond à la table `fichiers_numeriques`.
 *
 * IMPORTANT :
 * chemin_stockage est un chemin RELATIF depuis la racine de storage/.
 * Il ne doit JAMAIS être exposé directement dans une réponse API publique.
 * Le controller de téléchargement construira le chemin absolu côté serveur.
 *
 * ASSOCIATIONS :
 * Appartient à une Archive (belongsTo).
 */

const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class FichierNumerique extends Model {
    static associate(models) {
      FichierNumerique.belongsTo(models.Archive, {
        foreignKey: 'id_archive',
        as: 'archive',
      });
    }
  }

  FichierNumerique.init(
    {
      id_fichier: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
      },
      id_archive: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      nom_fichier: {
        type: DataTypes.STRING(255),
        allowNull: false,
        validate: {
          notEmpty: { msg: 'Le nom du fichier est requis' },
        },
      },
      extension: {
        type: DataTypes.STRING(20),
        allowNull: true,
      },
      mime_type: {
        type: DataTypes.STRING(100),
        allowNull: true,
      },
      taille: {
        type: DataTypes.BIGINT,
        allowNull: false,
        defaultValue: 0,
        validate: {
          min: { args: [0], msg: 'La taille du fichier doit être positive ou nulle' },
        },
      },
      chemin_stockage: {
        type: DataTypes.TEXT,
        allowNull: false,
        // NE PAS exposer dans les réponses publiques
      },
      date_importation: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
      },
    },
    {
      sequelize,
      modelName: 'FichierNumerique',
      tableName: 'fichiers_numeriques',
      timestamps: true,
      underscored: true,
    }
  );

  return FichierNumerique;
};
