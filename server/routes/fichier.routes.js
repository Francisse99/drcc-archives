'use strict';

/**
 * routes/fichier.routes.js
 *
 * Matrice d'accès V2 (RG26) :
 *   GET  /:id              → authenticate + requirePermission('archive.read')
 *                            Refus 404 si l'archive parente est supprimée logiquement (RG24)
 *   GET  /:id/telecharger  → authenticate + requirePermission('archive.read')
 *                            Refus 404 si le fichier est absent du disque
 *   DELETE /:id            → authenticate + authorize('ADMIN') + RG29
 */

const express = require('express');
const { param } = require('express-validator');
const fichierController = require('../controllers/fichier.controller');
const authenticate = require('../middlewares/auth.middleware');
const authorize = require('../middlewares/role.middleware');
const requirePermission = require('../middlewares/permission.middleware');
const validate = require('../middlewares/validation.middleware');

const router = express.Router();

router.use(authenticate);

/**
 * @route   GET /api/v1/fichiers/:id
 * @desc    Consulter les métadonnées d'un fichier numérique (RG26)
 * @access  Privé — permission archive.read requise (bypass ADMIN)
 */
router.get(
  '/:id',
  requirePermission('archive.read'),
  [param('id').isInt({ min: 1 }).withMessage('Identifiant fichier invalide'), validate],
  fichierController.getById
);

/**
 * @route   GET /api/v1/fichiers/:id/telecharger
 * @desc    Téléchargement sécurisé du fichier numérique
 * @access  Privé — permission archive.read requise (bypass ADMIN)
 */
router.get(
  '/:id/telecharger',
  requirePermission('archive.read'),
  [param('id').isInt({ min: 1 }).withMessage('Identifiant fichier invalide'), validate],
  fichierController.download
);

/**
 * @route   DELETE /api/v1/fichiers/:id
 * @desc    Suppression définitive d'un fichier numérique (RG23, RG29)
 * @access  Privé (ADMIN uniquement)
 */
router.delete(
  '/:id',
  authorize('ADMIN'),
  [param('id').isInt({ min: 1 }).withMessage('Identifiant fichier invalide'), validate],
  fichierController.delete
);

module.exports = router;
