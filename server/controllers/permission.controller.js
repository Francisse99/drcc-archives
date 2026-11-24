'use strict';

/**
 * controllers/permission.controller.js
 *
 * Gestion du référentiel de permissions et des permissions individuelles des agents (V2).
 */

const permissionService = require('../services/permission.service');
const asyncHandler = require('../utils/asyncHandler');

class PermissionController {
  /**
   * GET /api/v1/permissions
   * Retourne les 4 permissions définies dans le référentiel.
   * Accès : ADMIN uniquement.
   */
  getAll = asyncHandler(async (req, res) => {
    const permissions = await permissionService.getAll();

    res.status(200).json({
      success: true,
      message: 'Liste des permissions récupérée avec succès',
      data: { permissions },
    });
  });

  /**
   * GET /api/v1/utilisateurs/:id/permissions
   * Retourne les permissions actuelles d'un utilisateur.
   * Accès : ADMIN uniquement.
   */
  getUserPermissions = asyncHandler(async (req, res) => {
    const utilisateur = await permissionService.getUserPermissions(req.params.id);

    res.status(200).json({
      success: true,
      message: 'Permissions de l\'utilisateur récupérées avec succès',
      data: { utilisateur },
    });
  });

  /**
   * PUT /api/v1/utilisateurs/:id/permissions
   * Remplace entièrement les permissions d'un AGENT (RG17, RG18, RG19, RG28).
   * Accès : ADMIN uniquement.
   */
  setUserPermissions = asyncHandler(async (req, res) => {
    const { permissions } = req.body; // tableau de codes : ['archive.read', 'archive.create']
    const idAdmin = req.user.id_utilisateur;

    const utilisateurMisAJour = await permissionService.setUserPermissions(
      req.params.id,
      permissions,
      idAdmin
    );

    res.status(200).json({
      success: true,
      message: 'Permissions de l\'utilisateur mises à jour avec succès',
      data: { utilisateur: utilisateurMisAJour },
    });
  });
}

module.exports = new PermissionController();
