'use strict';

/**
 * controllers/support.controller.js
 */

const supportService = require('../services/support.service');
const asyncHandler = require('../utils/asyncHandler');

class SupportController {
  getAll = asyncHandler(async (req, res) => {
    const { search, type_support } = req.query;
    const supports = await supportService.getAll({ search, type_support });

    res.status(200).json({
      success: true,
      message: 'Liste des supports physiques récupérée avec succès',
      data: { supports },
    });
  });

  getById = asyncHandler(async (req, res) => {
    const support = await supportService.getById(req.params.id);

    res.status(200).json({
      success: true,
      message: 'Détails du support physique récupérés avec succès',
      data: { support },
    });
  });

  create = asyncHandler(async (req, res) => {
    const { type_support, reference_support, capacite, emplacement } = req.body;
    const nouveauSupport = await supportService.create({
      type_support,
      reference_support,
      capacite,
      emplacement,
    });

    res.status(201).json({
      success: true,
      message: 'Support physique référencé avec succès',
      data: { support: nouveauSupport },
    });
  });

  update = asyncHandler(async (req, res) => {
    const { type_support, reference_support, capacite, emplacement } = req.body;
    const supportModifie = await supportService.update(req.params.id, {
      type_support,
      reference_support,
      capacite,
      emplacement,
    });

    res.status(200).json({
      success: true,
      message: 'Support physique mis à jour avec succès',
      data: { support: supportModifie },
    });
  });

  delete = asyncHandler(async (req, res) => {
    const resultat = await supportService.delete(req.params.id);

    res.status(200).json({
      success: true,
      message: `Support physique "${resultat.reference_support}" supprimé avec succès`,
      data: resultat,
    });
  });
}

module.exports = new SupportController();
