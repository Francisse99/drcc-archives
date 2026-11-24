'use strict';

/** Migration : création de la table fichiers_numeriques
 *
 * Dépend de : archives (id_archive)
 *
 * ON DELETE CASCADE sur id_archive :
 *   Si une archive est un jour supprimée (décision future), ses fichiers
 *   numériques seront également supprimés. Les fichiers sans archive
 *   n'ont aucun sens métier.
 *
 * chemin_stockage : chemin RELATIF depuis la racine du dossier storage/.
 *   On ne stocke jamais de chemin absolu pour permettre la portabilité.
 *
 * taille : BIGINT pour supporter des fichiers volumineux (vidéos HD > 2 Go).
 *   CHECK taille >= 0 empêche les valeurs négatives.
 *
 * date_importation : horodatage de l'import, distinct de created_at.
 *   created_at = quand l'enregistrement BDD a été créé.
 *   date_importation = quand le fichier physique a été importé (peut différer
 *   si l'enregistrement est fait en différé).
 *
 * mime_type : type MIME détecté à l'import (image/jpeg, video/mp4, etc.).
 *   Utile pour le frontend pour choisir le bon visualiseur.
 */

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('fichiers_numeriques', {
      id_fichier: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
      },
      id_archive: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'archives',
          key: 'id_archive',
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      nom_fichier: {
        type: Sequelize.STRING(255),
        allowNull: false,
        comment: 'Nom original du fichier tel que fourni par l\'utilisateur',
      },
      extension: {
        type: Sequelize.STRING(20),
        allowNull: true,
      },
      mime_type: {
        type: Sequelize.STRING(100),
        allowNull: true,
      },
      taille: {
        type: Sequelize.BIGINT,
        allowNull: false,
        defaultValue: 0,
      },
      chemin_stockage: {
        type: Sequelize.TEXT,
        allowNull: false,
        comment: 'Chemin relatif depuis la racine du dossier storage/',
      },
      date_importation: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
    });

    // Index sur id_archive — récupération de tous les fichiers d'une archive
    await queryInterface.addIndex('fichiers_numeriques', ['id_archive'], {
      name: 'idx_fichiers_archive',
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('fichiers_numeriques');
  },
};
