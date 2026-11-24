'use strict';

/** Migration : création de la table utilisateurs
 *
 * Dépend de : roles (id_role)
 *
 * ON DELETE sur id_role :
 * RESTRICT — on ne peut pas supprimer un rôle encore attribué à un utilisateur.
 *
 * Le mot_de_passe_hash est TEXT (bcrypt produit des chaînes de longueur variable ~60 chars,
 * mais TEXT est plus sûr si l'algorithme change un jour).
 *
 * email : UNIQUE mais nullable — certains agents peuvent ne pas avoir d'email.
 */

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('utilisateurs', {
      id_utilisateur: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
      },
      nom: {
        type: Sequelize.STRING(100),
        allowNull: false,
      },
      prenom: {
        type: Sequelize.STRING(100),
        allowNull: false,
      },
      email: {
        type: Sequelize.STRING(255),
        allowNull: true,
        unique: true,
      },
      login: {
        type: Sequelize.STRING(100),
        allowNull: false,
        unique: true,
      },
      mot_de_passe_hash: {
        type: Sequelize.TEXT,
        allowNull: false,
      },
      id_role: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'roles',
          key: 'id_role',
        },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      actif: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: true,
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

    // Index sur login (recherche lors de la connexion)
    await queryInterface.addIndex('utilisateurs', ['login'], {
      name: 'idx_utilisateurs_login',
    });

    // Index sur email (vérification unicité)
    await queryInterface.addIndex('utilisateurs', ['email'], {
      name: 'idx_utilisateurs_email',
      where: { email: { [Sequelize.Op.ne]: null } }, // index partiel — seulement les lignes non nulles
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('utilisateurs');
  },
};
