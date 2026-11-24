'use strict';

/**
 * controllers/statistique.controller.js
 */

const statistiqueService = require('../services/statistique.service');
const asyncHandler = require('../utils/asyncHandler');

class StatistiqueController {
  getStats = asyncHandler(async (req, res) => {
    const statistiques = await statistiqueService.getGlobalStats();

    res.status(200).json({
      success: true,
      message: 'Statistiques de la plateforme calculées avec succès',
      data: { statistiques },
    });
  });
}

module.exports = new StatistiqueController();
