'use strict';

/**
 * services/statistique.service.js
 *
 * Calcule en temps réel les indicateurs clés de la plateforme DRCC.
 * Aucune table "statistiques" n'est créée en base : toutes les métriques
 * sont agrégées dynamiquement via Sequelize (COUNT, SUM, GROUP BY).
 */

const { Sequelize } = require('sequelize');
const {
  Archive,
  Categorie,
  FichierNumerique,
  SupportPhysique,
  Utilisateur,
} = require('../models');

class StatistiqueService {
  async getGlobalStats() {
    // 1. Totaux globaux exécutés en parallèle pour une performance optimale
    // Les fichiers numériques et leurs volumes sont restreints aux archives actives (RG21/RG24)
    const [
      totalArchives,
      totalFichiers,
      totalSupports,
      totalCategories,
      totalUtilisateurs,
      volumeFichiers,
    ] = await Promise.all([
      Archive.count(),
      FichierNumerique.count({
        include: [
          {
            model: Archive,
            as: 'archive',
            attributes: [],
            required: true,
          },
        ],
      }),
      SupportPhysique.count(),
      Categorie.count({ where: { actif: true } }),
      Utilisateur.count({ where: { actif: true } }),
      FichierNumerique.sum('taille', {
        include: [
          {
            model: Archive,
            as: 'archive',
            attributes: [],
            required: true,
          },
        ],
      }),
    ]);

    // 2. Répartition par catégorie
    const parCategorie = await Archive.findAll({
      attributes: [
        'id_categorie',
        [Sequelize.col('categorie.nom'), 'nom_categorie'],
        [Sequelize.fn('COUNT', Sequelize.col('Archive.id_archive')), 'total'],
      ],
      include: [
        {
          model: Categorie,
          as: 'categorie',
          attributes: [],
        },
      ],
      group: ['Archive.id_categorie', 'categorie.nom', 'categorie.id_categorie'],
      raw: true,
      order: [[Sequelize.fn('COUNT', Sequelize.col('Archive.id_archive')), 'DESC']],
    });

    // 3. Répartition par type de contenu (photo, vidéo, audio, document, autre)
    const parTypeContenu = await Archive.findAll({
      attributes: [
        'type_contenu',
        [Sequelize.fn('COUNT', Sequelize.col('id_archive')), 'total'],
      ],
      group: ['type_contenu'],
      raw: true,
      order: [[Sequelize.fn('COUNT', Sequelize.col('id_archive')), 'DESC']],
    });

    // 4. Répartition par année de production
    const parAnneeProduction = await Archive.findAll({
      attributes: [
        [
          Sequelize.fn('COALESCE', Sequelize.fn('TO_CHAR', Sequelize.col('date_production'), 'YYYY'), 'Inconnue'),
          'annee',
        ],
        [Sequelize.fn('COUNT', Sequelize.col('id_archive')), 'total'],
      ],
      group: [Sequelize.fn('TO_CHAR', Sequelize.col('date_production'), 'YYYY')],
      raw: true,
      order: [[Sequelize.col('annee'), 'ASC']],
    });

    // 5. Évolution des enregistrements par année (date d'entrée dans le système)
    // V2 : la colonne created_at a été renommée en date_creation
    const parAnneeEnregistrement = await Archive.findAll({
      attributes: [
        [Sequelize.fn('TO_CHAR', Sequelize.col('date_creation'), 'YYYY'), 'annee'],
        [Sequelize.fn('COUNT', Sequelize.col('id_archive')), 'total'],
      ],
      group: [Sequelize.fn('TO_CHAR', Sequelize.col('date_creation'), 'YYYY')],
      raw: true,
      order: [[Sequelize.col('annee'), 'ASC']],
    });

    // 6. Répartition des supports physiques par type (CD, HDD, Clé USB...)
    const parTypeSupport = await SupportPhysique.findAll({
      attributes: [
        'type_support',
        [Sequelize.fn('COUNT', Sequelize.col('id_support')), 'total'],
      ],
      group: ['type_support'],
      raw: true,
      order: [[Sequelize.fn('COUNT', Sequelize.col('id_support')), 'DESC']],
    });

    return {
      totaux: {
        archives: totalArchives,
        fichiersNumeriques: totalFichiers,
        volumeTotalOctets: volumeFichiers || 0,
        volumeTotalLisible: this.formatBytes(volumeFichiers || 0),
        supportsPhysiques: totalSupports,
        categoriesActives: totalCategories,
        utilisateursActifs: totalUtilisateurs,
      },
      repartitions: {
        parCategorie,
        parTypeContenu,
        parTypeSupport,
        parAnneeProduction,
        parAnneeEnregistrement,
      },
    };
  }

  formatBytes(bytes) {
    if (bytes === 0) return '0 Octet';
    const k = 1024;
    const sizes = ['Octets', 'Ko', 'Mo', 'Go', 'To'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
  }
}

module.exports = new StatistiqueService();
