'use strict';

/** Migration : création de la table de liaison archive_mots_cles
 *
 * Dépend de : archives (id_archive), mots_cles (id_mot_cle)
 *
 * Clé primaire composée : (id_archive, id_mot_cle)
 *   Un mot-clé donné ne peut être associé qu'une fois à une même archive.
 *
 * ON DELETE CASCADE sur les deux clés étrangères :
 *   - Si une archive est supprimée → ses associations de mots-clés sont supprimées.
 *   - Si un mot-clé est supprimé → ses associations sont supprimées.
 *
 * Pas de timestamps.
 */

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('archive_mots_cles', {
      id_archive: {
        type: Sequelize.INTEGER,
        allowNull: false,
        primaryKey: true,
        references: {
          model: 'archives',
          key: 'id_archive',
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      id_mot_cle: {
        type: Sequelize.INTEGER,
        allowNull: false,
        primaryKey: true,
        references: {
          model: 'mots_cles',
          key: 'id_mot_cle',
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
    });

    await queryInterface.addIndex('archive_mots_cles', ['id_mot_cle'], {
      name: 'idx_archive_mots_cles_mot',
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('archive_mots_cles');
  },
};
