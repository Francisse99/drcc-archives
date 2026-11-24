import api from './api';

export const fichierService = {
  /**
   * Télécharge un fichier numérique de manière sécurisée (Bearer token requis)
   * @param {number|string} idFichier
   * @param {string} nomFichier - Nom sous lequel enregistrer le fichier
   */
  async download(idFichier, nomFichier = 'fichier_drcc') {
    const response = await api.get(`/fichiers/${idFichier}/telecharger`, {
      responseType: 'blob',
    });

    const blob = new Blob([response.data], {
      type: response.headers['content-type'] || 'application/octet-stream',
    });

    const downloadUrl = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = downloadUrl;
    link.setAttribute('download', nomFichier);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(downloadUrl);
  },

  /**
   * Récupère les métadonnées d'un fichier numérique
   * @param {number|string} idFichier
   * @returns {Promise<Object>}
   */
  async getById(idFichier) {
    const response = await api.get(`/fichiers/${idFichier}`);
    return response.data?.data?.fichier || null;
  },

  /**
   * Supprime un fichier numérique (Réservé au rôle ADMIN)
   * @param {number|string} idFichier
   * @returns {Promise<Object>}
   */
  async delete(idFichier) {
    const response = await api.delete(`/fichiers/${idFichier}`);
    return response.data;
  },
};

export default fichierService;
