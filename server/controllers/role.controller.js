'use strict';

/**
 * controllers/role.controller.js
 */

const { Role } = require('../models');
const asyncHandler = require('../utils/asyncHandler');

class RoleController {
  getAll = asyncHandler(async (req, res) => {
    const roles = await Role.findAll({
      order: [['id_role', 'ASC']],
    });

    res.status(200).json({
      success: true,
      message: 'Liste des rôles récupérée avec succès',
      data: { roles },
    });
  });
}

module.exports = new RoleController();
