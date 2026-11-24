'use strict';

/**
 * routes/statistique.routes.js
 */

const express = require('express');
const statistiqueController = require('../controllers/statistique.controller');
const authenticate = require('../middlewares/auth.middleware');

const router = express.Router();

/**
 * @route   GET /api/v1/statistiques
 * @desc    Obtenir les statistiques globales d'archivage (RG15)
 * @access  Privé (ADMIN, AGENT)
 */
router.get('/', authenticate, statistiqueController.getStats);

module.exports = router;
