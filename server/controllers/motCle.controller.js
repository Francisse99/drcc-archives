'use strict';

/**
 * controllers/motCle.controller.js
 */

const motCleService = require('../services/motCle.service');
const asyncHandler = require('../utils/asyncHandler');

class MotCleController {
  getAll = asyncHandler(async (req, res) => {
    const { search } = req.query;
    const motsCles = await motCleService.getAll({ search });

    res.status(200).json({
      success: true,
      message: 'Liste des mots-clés récupérée avec succès',
      data: { motsCles },
    });
  });

  getById = asyncHandler(async (req, res) => {
    const motCle = await motCleService.getById(req.params.id);

    res.status(200).json({
      success: true,
      message: 'Détails du mot-clé récupérés avec succès',
      data: { motCle },
    });
  });

  create = asyncHandler(async (req, res) => {
    const { libelle } = req.body;
    const nouveauMotCle = await motCleService.create({ libelle });

    res.status(201).json({
      success: true,
      message: 'Mot-clé créé avec succès',
      data: { motCle: nouveauMotCle },
    });
  });

  update = asyncHandler(async (req, res) => {
    const { libelle } = req.body;
    const motCleModifie = await motCleService.update(req.params.id, { libelle });

    res.status(200).json({
      success: true,
      message: 'Mot-clé mis à jour avec succès',
      data: { motCle: motCleModifie },
    });
  });

  /**
   * V2 — Suppression d'un mot-clé (RG30, ADMIN uniquement).
   * DELETE /api/v1/mots-cles/:id
   */
  delete = asyncHandler(async (req, res) => {
    const resultat = await motCleService.delete(req.params.id);

    res.status(200).json({
      success: true,
      message: 'Mot-clé supprimé avec succès',
      data: resultat,
    });
  });
}

module.exports = new MotCleController();
