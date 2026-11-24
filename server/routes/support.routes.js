'use strict';

/**
 * routes/support.routes.js
 *
 * Matrice d'accès V2 (RG26) :
 *   GET  /      → authenticate (tout utilisateur authentifié)
 *   GET  /:id   → authenticate
 *   POST /      → authenticate + authorize('ADMIN')
 *   PUT  /:id   → authenticate + authorize('ADMIN')
 *   DELETE /:id → authenticate + authorize('ADMIN')
 */

const express = require('express');
const { body, param } = require('express-validator');
const supportController = require('../controllers/support.controller');
const authenticate = require('../middlewares/auth.middleware');
const authorize = require('../middlewares/role.middleware');
const validate = require('../middlewares/validation.middleware');

const router = express.Router();

router.use(authenticate);

/**
 * @route   GET /api/v1/supports
 * @access  Privé (tout utilisateur authentifié)
 */
router.get('/', supportController.getAll);

/**
 * @route   GET /api/v1/supports/:id
 * @access  Privé (tout utilisateur authentifié)
 */
router.get(
  '/:id',
  [param('id').isInt({ min: 1 }).withMessage('Identifiant support invalide'), validate],
  supportController.getById
);

/**
 * @route   POST /api/v1/supports
 * @access  Privé (ADMIN uniquement)
 */
router.post(
  '/',
  authorize('ADMIN'),
  [
    body('type_support').trim().notEmpty().withMessage('Le type de support est requis (CD, DVD, Disque dur, etc.)'),
    body('reference_support').trim().notEmpty().withMessage('La référence unique du support est requise'),
    body('emplacement').trim().notEmpty().withMessage('L\'emplacement physique du support est requis'),
    body('capacite').optional().trim(),
    validate,
  ],
  supportController.create
);

/**
 * @route   PUT /api/v1/supports/:id
 * @access  Privé (ADMIN uniquement)
 */
router.put(
  '/:id',
  authorize('ADMIN'),
  [
    param('id').isInt({ min: 1 }).withMessage('Identifiant support invalide'),
    body('type_support').optional().trim().notEmpty().withMessage('Le type de support ne peut être vide'),
    body('reference_support').optional().trim().notEmpty().withMessage('La référence ne peut être vide'),
    body('emplacement').optional().trim().notEmpty().withMessage('L\'emplacement ne peut être vide'),
    body('capacite').optional().trim(),
    validate,
  ],
  supportController.update
);

/**
 * @route   DELETE /api/v1/supports/:id
 * @access  Privé (ADMIN uniquement)
 */
router.delete(
  '/:id',
  authorize('ADMIN'),
  [param('id').isInt({ min: 1 }).withMessage('Identifiant support invalide'), validate],
  supportController.delete
);

module.exports = router;
