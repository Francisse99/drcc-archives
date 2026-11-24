'use strict';

/**
 * utils/ApiError.js
 *
 * Classe d'erreur personnalisée pour l'API.
 *
 * POURQUOI ?
 * JavaScript a une classe Error native, mais elle ne porte pas de statusCode HTTP.
 * ApiError étend Error pour y ajouter le code HTTP et un tableau d'erreurs de validation.
 *
 * UTILISATION dans les services/controllers :
 *   throw new ApiError(404, 'Archive introuvable');
 *   throw new ApiError(400, 'Données invalides', [{ field: 'titre', msg: 'Requis' }]);
 *
 * Le middleware d'erreur global (middlewares/error.middleware.js) attrape ces erreurs
 * et renvoie la réponse JSON cohérente.
 */

class ApiError extends Error {
  /**
   * @param {number} statusCode  - Code HTTP (400, 401, 403, 404, 409, 500, etc.)
   * @param {string} message     - Message lisible par l'utilisateur
   * @param {Array}  errors      - Tableau d'erreurs détaillées (validation, etc.)
   */
  constructor(statusCode, message, errors = []) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.errors = errors;

    // Préserve la pile d'appels dans les environnements qui le supportent
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, ApiError);
    }
  }

  // Méthodes statiques pratiques pour les erreurs courantes
  static badRequest(message, errors = []) {
    return new ApiError(400, message, errors);
  }

  static unauthorized(message = 'Authentification requise') {
    return new ApiError(401, message);
  }

  static forbidden(message = 'Accès interdit') {
    return new ApiError(403, message);
  }

  static notFound(message = 'Ressource introuvable') {
    return new ApiError(404, message);
  }

  static conflict(message) {
    return new ApiError(409, message);
  }

  static internal(message = 'Erreur interne du serveur') {
    return new ApiError(500, message);
  }
}

module.exports = ApiError;
