'use strict';

/** Migration : création de la table de liaison archive_supports
 *
 * Dépend de : archives (id_archive), supports_physiques (id_support)
 *
 * Clé primaire composée : (id_archive, id_support)
 *   Garantit qu'une même archive ne peut être associée qu'une seule fois
 *   au même support physique.
 *
 * ON DELETE sur id_archive : CASCADE
 *   Si une archive est supprimée, ses associations de support le sont aussi.
 *
 * ON DELETE sur id_support : RESTRICT
 *   On ne peut pas supprimer un support encore associé à des archives.
 *   Il faut d'abord dissocier les archives du support.
 *
 * Pas de timestamps : table de liaison pure, sans données temporelles.
 */

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('archive_supports', {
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
      id_support: {
        type: Sequelize.INTEGER,
        allowNull: false,
        primaryKey: true,
        references: {
          model: 'supports_physiques',
          key: 'id_support',
        },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
    });

    await queryInterface.addIndex('archive_supports', ['id_support'], {
      name: 'idx_archive_supports_support',
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('archive_supports');
  },
};
