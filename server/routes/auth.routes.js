'use strict';

/**
 * routes/auth.routes.js
 *
 * Déclaration des points d'accès (endpoints) pour l'authentification.
 * Validation stricte des entrées via express-validator.
 */

const express = require('express');
const { body } = require('express-validator');
const authController = require('../controllers/auth.controller');
const authenticate = require('../middlewares/auth.middleware');
const validate = require('../middlewares/validation.middleware');

const router = express.Router();

/**
 * @route   POST /api/v1/auth/login
 * @desc    Connexion d'un utilisateur et obtention du token JWT
 * @access  Public
 */
router.post(
  '/login',
  [
    body('login')
      .trim()
      .notEmpty()
      .withMessage('L\'identifiant de connexion (login) est requis'),
    body('mot_de_passe')
      .notEmpty()
      .withMessage('Le mot de passe est requis'),
    validate,
  ],
  authController.login
);

/**
 * @route   GET /api/v1/auth/me
 * @desc    Récupérer les informations de l'utilisateur connecté
 * @access  Privé (Tous les rôles authentifiés et actifs)
 */
router.get('/me', authenticate, authController.getMe);

/**
 * @route   POST /api/v1/auth/logout
 * @desc    Déconnexion
 * @access  Privé
 */
router.post('/logout', authenticate, authController.logout);

module.exports = router;
