'use strict';

/**
 * seeders/20241116000001-seed-permissions.js
 *
 * Seeder idempotent — insère les 4 permissions initiales de la V2.
 * Utilise INSERT ... ON CONFLICT (code) DO NOTHING pour être safe à rejouer.
 *
 * Permissions définies :
 *   - archive.read   : Consulter, rechercher et télécharger les archives
 *   - archive.create : Enregistrer une nouvelle archive et importer des fichiers
 *   - archive.update : Modifier une archive existante et gérer ses supports physiques
 *   - archive.delete : Effectuer la suppression logique d'une archive (RG21)
 */

const permissionsData = [
  {
    code: 'archive.read',
    nom: 'Consulter les archives',
    description:
      'Permet de consulter, rechercher et télécharger les archives et leurs fichiers numériques.',
    created_at: new Date(),
    updated_at: new Date(),
  },
  {
    code: 'archive.create',
    nom: 'Enregistrer des archives',
    description:
      "Permet d'enregistrer une nouvelle archive et d'importer des fichiers numériques.",
    created_at: new Date(),
    updated_at: new Date(),
  },
  {
    code: 'archive.update',
    nom: 'Modifier les archives',
    description:
      'Permet de modifier une archive existante et de gérer ses supports physiques.',
    created_at: new Date(),
    updated_at: new Date(),
  },
  {
    code: 'archive.delete',
    nom: 'Supprimer les archives',
    description:
      "Permet de supprimer une archive. Elle reste récupérable par l'administrateur.",
    created_at: new Date(),
    updated_at: new Date(),
  },
];

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    // Upsert idempotent : met à jour le nom et la description si le code existe déjà
    for (const perm of permissionsData) {
      await queryInterface.sequelize.query(
        `INSERT INTO permissions (code, nom, description, created_at, updated_at)
         VALUES (:code, :nom, :description, :created_at, :updated_at)
         ON CONFLICT (code) DO UPDATE
         SET nom = EXCLUDED.nom,
             description = EXCLUDED.description,
             updated_at = EXCLUDED.updated_at`,
        {
          replacements: perm,
          type: queryInterface.sequelize.QueryTypes.INSERT,
        }
      );
    }
  },

  async down(queryInterface) {
    // Suppression uniquement des 4 codes connus — ne touche pas aux autres éventuelles permissions
    await queryInterface.sequelize.query(
      `DELETE FROM permissions WHERE code IN ('archive.read', 'archive.create', 'archive.update', 'archive.delete')`
    );
  },
};
