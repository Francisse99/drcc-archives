import api from './api';

export const authService = {
  /**
   * Connexion avec login et mot_de_passe
   * @param {{ login: string, mot_de_passe: string }} credentials
   */
  async login(credentials) {
    const response = await api.post('/auth/login', credentials);
    return response.data; // { success: true, data: { token, utilisateur } }
  },

  /**
   * Récupère le profil de l'utilisateur connecté
   */
  async getMe() {
    const response = await api.get('/auth/me');
    return response.data; // { success: true, data: { utilisateur } }
  },

  /**
   * Déconnexion (informe le backend et permet au client de nettoyer le stockage)
   */
  async logout() {
    try {
      await api.post('/auth/logout');
    } catch {
      // Ignorer l'erreur côté serveur car le JWT est stateless
    }
  },
};
