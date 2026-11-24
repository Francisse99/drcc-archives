'use strict';

/**
 * routes/motCle.routes.js
 *
 * Matrice de permissions V2 :
 *   GET  /      → authenticate (tous les utilisateurs authentifiés)
 *   GET  /:id   → authenticate
 *   POST /      → authenticate + authorize('ADMIN')
 *   PUT  /:id   → authenticate + authorize('ADMIN')
 *   DELETE /:id → authenticate + authorize('ADMIN')
 */

const express = require('express');
const { body, param } = require('express-validator');
const motCleController = require('../controllers/motCle.controller');
const authenticate = require('../middlewares/auth.middleware');
const authorize = require('../middlewares/role.middleware');
const validate = require('../middlewares/validation.middleware');

const router = express.Router();

router.use(authenticate);

/**
 * @route   GET /api/v1/mots-cles
 * @access  Privé (ADMIN, AGENT)
 */
router.get('/', motCleController.getAll);

/**
 * @route   GET /api/v1/mots-cles/:id
 * @access  Privé (ADMIN, AGENT)
 */
router.get(
  '/:id',
  [param('id').isInt({ min: 1 }).withMessage('Identifiant mot-clé invalide'), validate],
  motCleController.getById
);

/**
 * @route   POST /api/v1/mots-cles
 * @access  Privé (ADMIN uniquement)
 */
router.post(
  '/',
  authorize('ADMIN'),
  [
    body('libelle')
      .trim()
      .isLength({ min: 2, max: 100 })
      .withMessage('Le libellé du mot-clé doit comporter entre 2 et 100 caractères'),
    validate,
  ],
  motCleController.create
);

/**
 * @route   PUT /api/v1/mots-cles/:id
 * @access  Privé (ADMIN uniquement)
 */
router.put(
  '/:id',
  authorize('ADMIN'),
  [
    param('id').isInt({ min: 1 }).withMessage('Identifiant mot-clé invalide'),
    body('libelle')
      .trim()
      .isLength({ min: 2, max: 100 })
      .withMessage('Le libellé du mot-clé doit comporter entre 2 et 100 caractères'),
    validate,
  ],
  motCleController.update
);

/**
 * @route   DELETE /api/v1/mots-cles/:id
 * @desc    Suppression d'un mot-clé (interdit si des archives y font référence, RG30)
 * @access  Privé (ADMIN uniquement)
 */
router.delete(
  '/:id',
  authorize('ADMIN'),
  [param('id').isInt({ min: 1 }).withMessage('Identifiant mot-clé invalide'), validate],
  motCleController.delete
);

module.exports = router;
