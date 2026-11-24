'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('utilisateur_permissions', {
      id_utilisateur: {
        type: Sequelize.INTEGER,
        allowNull: false,
        primaryKey: true,
        references: {
          model: 'utilisateurs',
          key: 'id_utilisateur',
        },
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
      },
      id_permission: {
        type: Sequelize.INTEGER,
        allowNull: false,
        primaryKey: true,
        references: {
          model: 'permissions',
          key: 'id_permission',
        },
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
      },
      accorde_par: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'utilisateurs',
          key: 'id_utilisateur',
        },
        onDelete: 'RESTRICT',
        onUpdate: 'CASCADE',
      },
      date_attribution: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.fn('NOW'),
      },
    });

    await queryInterface.addIndex('utilisateur_permissions', ['id_utilisateur'], {
      name: 'idx_utilisateur_permissions_utilisateur',
    });

    await queryInterface.addIndex('utilisateur_permissions', ['id_permission'], {
      name: 'idx_utilisateur_permissions_permission',
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('utilisateur_permissions');
  },
};
