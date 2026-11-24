'use strict';

/**
 * routes/utilisateur.routes.js
 *
 * Routes de gestion des comptes utilisateurs (RG02, RG14, RG27).
 * Réservées aux administrateurs (RG26).
 *
 * V2 — Ajout des routes de gestion des permissions individuelles des agents (RG18).
 */

const express = require('express');
const { body, param } = require('express-validator');
const utilisateurController = require('../controllers/utilisateur.controller');
const permissionController = require('../controllers/permission.controller');
const authenticate = require('../middlewares/auth.middleware');
const authorize = require('../middlewares/role.middleware');
const validate = require('../middlewares/validation.middleware');

const router = express.Router();

// Toutes les routes utilisateurs nécessitent d'être ADMIN
router.use(authenticate, authorize('ADMIN'));

router.get('/', utilisateurController.getAll);

router.get(
  '/:id',
  [param('id').isInt({ min: 1 }).withMessage('L\'identifiant utilisateur doit être un entier positif'), validate],
  utilisateurController.getById
);

router.post(
  '/',
  [
    body('nom').trim().notEmpty().withMessage('Le nom est requis'),
    body('prenom').optional({ checkFalsy: true }).trim().isLength({ max: 100 }).withMessage('Le prénom ne peut pas dépasser 100 caractères'),
    body('login')
      .trim()
      .isLength({ min: 3, max: 100 })
      .withMessage('Le login doit contenir entre 3 et 100 caractères'),
    body('mot_de_passe')
      .isLength({ min: 8 })
      .withMessage('Le mot de passe doit comporter au moins 8 caractères'),
    body('id_role')
      .isInt({ min: 1 })
      .withMessage('Le rôle est requis et doit être un entier valide'),
    body('email')
      .optional({ checkFalsy: true })
      .isEmail()
      .withMessage('L\'adresse email n\'est pas valide'),
    validate,
  ],
  utilisateurController.create
);

router.put(
  '/:id',
  [
    param('id').isInt({ min: 1 }).withMessage('Identifiant utilisateur invalide'),
    body('nom').optional().trim().notEmpty().withMessage('Le nom ne peut être vide'),
    body('prenom').optional({ checkFalsy: true }).trim().isLength({ max: 100 }).withMessage('Le prénom ne peut pas dépasser 100 caractères'),
    body('login').optional().trim().isLength({ min: 3, max: 100 }).withMessage('Login invalide'),
    body('mot_de_passe')
      .optional()
      .isLength({ min: 8 })
      .withMessage('Le mot de passe doit comporter au moins 8 caractères'),
    body('id_role').optional().isInt({ min: 1 }).withMessage('Rôle invalide'),
    body('email')
      .optional({ checkFalsy: true })
      .isEmail()
      .withMessage('Adresse email invalide'),
    validate,
  ],
  utilisateurController.update
);

router.patch(
  '/:id/actif',
  [
    param('id').isInt({ min: 1 }).withMessage('Identifiant utilisateur invalide'),
    body('actif').isBoolean().withMessage('Le statut actif doit être un booléen (true ou false)'),
    validate,
  ],
  utilisateurController.toggleActif
);

// ─── V2 — Gestion des permissions individuelles d'un agent ──────────────────

/**
 * @route   GET /api/v1/utilisateurs/:id/permissions
 * @desc    Consulter les permissions actuelles d'un agent (RG18)
 * @access  Privé (ADMIN uniquement)
 */
router.get(
  '/:id/permissions',
  [param('id').isInt({ min: 1 }).withMessage('Identifiant utilisateur invalide'), validate],
  permissionController.getUserPermissions
);

/**
 * @route   PUT /api/v1/utilisateurs/:id/permissions
 * @desc    Remplacer entièrement les permissions d'un agent (RG18, RG19, RG28, RG31)
 * @access  Privé (ADMIN uniquement)
 */
router.put(
  '/:id/permissions',
  [
    param('id').isInt({ min: 1 }).withMessage('Identifiant utilisateur invalide'),
    body('permissions')
      .isArray()
      .withMessage('Les permissions doivent être fournies sous forme de tableau de codes'),
    body('permissions.*')
      .isString()
      .isIn(['archive.read', 'archive.create', 'archive.update', 'archive.delete'])
      .withMessage('Code de permission invalide. Valeurs acceptées : archive.read, archive.create, archive.update, archive.delete'),
    validate,
  ],
  permissionController.setUserPermissions
);

module.exports = router;
