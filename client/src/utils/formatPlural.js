/**
 * Utilitaires pour accorder les compteurs au singulier / pluriel en français.
 * Règle : 0 et 1 prennent le singulier, >= 2 prend le pluriel ("0 document", "1 document", "N documents").
 */

/**
 * Retourne le nombre suivi du libellé correctement accordé.
 * Exemples :
 *   formatPlural(0, 'document') => "0 document"
 *   formatPlural(1, 'document') => "1 document"
 *   formatPlural(29, 'document') => "29 documents"
 *   formatPlural(3, 'mot-clé', 'mots-clés') => "3 mots-clés"
 *
 * @param {number} count
 * @param {string} singular
 * @param {string} [plural]
 * @returns {string}
 */
export function formatPlural(count, singular, plural = null) {
  const n = Number(count) || 0;
  const word = n <= 1 ? singular : (plural || `${singular}s`);
  return `${n} ${word}`;
}

/**
 * Retourne uniquement le mot accordé (sans le chiffre).
 * Exemple : pluralWord(1, 'archive') => "archive", pluralWord(2, 'archive') => "archives"
 *
 * @param {number} count
 * @param {string} singular
 * @param {string} [plural]
 * @returns {string}
 */
export function pluralWord(count, singular, plural = null) {
  const n = Number(count) || 0;
  return n <= 1 ? singular : (plural || `${singular}s`);
}
