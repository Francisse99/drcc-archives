'use strict';

/**
 * middlewares/validation.middleware.js
 *
 * Intercepte les erreurs de validation produites par express-validator.
 * Si des erreurs sont présentes, transmet une ApiError 400 formatée au middleware global d'erreur.
 * Sinon, passe au middleware suivant (next()).
 */

const { validationResult } = require('express-validator');
const ApiError = require('../utils/ApiError');

const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const formattedErrors = errors.array().map((err) => ({
      champ: err.path || err.param,
      message: err.msg,
      valeur: err.value,
    }));

    return next(new ApiError(400, 'Données de requête invalides', formattedErrors));
  }
  next();
};

module.exports = validate;
