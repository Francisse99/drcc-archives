'use strict';

/**
 * controllers/auth.controller.js
 *
 * Reçoit les requêtes HTTP d'authentification, invoque le service et structure la réponse JSON.
 */

const authService = require('../services/auth.service');
const asyncHandler = require('../utils/asyncHandler');

class AuthController {
  /**
   * Connexion utilisateur
   * POST /api/v1/auth/login
   */
  login = asyncHandler(async (req, res) => {
    const { login, mot_de_passe } = req.body;
    const { utilisateur, token } = await authService.login(login, mot_de_passe);

    res.status(200).json({
      success: true,
      message: 'Connexion réussie',
      data: {
        token,
        utilisateur,
      },
    });
  });

  /**
   * Consultation du profil de l'utilisateur connecté
   * GET /api/v1/auth/me
   */
  getMe = asyncHandler(async (req, res) => {
    const utilisateur = await authService.getMe(req.user.id_utilisateur);

    res.status(200).json({
      success: true,
      message: 'Profil utilisateur récupéré avec succès',
      data: {
        utilisateur,
      },
    });
  });

  /**
   * Déconnexion (informative pour architecture JWT stateless)
   * POST /api/v1/auth/logout
   */
  logout = asyncHandler(async (req, res) => {
    res.status(200).json({
      success: true,
      message: 'Déconnexion effectuée avec succès côté client (le token doit être supprimé du stockage)',
    });
  });
}

module.exports = new AuthController();
