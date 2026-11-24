'use strict';

/**
 * routes/permission.routes.js
 *
 * Routes du référentiel de permissions (V2).
 * Accès réservé à l'ADMIN.
 */

const express = require('express');
const authenticate = require('../middlewares/auth.middleware');
const authorize = require('../middlewares/role.middleware');
const permissionController = require('../controllers/permission.controller');

const router = express.Router();

router.use(authenticate, authorize('ADMIN'));

/**
 * @route   GET /api/v1/permissions
 * @desc    Lister les 4 permissions disponibles dans le référentiel
 * @access  Privé (ADMIN uniquement)
 */
router.get('/', permissionController.getAll);

module.exports = router;
