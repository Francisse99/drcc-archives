import api from './api';

export const statistiqueService = {
  /**
   * Récupère l'ensemble des indicateurs globaux et répartitions de la plateforme
   * @returns {Promise<{ totaux: Object, repartitions: Object }>}
   */
  async getStats() {
    const response = await api.get('/statistiques');
    // Le contrôleur retourne : { success: true, data: { statistiques: { totaux, repartitions } } }
    return response.data?.data?.statistiques || null;
  },
};

export default statistiqueService;
