import api from './api';

export const supportService = {
  /**
   * Récupère la liste de tous les supports physiques répertoriés
   * @param {Object} params - Filtres optionnels (search, type_support)
   * @returns {Promise<Array>}
   */
  async getAll(params = {}) {
    const response = await api.get('/supports', { params });
    return response.data?.data?.supports || [];
  },

  /**
   * Récupère un support physique par son identifiant
   * @param {number|string} id
   * @returns {Promise<Object>}
   */
  async getById(id) {
    const response = await api.get(`/supports/${id}`);
    return response.data?.data?.support || null;
  },

  /**
   * Crée un nouveau support physique
   * @param {Object} data - { type_support, reference_support, capacite, emplacement }
   * @returns {Promise<Object>}
   */
  async create(data) {
    const response = await api.post('/supports', data);
    return response.data?.data?.support || null;
  },

  /**
   * Modifie un support physique existant
   * @param {number|string} id
   * @param {Object} data - { type_support, reference_support, capacite, emplacement }
   * @returns {Promise<Object>}
   */
  async update(id, data) {
    const response = await api.put(`/supports/${id}`, data);
    return response.data?.data?.support || null;
  },

  /**
   * Supprime un support physique (ADMIN uniquement - rejeté si archives liées)
   * @param {number|string} id
   * @returns {Promise<Object>}
   */
  async delete(id) {
    const response = await api.delete(`/supports/${id}`);
    return response.data;
  },
};

export default supportService;
