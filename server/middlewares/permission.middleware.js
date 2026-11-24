"use strict";

/**
 * middlewares/permission.middleware.js
 *
 * Contrôle d'accès basé sur les permissions individuelles (V2).
 *
 * RÈGLES APPLIQUÉES :
 * - RG05 : L'ADMIN dispose de tous les droits (bypass total, sans vérification de permission individuelle).
 * - RG19 : archive.read est un prérequis obligatoire pour archive.create, archive.update et archive.delete.
 * - RG26 : Toute opération protégée est vérifiée côté serveur.
 *
 * USAGE :
 *   const requirePermission = require('../middlewares/permission.middleware');
 *   router.get('/archives', authenticate, requirePermission('archive.read'), ...);
 *   router.post('/archives', authenticate, requirePermission('archive.create'), ...);
 *
 * PRÉREQUIS :
 *   Le middleware authenticate doit être exécuté avant (il injecte req.user avec req.user.permissions).
 */

const ApiError = require("../utils/ApiError");

/**
 * Génère un middleware Express qui vérifie qu'un code de permission est accordé.
 *
 * @param {string} code - Code de permission requis (ex: 'archive.read')
 * @returns {function} Middleware Express
 */
const requirePermission = (code) => {
  return (req, res, next) => {
    if (!req.user || !req.user.role) {
      return next(ApiError.unauthorized("Utilisateur non authentifié"));
    }

    // RG05 : L'ADMIN dispose de tous les droits, bypass immédiat
    if (req.user.role.nom === "ADMIN") {
      return next();
    }

    // Pour un AGENT : vérification de la permission individuelle
    const userPermissions = req.user.permissionCodes || [];
    if (!userPermissions.includes(code)) {
      return next(
        ApiError.forbidden(
          `Accès refusé : la permission « ${code} » est requise pour cette action. Contactez un administrateur.`,
        ),
      );
    }

    next();
  };
};

module.exports = requirePermission;
