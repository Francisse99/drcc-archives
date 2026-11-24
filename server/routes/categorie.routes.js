'use strict';

/**
 * routes/categorie.routes.js
 *
 * Matrice d'accès V2 (RG26) :
 *   GET  /           → authenticate (tout utilisateur authentifié)
 *   GET  /:id        → authenticate
 *   POST /           → authenticate + authorize('ADMIN')
 *   PUT  /:id        → authenticate + authorize('ADMIN')
 *   PATCH /:id/actif → authenticate + authorize('ADMIN')
 *   DELETE /:id      → authenticate + authorize('ADMIN') + RG13
 */

const express = require('express');
const { body, param, query } = require('express-validator');
const categorieController = require('../controllers/categorie.controller');
const authenticate = require('../middlewares/auth.middleware');
const authorize = require('../middlewares/role.middleware');
const validate = require('../middlewares/validation.middleware');

const router = express.Router();

router.use(authenticate);

/**
 * @route   GET /api/v1/categories
 * @access  Privé (tout utilisateur authentifié)
 */
router.get(
  '/',
  [
    query('actif')
      .optional({ checkFalsy: true })
      .isIn(['true', 'false'])
      .withMessage("Le paramètre actif doit être 'true' ou 'false'"),
    validate,
  ],
  categorieController.getAll,
);

/**
 * @route   GET /api/v1/categories/:id
 * @access  Privé (tout utilisateur authentifié)
 */
router.get(
  '/:id',
  [param('id').isInt({ min: 1 }).withMessage('Identifiant catégorie invalide'), validate],
  categorieController.getById
);

/**
 * @route   POST /api/v1/categories
 * @access  Privé (ADMIN uniquement)
 */
router.post(
  '/',
  authorize('ADMIN'),
  [
    body('nom')
      .trim()
      .isLength({ min: 2, max: 100 })
      .withMessage('Le nom de la catégorie doit comporter entre 2 et 100 caractères'),
    body('description').optional().trim(),
    validate,
  ],
  categorieController.create
);

/**
 * @route   PUT /api/v1/categories/:id
 * @access  Privé (ADMIN uniquement)
 */
router.put(
  '/:id',
  authorize('ADMIN'),
  [
    param('id').isInt({ min: 1 }).withMessage('Identifiant catégorie invalide'),
    body('nom')
      .optional()
      .trim()
      .isLength({ min: 2, max: 100 })
      .withMessage('Le nom doit comporter entre 2 et 100 caractères'),
    body('description').optional().trim(),
    validate,
  ],
  categorieController.update
);

/**
 * @route   PATCH /api/v1/categories/:id/actif
 * @access  Privé (ADMIN uniquement)
 */
router.patch(
  '/:id/actif',
  authorize('ADMIN'),
  [
    param('id').isInt({ min: 1 }).withMessage('Identifiant catégorie invalide'),
    body('actif').isBoolean().withMessage('Le statut actif doit être un booléen'),
    validate,
  ],
  categorieController.toggleActif
);

/**
 * @route   DELETE /api/v1/categories/:id
 * @desc    Suppression d'une catégorie (RG13 : interdit si des archives y sont rattachées)
 * @access  Privé (ADMIN uniquement)
 */
router.delete(
  '/:id',
  authorize('ADMIN'),
  [param('id').isInt({ min: 1 }).withMessage('Identifiant catégorie invalide'), validate],
  categorieController.delete
);

module.exports = router;
