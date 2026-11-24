import api from './api';

export const motCleService = {
  /**
   * Récupère la liste de tous les mots-clés normalisés
   * @param {Object} params - Filtres optionnels (search)
   * @returns {Promise<Array>}
   */
  async getAll(params = {}) {
    const response = await api.get('/mots-cles', { params });
    return response.data?.data?.motsCles || [];
  },

  /**
   * Récupère un mot-clé par son identifiant
   * @param {number|string} id
   * @returns {Promise<Object>}
   */
  async getById(id) {
    const response = await api.get(`/mots-cles/${id}`);
    return response.data?.data?.motCle || null;
  },

  /**
   * Crée un nouveau mot-clé dans le référentiel
   * @param {Object} data - { libelle }
   * @returns {Promise<Object>}
   */
  async create(data) {
    const response = await api.post('/mots-cles', data);
    return response.data?.data?.motCle || null;
  },

  /**
   * Modifie un mot-clé existant
   * @param {number|string} id
   * @param {Object} data - { libelle }
   * @returns {Promise<Object>}
   */
  async update(id, data) {
    const response = await api.put(`/mots-cles/${id}`, data);
    return response.data?.data?.motCle || null;
  },

  /**
   * Supprime un mot-clé (réservé ADMIN, interdit si lié à des archives, RG30)
   * @param {number|string} id
   * @returns {Promise<Object>}
   */
  async delete(id) {
    const response = await api.delete(`/mots-cles/${id}`);
    return response.data;
  },
};

export default motCleService;
