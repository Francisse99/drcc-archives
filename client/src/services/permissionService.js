import api from './api';

export const permissionService = {
  /**
   * Récupère le référentiel des 4 permissions définies (ADMIN)
   * @returns {Promise<Array<{ id_permission: number, code: string, nom: string, description: string }>>}
   */
  async getAll() {
    const response = await api.get('/permissions');
    return response.data?.data?.permissions || [];
  },

  /**
   * Récupère les permissions actuelles d'un agent (ADMIN)
   * @param {number|string} idUtilisateur
   * @returns {Promise<Object>} Utilisateur avec son tableau de permissions
   */
  async getUserPermissions(idUtilisateur) {
    const response = await api.get(`/utilisateurs/${idUtilisateur}/permissions`);
    return response.data?.data?.utilisateur || null;
  },

  /**
   * Remplace intégralement les permissions d'un agent (ADMIN)
   * RG18 : Seul l'ADMIN gère les permissions
   * RG19 : archive.read obligatoire pour create/update/delete
   * RG28 : retirer archive.read retire automatiquement toutes les autres
   * @param {number|string} idUtilisateur
   * @param {Array<string>} permissions - Tableau des codes de permissions (ex: ['archive.read', 'archive.create'])
   * @returns {Promise<Object>} Utilisateur mis à jour
   */
  async setUserPermissions(idUtilisateur, permissions) {
    const response = await api.put(`/utilisateurs/${idUtilisateur}/permissions`, {
      permissions,
    });
    return response.data?.data?.utilisateur || null;
  },
};

export default permissionService;
