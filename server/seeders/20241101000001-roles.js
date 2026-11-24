'use strict';

/**
 * Seeder : insertion des rôles ADMIN et AGENT.
 *
 * IDEMPOTENCE :
 * Ce seeder vérifie si les rôles existent avant d'insérer.
 * Son exécution répétée ne crée pas de doublons.
 *
 * POURQUOI ICI ET PAS DANS UNE MIGRATION ?
 * Les migrations définissent la STRUCTURE (tables, colonnes, contraintes).
 * Les seeders définissent les DONNÉES initiales.
 * On ne mélange jamais les deux : une migration de données est difficile à annuler.
 */

module.exports = {
  async up(queryInterface) {
    // Vérifie si les rôles existent déjà (idempotence)
    const rolesExistants = await queryInterface.sequelize.query(
      "SELECT nom FROM roles WHERE nom IN ('ADMIN', 'AGENT')",
      { type: queryInterface.sequelize.QueryTypes.SELECT }
    );

    const nomsExistants = rolesExistants.map((r) => r.nom);
    const aInserer = [];

    if (!nomsExistants.includes('ADMIN')) {
      aInserer.push({ nom: 'ADMIN' });
    }
    if (!nomsExistants.includes('AGENT')) {
      aInserer.push({ nom: 'AGENT' });
    }

    if (aInserer.length > 0) {
      await queryInterface.bulkInsert('roles', aInserer, {});
    }
  },

  async down(queryInterface) {
    // Supprime les rôles seulement s'ils n'ont pas d'utilisateurs associés
    // (la contrainte RESTRICT en DB le garantit de toute façon)
    await queryInterface.bulkDelete('roles', { nom: ['ADMIN', 'AGENT'] }, {});
  },
};
