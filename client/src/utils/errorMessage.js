/**
 * src/utils/errorMessage.js
 *
 * Utilitaire pour extraire et formater des messages d'erreur standardisés
 * depuis les réponses backend (format { success: false, message, errors?: [...] })
 * et gérer de façon robuste les réponses de type Blob (ex: téléchargement de fichier en erreur).
 */

/**
 * Extrait le message d'erreur d'une exception Axios ou d'une erreur standard.
 *
 * @param {unknown} err - L'erreur interceptée
 * @param {string} [fallbackMessage='Une erreur est survenue'] - Message de secours
 * @returns {Promise<string>} Le message d'erreur formaté
 */
export async function getErrorMessage(err, fallbackMessage = 'Une erreur est survenue') {
  if (!err) {
    return fallbackMessage;
  }

  if (typeof err === 'string') {
    return err;
  }

  let data = err.response?.data;

  // Si la réponse Axios est un Blob (ex: téléchargement en échec avec responseType: 'blob')
  if (typeof Blob !== 'undefined' && data instanceof Blob) {
    try {
      const text = await data.text();
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }

  // Traitement d'un objet de données d'erreur renvoyé par l'API
  if (data && typeof data === 'object') {
    const mainMessage = data.message || '';

    // Concaténation des erreurs de validation par champ si présentes (errors[])
    if (Array.isArray(data.errors) && data.errors.length > 0) {
      const details = data.errors
        .map((e) => {
          const field = e.champ || e.field || '';
          const msg = e.message || e.msg || '';
          if (field && msg) {
            return `${field} : ${msg}`;
          }
          return msg || field;
        })
        .filter(Boolean)
        .join(', ');

      if (details) {
        return mainMessage ? `${mainMessage} (${details})` : details;
      }
    }

    if (mainMessage) {
      return mainMessage;
    }
  }

  // Erreur réseau ou exception JS classique
  if (err.message && typeof err.message === 'string' && !err.response) {
    return err.message;
  }

  return fallbackMessage;
}

export default getErrorMessage;
