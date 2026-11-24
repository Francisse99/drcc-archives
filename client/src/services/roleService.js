import api from './api';

export const roleService = {
  /**
   * Récupère la liste de tous les rôles système
   * @returns {Promise<Array>}
   */
  async getAll() {
    const response = await api.get('/roles');
    return response.data?.data?.roles || [];
  },
};

export default roleService;
