'use strict';

/** Migration : création de la table roles
 *
 * Première table créée car tous les utilisateurs en dépendent.
 * Pas de timestamps (created_at / updated_at) : les rôles sont des données
 * système stables (ADMIN, AGENT) qui n'ont pas besoin d'horodatage.
 */

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('roles', {
      id_role: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
      },
      nom: {
        type: Sequelize.STRING(50),
        allowNull: false,
        unique: true,
      },
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('roles');
  },
};
