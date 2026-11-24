'use strict';

/**
 * controllers/utilisateur.controller.js
 */

const utilisateurService = require('../services/utilisateur.service');
const asyncHandler = require('../utils/asyncHandler');

class UtilisateurController {
  getAll = asyncHandler(async (req, res) => {
    const { page, limit, search, actif } = req.query;
    const resultat = await utilisateurService.getAll({ page, limit, search, actif });

    res.status(200).json({
      success: true,
      message: 'Liste des utilisateurs récupérée avec succès',
      data: resultat,
    });
  });

  getById = asyncHandler(async (req, res) => {
    const utilisateur = await utilisateurService.getById(req.params.id);

    res.status(200).json({
      success: true,
      message: 'Détails de l\'utilisateur récupérés avec succès',
      data: { utilisateur },
    });
  });

  create = asyncHandler(async (req, res) => {
    const { nom, prenom, email, login, mot_de_passe, id_role, actif } = req.body;
    const nouvelUtilisateur = await utilisateurService.create({
      nom,
      prenom,
      email,
      login,
      mot_de_passe,
      id_role,
      actif,
    });

    res.status(201).json({
      success: true,
      message: 'Compte utilisateur créé avec succès',
      data: { utilisateur: nouvelUtilisateur },
    });
  });

  update = asyncHandler(async (req, res) => {
    const { nom, prenom, email, login, mot_de_passe, id_role } = req.body;
    const utilisateurModifie = await utilisateurService.update(
      req.params.id,
      {
        nom,
        prenom,
        email,
        login,
        mot_de_passe,
        id_role,
      },
      req.user.id_utilisateur
    );

    res.status(200).json({
      success: true,
      message: 'Utilisateur mis à jour avec succès',
      data: { utilisateur: utilisateurModifie },
    });
  });

  toggleActif = asyncHandler(async (req, res) => {
    const { actif } = req.body;
    const utilisateurModifie = await utilisateurService.toggleActif(
      req.params.id,
      actif,
      req.user.id_utilisateur
    );

    res.status(200).json({
      success: true,
      message: `Statut du compte utilisateur mis à jour (${utilisateurModifie.actif ? 'Actif' : 'Désactivé'})`,
      data: { utilisateur: utilisateurModifie },
    });
  });
}

module.exports = new UtilisateurController();
