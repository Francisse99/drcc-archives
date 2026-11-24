'use strict';

/**
 * Migration : rend la colonne `prenom` de la table `utilisateurs` nullable.
 *
 * La migration d'origine (20241101000002) définit prenom NOT NULL.
 * Cette migration la rend facultative pour permettre la création
 * d'un utilisateur identifié uniquement par son nom de famille.
 *
 * Ne modifie pas la migration d'origine (règle de non-modification).
 */

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.changeColumn('utilisateurs', 'prenom', {
      type: Sequelize.STRING(100),
      allowNull: true,
    });
  },

  async down(queryInterface, Sequelize) {
    // Attention : si des lignes ont prenom=NULL, ce rollback échouera.
    // Mettre à jour ces lignes avant de rollback si nécessaire.
    await queryInterface.changeColumn('utilisateurs', 'prenom', {
      type: Sequelize.STRING(100),
      allowNull: false,
    });
  },
};
