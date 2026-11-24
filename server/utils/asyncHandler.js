'use strict';

/**
 * utils/asyncHandler.js
 *
 * Encapsule les fonctions de route async pour attraper les erreurs automatiquement.
 *
 * POURQUOI ?
 * Sans asyncHandler, chaque route async devrait avoir son propre try/catch :
 *
 *   router.get('/archives', async (req, res, next) => {
 *     try {
 *       const archives = await archiveService.getAll();
 *       res.json(archives);
 *     } catch (err) {
 *       next(err);  // Sans ça, l'erreur est silencieuse !
 *     }
 *   });
 *
 * Avec asyncHandler :
 *
 *   router.get('/archives', asyncHandler(async (req, res) => {
 *     const archives = await archiveService.getAll();
 *     res.json(archives);  // Si ça throw, next(err) est appelé automatiquement
 *   }));
 *
 * NOTE Express 5 :
 * Express 5 gère nativement les erreurs des routes async (il appelle next(err) lui-même).
 * asyncHandler reste utile pour la compatibilité, la lisibilité et les tests.
 */

const asyncHandler = (fn) => {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

module.exports = asyncHandler;
