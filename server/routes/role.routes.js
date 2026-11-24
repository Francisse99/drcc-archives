'use strict';

/**
 * routes/role.routes.js
 */

const express = require('express');
const roleController = require('../controllers/role.controller');
const authenticate = require('../middlewares/auth.middleware');

const router = express.Router();

/**
 * @route   GET /api/v1/roles
 * @desc    Obtenir la liste des rôles
 * @access  Privé (Authentifié)
 */
router.get('/', authenticate, roleController.getAll);

module.exports = router;
