'use strict';

/**
 * middlewares/error.middleware.js
 *
 * Middleware global de gestion des erreurs.
 *
 * COMMENT ÇA MARCHE ?
 * Express reconnaît un middleware d'erreur à ses 4 paramètres : (err, req, res, next).
 * Dès qu'un controller appelle next(err) ou qu'une route async throw,
 * Express passe l'erreur ici plutôt que d'envoyer une réponse par défaut.
 *
 * L'objectif est de :
 * 1. Normaliser toutes les réponses d'erreur au format JSON cohérent.
 * 2. Ne pas révéler les détails internes en production.
 * 3. Distinguer les erreurs métier (ApiError) des erreurs système inattendues.
 */

const ApiError = require('../utils/ApiError');

/**
 * Transforme certaines erreurs Sequelize et autres en ApiError pour uniformiser
 * le traitement.
 */
const normalizeError = (err) => {
  // Erreur de validation Sequelize (contrainte unique, NOT NULL, etc.)
  if (err.name === 'SequelizeUniqueConstraintError') {
    const field = err.errors?.[0]?.path || 'champ';
    return new ApiError(409, `La valeur du champ "${field}" existe déjà`);
  }

  if (err.name === 'SequelizeValidationError') {
    const messages = err.errors.map((e) => ({ field: e.path, message: e.message }));
    return new ApiError(400, 'Données invalides', messages);
  }

  if (err.name === 'SequelizeForeignKeyConstraintError') {
    return new ApiError(409, 'Impossible : un enregistrement lié existe déjà ou la ressource référencée est introuvable');
  }

  if (err.name === 'SequelizeDatabaseError') {
    // Ne pas exposer l'erreur SQL brute en production
    return new ApiError(500, 'Erreur de base de données');
  }

  // Erreur JWT
  if (err.name === 'JsonWebTokenError') {
    return new ApiError(401, 'Token invalide');
  }

  if (err.name === 'TokenExpiredError') {
    return new ApiError(401, 'Token expiré. Veuillez vous reconnecter');
  }

  // Erreur Multer (upload de fichiers)
  if (err.code === 'LIMIT_FILE_SIZE') {
    return new ApiError(400, 'Le fichier dépasse la taille maximale autorisée');
  }

  if (err.code === 'LIMIT_UNEXPECTED_FILE') {
    return new ApiError(400, 'Champ de fichier inattendu');
  }

  // Si c'est déjà une ApiError, on la retourne telle quelle
  if (err instanceof ApiError) {
    return err;
  }

  // Erreur inconnue — on retourne une erreur 500 générique
  return new ApiError(500, 'Erreur interne du serveur');
};

/**
 * Middleware d'erreur global (4 paramètres obligatoires pour Express)
 */
// eslint-disable-next-line no-unused-vars
const errorMiddleware = (err, req, res, next) => {
  const apiError = normalizeError(err);

  // Log de l'erreur côté serveur (sans exposer au client)
  if (process.env.NODE_ENV !== 'production') {
    const isQuiet = process.env.TEST_QUIET === '1' || process.env.TEST_SUMMARY_ONLY === '1';
    const is4xx = apiError.statusCode >= 400 && apiError.statusCode < 500;
    if (!(isQuiet && is4xx)) {
      console.error(`[Erreur ${apiError.statusCode}] ${apiError.message}`);
      if (!(err instanceof ApiError)) {
        console.error(err.stack);
      }
    }
  }

  const response = {
    success: false,
    message: apiError.message,
  };

  if (apiError.errors && apiError.errors.length > 0) {
    response.errors = apiError.errors;
  }

  // En développement, on peut inclure la pile d'appels pour déboguer
  if (process.env.NODE_ENV === 'development' && apiError.statusCode === 500) {
    response.stack = err.stack;
  }

  res.status(apiError.statusCode).json(response);
};

module.exports = errorMiddleware;
