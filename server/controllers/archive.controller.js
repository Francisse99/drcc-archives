'use strict';

/**
 * controllers/archive.controller.js
 */

const archiveService = require('../services/archive.service');
const asyncHandler = require('../utils/asyncHandler');

class ArchiveController {
  getAll = asyncHandler(async (req, res) => {
    const {
      page,
      limit,
      search,
      id_categorie,
      type_contenu,
      annee,
      date_debut,
      date_fin,
      mot_cle,
      tri_par,
      ordre,
    } = req.query;

    const resultats = await archiveService.getAll({
      page,
      limit,
      search,
      id_categorie,
      type_contenu,
      annee,
      date_debut,
      date_fin,
      mot_cle,
      tri_par,
      ordre,
    });

    res.status(200).json({
      success: true,
      message: 'Liste des archives récupérée avec succès',
      data: resultats,
    });
  });

  getById = asyncHandler(async (req, res) => {
    const archive = await archiveService.getById(req.params.id);

    res.status(200).json({
      success: true,
      message: 'Détails de l\'archive récupérés avec succès',
      data: { archive },
    });
  });

  create = asyncHandler(async (req, res) => {
    const {
      titre,
      date_production,
      description,
      type_contenu,
      id_categorie,
      supports,
      mots_cles,
    } = req.body;

    const nouvelleArchive = await archiveService.create({
      titre,
      date_production,
      description,
      type_contenu,
      id_categorie,
      // L'utilisateur connecté est automatiquement enregistré comme auteur de la saisie (RG06)
      id_utilisateur: req.user.id_utilisateur,
      supports,
      mots_cles,
    });

    res.status(201).json({
      success: true,
      message: 'Archive enregistrée avec succès',
      data: { archive: nouvelleArchive },
    });
  });

  update = asyncHandler(async (req, res) => {
    const {
      titre,
      date_production,
      description,
      type_contenu,
      id_categorie,
      supports,
      mots_cles,
    } = req.body;

    const archiveModifiee = await archiveService.update(req.params.id, {
      titre,
      date_production,
      description,
      type_contenu,
      id_categorie,
      supports,
      mots_cles,
    });

    res.status(200).json({
      success: true,
      message: 'Archive mise à jour avec succès',
      data: { archive: archiveModifiee },
    });
  });

  /**
   * V2 — Suppression logique d'une archive (soft delete, RG21).
   * DELETE /api/v1/archives/:id
   */
  softDelete = asyncHandler(async (req, res) => {
    const resultat = await archiveService.softDelete(
      req.params.id,
      req.user.id_utilisateur
    );

    res.status(200).json({
      success: true,
      message: 'Archive supprimée logiquement avec succès. Les données sont conservées et peuvent être restaurées par un administrateur.',
      data: resultat,
    });
  });

  /**
   * V2 — Restauration d'une archive supprimée logiquement (RG22, ADMIN uniquement).
   * PATCH /api/v1/archives/:id/restaurer
   */
  restore = asyncHandler(async (req, res) => {
    const archiveRestauree = await archiveService.restore(req.params.id);

    res.status(200).json({
      success: true,
      message: 'Archive restaurée avec succès',
      data: { archive: archiveRestauree },
    });
  });

  /**
   * V2 — Liste des archives supprimées logiquement (RG21, RG22 — ADMIN uniquement).
   * GET /api/v1/archives/supprimees
   */
  getSupprimees = asyncHandler(async (req, res) => {
    const { page, limit } = req.query;
    const resultats = await archiveService.getSupprimees({ page, limit });

    res.status(200).json({
      success: true,
      message: 'Liste des archives supprimées récupérée avec succès',
      data: resultats,
    });
  });

  /**
   * V2 — Détails d'une archive supprimée logiquement (RG21, RG22 — ADMIN uniquement).
   * GET /api/v1/archives/supprimees/:id
   */
  getSupprimeeById = asyncHandler(async (req, res) => {
    const archive = await archiveService.getSupprimeeById(req.params.id);

    res.status(200).json({
      success: true,
      message: 'Détails de l\'archive supprimée récupérés avec succès',
      data: { archive },
    });
  });

  addSupports = asyncHandler(async (req, res) => {
    const { supports } = req.body;
    const supportsAssocies = await archiveService.addSupports(req.params.id, supports);

    res.status(200).json({
      success: true,
      message: 'Support(s) physique(s) associé(s) à l\'archive avec succès',
      data: { supports: supportsAssocies },
    });
  });

  getSupports = asyncHandler(async (req, res) => {
    const supports = await archiveService.getSupports(req.params.id);

    res.status(200).json({
      success: true,
      message: 'Liste des supports physiques associés récupérée avec succès',
      data: { supports },
    });
  });

  removeSupport = asyncHandler(async (req, res) => {
    const resultat = await archiveService.removeSupport(req.params.id, req.params.idSupport);

    res.status(200).json({
      success: true,
      message: 'Support physique dissocié de l\'archive avec succès',
      data: resultat,
    });
  });
}

module.exports = new ArchiveController();
