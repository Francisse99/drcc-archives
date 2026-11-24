'use strict';

/** Migration : création de la table archives
 *
 * Dépend de : categories (id_categorie), utilisateurs (id_utilisateur)
 *
 * date_production : DATEONLY (DATE en SQL), nullable.
 *   Certaines archives anciennes ont une date de production inconnue (RG08).
 *
 * id_utilisateur : représente l'agent qui a enregistré l'archive,
 *   PAS nécessairement le producteur du contenu.
 *   ON DELETE RESTRICT : on ne peut pas supprimer un utilisateur qui a
 *   des archives à son nom.
 *
 * id_categorie : ON DELETE RESTRICT : conforme à RG13.
 *
 * type_contenu : valeur libre (photo, vidéo, audio, document, autre…).
 *   Distinct de la catégorie (RG07).
 */

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('archives', {
      id_archive: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
      },
      titre: {
        type: Sequelize.STRING(255),
        allowNull: false,
      },
      date_production: {
        type: Sequelize.DATEONLY,
        allowNull: true,
      },
      description: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      type_contenu: {
        type: Sequelize.STRING(50),
        allowNull: false,
      },
      id_categorie: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'categories',
          key: 'id_categorie',
        },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      id_utilisateur: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'utilisateurs',
          key: 'id_utilisateur',
        },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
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

    // Index sur titre — recherche plein texte basique (RG16)
    await queryInterface.addIndex('archives', ['titre'], {
      name: 'idx_archives_titre',
    });

    // Index sur date_production — filtrage par date (RG16)
    await queryInterface.addIndex('archives', ['date_production'], {
      name: 'idx_archives_date_production',
    });

    // Index sur id_categorie — filtrage par catégorie (RG16)
    await queryInterface.addIndex('archives', ['id_categorie'], {
      name: 'idx_archives_categorie',
    });

    // Index sur type_contenu — filtrage par type (RG16)
    await queryInterface.addIndex('archives', ['type_contenu'], {
      name: 'idx_archives_type_contenu',
    });

    // Index sur created_at — tri par date d'enregistrement
    await queryInterface.addIndex('archives', ['created_at'], {
      name: 'idx_archives_created_at',
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('archives');
  },
};
