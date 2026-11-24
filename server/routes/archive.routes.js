'use strict';

/**
 * routes/archive.routes.js
 *
 * Matrice de permissions V2 :
 *   GET  /                        → authenticate + requirePermission('archive.read')
 *   GET  /supprimees              → authenticate + authorize('ADMIN')       [DOIT être AVANT /:id]
 *   GET  /supprimees/:id          → authenticate + authorize('ADMIN')
 *   GET  /:id                     → authenticate + requirePermission('archive.read')
 *   POST /                        → authenticate + requirePermission('archive.create')
 *   PUT  /:id                     → authenticate + requirePermission('archive.update')
 *   DELETE /:id                   → authenticate + requirePermission('archive.delete')
 *   PATCH /:id/restaurer          → authenticate + authorize('ADMIN')
 *   POST  /:id/fichiers           → authenticate + requirePermission('archive.create')
 *   GET   /:id/fichiers           → authenticate + requirePermission('archive.read')
 *   POST  /:id/supports           → authenticate + requirePermission('archive.update')
 *   GET   /:id/supports           → authenticate + requirePermission('archive.read')
 *   DELETE /:id/supports/:idSup   → authenticate + requirePermission('archive.update')
 */

const express = require('express');
const { body, param, query } = require('express-validator');
const archiveController = require('../controllers/archive.controller');
const fichierController = require('../controllers/fichier.controller');
const authenticate = require('../middlewares/auth.middleware');
const authorize = require('../middlewares/role.middleware');
const requirePermission = require('../middlewares/permission.middleware');
const upload = require('../middlewares/upload.middleware');
const validate = require('../middlewares/validation.middleware');

const router = express.Router();

router.use(authenticate);

// ─── Archives supprimées (ADMIN uniquement) — OBLIGATOIREMENT AVANT /:id ────

/**
 * @route   GET /api/v1/archives/supprimees
 * @desc    Liste des archives supprimées logiquement (soft delete) (RG21, RG22)
 * @access  Privé (ADMIN uniquement)
 */
router.get('/supprimees', authorize('ADMIN'), archiveController.getSupprimees);

/**
 * @route   GET /api/v1/archives/supprimees/:id
 * @desc    Détails d'une archive supprimée logiquement
 * @access  Privé (ADMIN uniquement)
 */
router.get(
  '/supprimees/:id',
  authorize('ADMIN'),
  [param('id').isInt({ min: 1 }).withMessage('Identifiant archive invalide'), validate],
  archiveController.getSupprimeeById
);

// ─── Archives actives ────────────────────────────────────────────────────────

/**
 * @route   GET /api/v1/archives
 * @desc    Recherche, filtrage et pagination des archives (RG16)
 * @access  Privé — permission archive.read requise
 */
router.get(
  '/',
  requirePermission('archive.read'),
  [
    query('page').optional().isInt({ min: 1 }).withMessage('Le numéro de page doit être supérieur ou égal à 1'),
    query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('La limite doit être comprise entre 1 et 100'),
    query('id_categorie').optional().isInt({ min: 1 }).withMessage('Identifiant catégorie invalide'),
    query('annee')
      .optional({ checkFalsy: true })
      .isInt({ min: 1800, max: 2100 })
      .withMessage('L\'année doit être un entier entre 1800 et 2100'),
    query('date_debut')
      .optional({ checkFalsy: true })
      .isISO8601()
      .withMessage('La date de début doit être au format AAAA-MM-JJ'),
    query('date_fin')
      .optional({ checkFalsy: true })
      .isISO8601()
      .withMessage('La date de fin doit être au format AAAA-MM-JJ'),
    query('date_fin').optional({ checkFalsy: true }).custom((date_fin, { req }) => {
      const date_debut = req.query.date_debut;
      if (date_debut && date_fin && date_fin < date_debut) {
        throw new Error('La date de fin doit être postérieure ou égale à la date de début');
      }
      return true;
    }),
    validate,
  ],
  archiveController.getAll
);

/**
 * @route   GET /api/v1/archives/:id
 * @desc    Détails complets d'une archive
 * @access  Privé — permission archive.read requise
 */
router.get(
  '/:id',
  requirePermission('archive.read'),
  [param('id').isInt({ min: 1 }).withMessage('Identifiant archive invalide'), validate],
  archiveController.getById
);

/**
 * @route   POST /api/v1/archives
 * @desc    Enregistrer une nouvelle archive (RG06, RG11)
 * @access  Privé — permission archive.create requise
 */
