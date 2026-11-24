'use strict';

/**
 * utils/generateToken.js
 *
 * Génère un token JWT signé pour l'authentification.
 *
 * COMMENT FONCTIONNE JWT ?
 * Un token JWT (JSON Web Token) est composé de trois parties séparées par des points :
 *   HEADER.PAYLOAD.SIGNATURE
 *
 * - HEADER    : algorithme de signature (HS256 par défaut)
 * - PAYLOAD   : données publiques (id, login, rôle) — NON chiffrées, juste encodées
 * - SIGNATURE : HEADER + PAYLOAD signé avec JWT_SECRET — garantit l'intégrité
 *
 * ⚠️  Le payload JWT est lisible par quiconque le décode.
 *     Ne jamais y mettre le mot de passe ou des données sensibles.
 *
 * UTILISATION :
 *   const token = generateToken({ id: 1, login: 'agent01', role: 'AGENT' });
 *   // Retourne une chaîne : "eyJhbGciOiJIUzI1NiJ9.eyJpZCI6MX0.abc..."
 */

const jwt = require('jsonwebtoken');

/**
 * @param {Object} payload  - Données à inclure dans le token (id, login, rôle)
 * @returns {string}         - Token JWT signé
 */
const generateToken = (payload) => {
  const secret = process.env.JWT_SECRET;
  const expiresIn = process.env.JWT_EXPIRES_IN || '24h';

  if (!secret) {
    throw new Error('JWT_SECRET est absent des variables d\'environnement');
  }

  return jwt.sign(payload, secret, { expiresIn });
};

module.exports = generateToken;
