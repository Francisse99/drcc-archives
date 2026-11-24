'use strict';

/**
 * middlewares/role.middleware.js
 *
 * Contrôle d'accès basé sur les rôles (RBAC - Role-Based Access Control).
 *
 * RÈGLES APPLIQUÉES :
 * - RG05 : L'ADMIN dispose de tous les droits.
 * - RG26 : Toute opération protégée est vérifiée côté serveur.
 *
 * USAGE :
 *   router.get('/utilisateurs', authenticate, authorize('ADMIN'), ...);
 *   router.get('/archives', authenticate, authorize('ADMIN', 'AGENT'), ...);
 */

const ApiError = require('../utils/ApiError');

/**
 * @param  {...string} rolesAutorises - Noms des rôles autorisés (ex: 'ADMIN', 'AGENT')
 */
const authorize = (...rolesAutorises) => {
  return (req, res, next) => {
    if (!req.user || !req.user.role) {
      return next(ApiError.unauthorized('Utilisateur non authentifié ou rôle indéfini'));
    }

    const userRole = req.user.role.nom;

    if (!rolesAutorises.includes(userRole)) {
      return next(
        ApiError.forbidden(
          `Accès interdit : votre rôle (${userRole}) n'a pas les autorisations requises (${rolesAutorises.join(', ')})`
        )
      );
    }

    next();
  };
};

module.exports = authorize;
