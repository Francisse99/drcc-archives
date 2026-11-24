'use strict';

/** Migration : création de la table mots_cles
 *
 * Pas de dépendances externes.
 * Utilisée par : archive_mots_cles (table de liaison)
 *
 * libelle : UNIQUE — un mot-clé ne peut exister qu'une fois dans le référentiel.
 *   Avant d'associer un mot-clé à une archive, on vérifie s'il existe déjà
 *   et on le réutilise plutôt que d'en créer un doublon.
 */

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('mots_cles', {
      id_mot_cle: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
      },
      libelle: {
        type: Sequelize.STRING(100),
        allowNull: false,
        unique: true,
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

    // Index sur libelle — recherche d'archives par mot-clé (RG16)
    await queryInterface.addIndex('mots_cles', ['libelle'], {
      name: 'idx_mots_cles_libelle',
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('mots_cles');
  },
};
