'use strict';

/** Migration : création de la table supports_physiques
 *
 * Pas de dépendances externes.
 * Utilisée par : archive_supports (table de liaison)
 *
 * Cette table référence les supports physiques existants (CD, DVD,
 * disques durs externes, clés USB, etc.) sans les lire automatiquement.
 * L'emplacement permet de retrouver physiquement le support (RG17).
 *
 * reference_support : UNIQUE — identifiant métier du support
 *   (ex: "CD-2018-001", "HDD-EXT-02", etc.)
 */

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('supports_physiques', {
      id_support: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
      },
      type_support: {
        type: Sequelize.STRING(50),
        allowNull: false,
        comment: 'Nature du support : CD, DVD, disque dur externe, clé USB, etc.',
      },
      reference_support: {
        type: Sequelize.STRING(255),
        allowNull: false,
        unique: true,
        comment: 'Identifiant métier unique du support (ex: CD-2018-001)',
      },
      capacite: {
        type: Sequelize.STRING(100),
        allowNull: true,
        comment: 'Capacité indicative : 700 Mo, 4 Go, etc.',
      },
      emplacement: {
        type: Sequelize.TEXT,
        allowNull: false,
        comment: 'Localisation physique du support pour le retrouver',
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

    await queryInterface.addIndex('supports_physiques', ['reference_support'], {
      name: 'idx_supports_reference',
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('supports_physiques');
  },
};
