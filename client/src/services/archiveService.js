import api from './api';

export const archiveService = {
  /**
   * Récupère la liste paginée et filtrée des archives (RG16)
   * @param {Object} params - Paramètres de recherche et pagination
   * @returns {Promise<{ total: number, page: number, limit: number, totalPages: number, archives: Array }>}
   */
  async getAll(params = {}) {
    // Nettoyer les paramètres vides ou indéfinis
    const cleanParams = Object.entries(params).reduce((acc, [key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        acc[key] = value;
      }
      return acc;
    }, {});

    const response = await api.get('/archives', { params: cleanParams });
    return response.data?.data || { total: 0, page: 1, limit: 10, totalPages: 0, archives: [] };
  },

  /**
   * Récupère le détail complet d'une archive par son identifiant
   * @param {number|string} id
   * @returns {Promise<Object>}
   */
  async getById(id) {
    const response = await api.get(`/archives/${id}`);
    return response.data?.data?.archive || null;
  },

  /**
   * Enregistre une nouvelle archive (RG04, RG07, RG08)
   * @param {Object} data - { titre, id_categorie, type_contenu, date_production, description, supports, mots_cles }
   * @returns {Promise<Object>}
   */
  async create(data) {
    const response = await api.post('/archives', data);
    return response.data?.data?.archive || null;
  },

  /**
   * Modifie une archive existante (RG05)
   * @param {number|string} id
   * @param {Object} data - { titre, id_categorie, type_contenu, date_production, description, supports, mots_cles }
   * @returns {Promise<Object>}
   */
  async update(id, data) {
    const response = await api.put(`/archives/${id}`, data);
    return response.data?.data?.archive || null;
  },

  /**
   * Téléverse un ou plusieurs fichiers numériques associés à l'archive (RG09, RG12)
   * @param {number|string} idArchive
   * @param {FormData} formData - Contenant les fichiers sous la clé 'fichiers'
   * @param {Function} [onUploadProgress] - Callback de suivi de progression
   * @returns {Promise<Array>}
   */
  async uploadFiles(idArchive, formData, onUploadProgress) {
    const response = await api.post(`/archives/${idArchive}/fichiers`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      onUploadProgress,
    });
    return response.data?.data?.fichiers || [];
  },

  /**
   * Associe un ou plusieurs supports physiques à l'archive (RG10)
   * @param {number|string} idArchive
   * @param {Array<number>} supports - Tableau d'identifiants de supports
   * @returns {Promise<Array>}
   */
  async addSupports(idArchive, supports) {
    const response = await api.post(`/archives/${idArchive}/supports`, { supports });
    return response.data?.data?.supports || [];
  },

  /**
   * Dissocie un support physique d'une archive
   * @param {number|string} idArchive
   * @param {number|string} idSupport
   * @returns {Promise<Object>}
   */
  async removeSupport(idArchive, idSupport) {
    const response = await api.delete(`/archives/${idArchive}/supports/${idSupport}`);
    return response.data;
  },

  /**
   * V2 — Suppression logique d'une archive (soft delete, RG21)
   * Requiert la permission archive.delete
   * @param {number|string} id
   * @returns {Promise<Object>}
   */
  async delete(id) {
    const response = await api.delete(`/archives/${id}`);
    return response.data;
  },

  /**
   * V2 — Récupère la liste paginée des archives supprimées logiquement (RG21, RG22)
   * Réservé à l'ADMIN
   * @param {Object} [params={}] - { page, limit }
   * @returns {Promise<{ total: number, page: number, limit: number, totalPages: number, archives: Array }>}
   */
  async getSupprimees(params = {}) {
    const response = await api.get('/archives/supprimees', { params });
    return response.data?.data || { total: 0, page: 1, limit: 10, totalPages: 0, archives: [] };
  },

  /**
   * V2 — Récupère le détail d'une archive supprimée logiquement (RG21, RG22)
   * Réservé à l'ADMIN
   * @param {number|string} id
   * @returns {Promise<Object>}
   */
  async getSupprimeeById(id) {
    const response = await api.get(`/archives/supprimees/${id}`);
    return response.data?.data?.archive || null;
  },

  /**
   * V2 — Restaure une archive supprimée logiquement (RG22)
   * Réservé à l'ADMIN
   * @param {number|string} id
   * @returns {Promise<Object>}
   */
  async restore(id) {
    const response = await api.patch(`/archives/${id}/restaurer`);
    return response.data;
  },
};

export default archiveService;
