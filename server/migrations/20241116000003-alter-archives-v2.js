'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  /**
   * Modifications de la table `archives` pour la V2 :
   *  1. Renommer created_at → date_creation
   *  2. Renommer updated_at → date_modification
   *  3. Ajouter deleted_at (soft delete)
   *  4. Ajouter supprime_par (FK → utilisateurs)
   *  5. Ajouter un index sur deleted_at
   */
  async up(queryInterface, Sequelize) {
    // 1. Renommage des colonnes de timestamps
    await queryInterface.renameColumn('archives', 'created_at', 'date_creation');
    await queryInterface.renameColumn('archives', 'updated_at', 'date_modification');

    // 2. Ajout de la colonne soft delete
    await queryInterface.addColumn('archives', 'deleted_at', {
      type: Sequelize.DATE,
      allowNull: true,
      defaultValue: null,
    });

    // 3. Ajout de la colonne supprime_par (NULL par défaut : non supprimée)
    await queryInterface.addColumn('archives', 'supprime_par', {
      type: Sequelize.INTEGER,
      allowNull: true,
      defaultValue: null,
      references: {
        model: 'utilisateurs',
        key: 'id_utilisateur',
      },
      onDelete: 'SET NULL',
      onUpdate: 'CASCADE',
    });

    // 4. Index sur deleted_at pour accélérer le filtre paranoid
    await queryInterface.addIndex('archives', ['deleted_at'], {
      name: 'idx_archives_deleted_at',
    });
  },

  async down(queryInterface) {
    // Retirer dans l'ordre inverse
    await queryInterface.removeIndex('archives', 'idx_archives_deleted_at');
    await queryInterface.removeColumn('archives', 'supprime_par');
    await queryInterface.removeColumn('archives', 'deleted_at');
    await queryInterface.renameColumn('archives', 'date_modification', 'updated_at');
    await queryInterface.renameColumn('archives', 'date_creation', 'created_at');
  },
};
