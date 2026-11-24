'use strict';

/**
 * seeders/20241118000001-update-permissions-descriptions.js
 *
 * Seeder de mise à jour idempotent des descriptions des permissions.
 * Met à jour les 4 permissions pour retirer tout jargon technique (RGxx, soft delete).
 */

const permissionsData = [
  {
    code: 'archive.read',
    nom: 'Consulter les archives',
    description:
      'Permet de consulter, rechercher et télécharger les archives et leurs fichiers numériques.',
    updated_at: new Date(),
  },
  {
    code: 'archive.create',
    nom: 'Enregistrer des archives',
    description:
      "Permet d'enregistrer une nouvelle archive et d'importer des fichiers numériques.",
    updated_at: new Date(),
  },
  {
    code: 'archive.update',
    nom: 'Modifier les archives',
    description:
      'Permet de modifier une archive existante et de gérer ses supports physiques.',
    updated_at: new Date(),
  },
  {
    code: 'archive.delete',
    nom: 'Supprimer les archives',
    description:
      "Permet de supprimer une archive. Elle reste récupérable par l'administrateur.",
    updated_at: new Date(),
  },
];

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    for (const perm of permissionsData) {
      await queryInterface.sequelize.query(
        `UPDATE permissions
         SET nom = :nom,
             description = :description,
             updated_at = :updated_at
         WHERE code = :code`,
        {
          replacements: perm,
          type: queryInterface.sequelize.QueryTypes.UPDATE,
        }
      );
    }
  },

  async down(queryInterface) {
    // Rétablissement éventuel sans effet destructif
  },
};
