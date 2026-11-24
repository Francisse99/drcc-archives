'use strict';

/**
 * controllers/categorie.controller.js
 */

const categorieService = require('../services/categorie.service');
const asyncHandler = require('../utils/asyncHandler');

class CategorieController {
  getAll = asyncHandler(async (req, res) => {
    const { actif } = req.query;
    const categories = await categorieService.getAll({ actif });

    res.status(200).json({
      success: true,
      message: 'Liste des catégories récupérée avec succès',
      data: { categories },
    });
  });

  getById = asyncHandler(async (req, res) => {
    const categorie = await categorieService.getById(req.params.id);

    res.status(200).json({
      success: true,
      message: 'Détails de la catégorie récupérés avec succès',
      data: { categorie },
    });
  });

  create = asyncHandler(async (req, res) => {
    const { nom, description, actif } = req.body;
    const nouvelleCategorie = await categorieService.create({ nom, description, actif });

    res.status(201).json({
      success: true,
      message: 'Catégorie créée avec succès',
      data: { categorie: nouvelleCategorie },
    });
  });

  update = asyncHandler(async (req, res) => {
    const { nom, description } = req.body;
    const categorieModifiee = await categorieService.update(req.params.id, { nom, description });

    res.status(200).json({
      success: true,
      message: 'Catégorie mise à jour avec succès',
      data: { categorie: categorieModifiee },
    });
  });

  toggleActif = asyncHandler(async (req, res) => {
    const { actif } = req.body;
    const categorieModifiee = await categorieService.toggleActif(req.params.id, actif);

    res.status(200).json({
      success: true,
      message: `Statut de la catégorie mis à jour (${categorieModifiee.actif ? 'Active' : 'Désactivée'})`,
      data: { categorie: categorieModifiee },
    });
  });

  delete = asyncHandler(async (req, res) => {
    const resultat = await categorieService.delete(req.params.id);

    res.status(200).json({
      success: true,
      message: `Catégorie "${resultat.nom}" supprimée avec succès`,
      data: resultat,
    });
  });
}

module.exports = new CategorieController();
