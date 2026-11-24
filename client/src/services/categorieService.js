import api from './api';

export const categorieService = {
  /**
   * Récupère la liste des catégories
   * @param {Object} [params] - Paramètres optionnels : { actif: 'true' | 'false' }
   * @returns {Promise<Array>}
   */
  async getAll(params = {}) {
    const response = await api.get('/categories', { params });
    return response.data?.data?.categories || [];
  },

  /**
   * Récupère une catégorie par son identifiant avec ses archives associées
   * @param {number|string} id
   * @returns {Promise<Object>}
   */
  async getById(id) {
    const response = await api.get(`/categories/${id}`);
    return response.data?.data?.categorie || null;
  },

  /**
   * Crée une nouvelle catégorie
   * @param {Object} data - { nom, description }
   * @returns {Promise<Object>}
   */
  async create(data) {
    const response = await api.post('/categories', data);
    return response.data?.data?.categorie || null;
  },

  /**
   * Modifie une catégorie existante
   * @param {number|string} id
   * @param {Object} data - { nom, description }
   * @returns {Promise<Object>}
   */
  async update(id, data) {
    const response = await api.put(`/categories/${id}`, data);
    return response.data?.data?.categorie || null;
  },

  /**
   * Active ou désactive une catégorie (RG13)
   * @param {number|string} id
   * @param {boolean} actif
   * @returns {Promise<Object>}
   */
  async toggleActif(id, actif) {
    const response = await api.patch(`/categories/${id}/actif`, { actif });
    return response.data?.data?.categorie || null;
  },

  /**
   * Supprime une catégorie (ADMIN uniquement - rejeté si archives liées RG13)
   * @param {number|string} id
   * @returns {Promise<Object>}
   */
  async delete(id) {
    const response = await api.delete(`/categories/${id}`);
    return response.data;
  },
};

export default categorieService;
