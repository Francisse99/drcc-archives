/**
 * Utilitaires pour le formatage du numéro d'enregistrement d'une archive.
 */

/**
 * Formate l'identifiant d'une archive sous la forme "N° X".
 * Exemple : formatArchiveNumber(13) => "N° 13"
 *
 * @param {number|string} id - Identifiant technique de l'archive
 * @returns {string} Libellé convivial sans préfixe technique
 */
export function formatArchiveNumber(id) {
  if (id === null || id === undefined || id === '') return '';
  return `N° ${id}`;
}

export const ARCHIVE_NUMBER_TOOLTIP = "Numéro d'enregistrement de l'archive";
