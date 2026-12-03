/**
 * src/utils/isNotFound.js
 *
 * Utilitaire de détection des erreurs 404 (ressource supprimée ou introuvable).
 * Utilisé pour distinguer "données périmées" d'une véritable panne serveur.
 */

/**
 * Renvoie true si l'erreur est une réponse HTTP 404 (ressource introuvable).
 *
 * @param {unknown} err - L'erreur interceptée (Axios ou native)
 * @returns {boolean}
 */
export function isNotFound(err) {
  return !!(err && err.response && err.response.status === 404);
}

export default isNotFound;
