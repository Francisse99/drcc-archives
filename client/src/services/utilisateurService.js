import api from './api';

export const utilisateurService = {
  /**
   * Récupère la liste paginée et filtrable des utilisateurs
   * @param {Object} params - { page, limit, search, actif }
   * @returns {Promise<{ total: number, page: number, totalPages: number, utilisateurs: Array }>}
   */
  async getAll(params = {}) {
    const cleanParams = Object.entries(params).reduce((acc, [key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        acc[key] = value;
      }
      return acc;
    }, {});

    const response = await api.get('/utilisateurs', { params: cleanParams });
    return (
      response.data?.data || {
        total: 0,
        page: 1,
        totalPages: 1,
        utilisateurs: [],
      }
    );
  },

  /**
   * Récupère les détails d'un utilisateur
   * @param {number|string} id
   * @returns {Promise<Object>}
   */
  async getById(id) {
    const response = await api.get(`/utilisateurs/${id}`);
    return response.data?.data?.utilisateur || null;
  },

  /**
   * Crée un nouveau compte utilisateur
   * @param {Object} data - { nom, prenom, login, mot_de_passe, id_role, email, actif }
   * @returns {Promise<Object>}
   */
  async create(data) {
    const response = await api.post('/utilisateurs', data);
    return response.data?.data?.utilisateur || null;
  },

  /**
   * Modifie un compte utilisateur
   * @param {number|string} id
   * @param {Object} data - { nom, prenom, login, mot_de_passe, id_role, email }
   * @returns {Promise<Object>}
   */
  async update(id, data) {
    const response = await api.put(`/utilisateurs/${id}`, data);
    return response.data?.data?.utilisateur || null;
  },

  /**
   * Active ou suspend un compte utilisateur (RG14)
   * @param {number|string} id
   * @param {boolean} actif
   * @returns {Promise<Object>}
   */
  async toggleActif(id, actif) {
    const response = await api.patch(`/utilisateurs/${id}/actif`, { actif });
    return response.data?.data?.utilisateur || null;
  },

  /**
   * Récupère les permissions d'un agent (ADMIN, RG16, RG17)
   * @param {number|string} id
   * @returns {Promise<Object>}
   */
  async getPermissions(id) {
    const response = await api.get(`/utilisateurs/${id}/permissions`);
    return response.data?.data?.utilisateur || null;
  },

  /**
   * Remplace l'intégralité des permissions d'un agent (ADMIN, RG18, RG19, RG28)
   * @param {number|string} id
   * @param {Array<string>} permissions
   * @returns {Promise<Object>}
   */
  async setPermissions(id, permissions) {
    const response = await api.put(`/utilisateurs/${id}/permissions`, {
      permissions,
    });
    return response.data?.data?.utilisateur || null;
  },
};

export default utilisateurService;