router.post(
  '/',
  requirePermission('archive.create'),
  [
    body('titre')
      .trim()
      .notEmpty()
      .withMessage('Le titre de l\'archive est obligatoire')
      .isLength({ max: 255 })
      .withMessage('Le titre ne peut pas dépasser 255 caractères'),
    body('type_contenu')
      .trim()
      .notEmpty()
      .withMessage('Le type de contenu est obligatoire')
      .isIn(['photo', 'vidéo', 'audio', 'document', 'autre'])
      .withMessage('Le type de contenu doit être: photo, vidéo, audio, document ou autre'),
    body('id_categorie')
      .isInt({ min: 1 })
      .withMessage('La catégorie est obligatoire et doit être un entier valide'),
    body('date_production')
      .optional({ checkFalsy: true })
      .isISO8601()
      .withMessage('La date de production doit être une date valide au format AAAA-MM-JJ'),
    body('description').optional().trim(),
    body('supports').optional().isArray().withMessage('Les supports doivent être fournis sous forme de tableau d\'identifiants'),
    body('mots_cles').optional().isArray().withMessage('Les mots-clés doivent être fournis sous forme de tableau d\'identifiants entiers'),
    body('mots_cles.*').optional().isInt({ min: 1 }).withMessage('Chaque identifiant de mot-clé doit être un entier positif'),
    validate,
  ],
  archiveController.create
);

/**
 * @route   PUT /api/v1/archives/:id
 * @desc    Modifier une archive existante (RG20)
 * @access  Privé — permission archive.update requise
 */
router.put(
  '/:id',
  requirePermission('archive.update'),
  [
    param('id').isInt({ min: 1 }).withMessage('Identifiant archive invalide'),
    body('titre').optional().trim().notEmpty().withMessage('Le titre ne peut pas être vide'),
    body('type_contenu')
      .optional()
      .trim()
      .isIn(['photo', 'vidéo', 'audio', 'document', 'autre'])
      .withMessage('Type de contenu invalide'),
    body('id_categorie').optional().isInt({ min: 1 }).withMessage('Catégorie invalide'),
    body('date_production')
      .optional({ checkFalsy: true })
      .isISO8601()
      .withMessage('Date de production invalide'),
    body('description').optional().trim(),
    validate,
  ],
  archiveController.update
);

/**
 * @route   DELETE /api/v1/archives/:id
 * @desc    Suppression logique d'une archive (soft delete, RG21)
 * @access  Privé — permission archive.delete requise
 */
router.delete(
  '/:id',
  requirePermission('archive.delete'),
  [param('id').isInt({ min: 1 }).withMessage('Identifiant archive invalide'), validate],
  archiveController.softDelete
);

/**
 * @route   PATCH /api/v1/archives/:id/restaurer
 * @desc    Restaurer une archive supprimée logiquement (RG22)
 * @access  Privé (ADMIN uniquement)
 */
router.patch(
  '/:id/restaurer',
  authorize('ADMIN'),
  [param('id').isInt({ min: 1 }).withMessage('Identifiant archive invalide'), validate],
  archiveController.restore
);

// ─── Gestion des fichiers associés à l'archive ──────────────────────────────

/**
 * @route   POST /api/v1/archives/:id/fichiers
 * @desc    Importer et associer un ou plusieurs fichiers numériques à l'archive (RG08, RG10)
 * @access  Privé — permission archive.create requise
 */
router.post(
  '/:id/fichiers',
  requirePermission('archive.create'),
  [param('id').isInt({ min: 1 }).withMessage('Identifiant archive invalide'), validate],
  upload.array('fichiers', 10),
  fichierController.uploadFiles
);

/**
 * @route   GET /api/v1/archives/:id/fichiers
 * @desc    Lister les fichiers associés à l'archive
 * @access  Privé — permission archive.read requise
 */
router.get(
  '/:id/fichiers',
  requirePermission('archive.read'),
  [param('id').isInt({ min: 1 }).withMessage('Identifiant archive invalide'), validate],
  fichierController.getArchiveFiles
);

// ─── Gestion des supports physiques associés à l'archive ────────────────────

/**
 * @route   POST /api/v1/archives/:id/supports
 * @desc    Associer des supports physiques à une archive (RG09)
 * @access  Privé — permission archive.update requise
 */
router.post(
  '/:id/supports',
  requirePermission('archive.update'),
  [
    param('id').isInt({ min: 1 }).withMessage('Identifiant archive invalide'),
    body('supports').notEmpty().withMessage('Le ou les supports à associer sont requis'),
    validate,
  ],
  archiveController.addSupports
);

/**
 * @route   GET /api/v1/archives/:id/supports
 * @desc    Consulter les supports physiques associés à une archive
 * @access  Privé — permission archive.read requise
 */
router.get(
  '/:id/supports',
  requirePermission('archive.read'),
  [param('id').isInt({ min: 1 }).withMessage('Identifiant archive invalide'), validate],
  archiveController.getSupports
);

/**
 * @route   DELETE /api/v1/archives/:id/supports/:idSupport
 * @desc    Dissocier un support physique d'une archive
 * @access  Privé — permission archive.update requise
 */
router.delete(
  '/:id/supports/:idSupport',
  requirePermission('archive.update'),
  [
    param('id').isInt({ min: 1 }).withMessage('Identifiant archive invalide'),
    param('idSupport').isInt({ min: 1 }).withMessage('Identifiant support invalide'),
    validate,
  ],
  archiveController.removeSupport
);

module.exports = router;
