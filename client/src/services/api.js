import axios from 'axios';
import toast from 'react-hot-toast';
import { API_BASE_URL } from '../utils/constants';

// Callback optionnel pour navigation SPA fluide via React Router sans dépendance circulaire
let navigateCallback = null;

export const setNavigate = (navigateFn) => {
  navigateCallback = navigateFn;
};

// Callback pour resynchroniser les données et permissions utilisateur
let refreshUserCallback = null;

export const setRefreshUser = (refreshFn) => {
  refreshUserCallback = refreshFn;
};

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || API_BASE_URL || 'http://localhost:3000/api/v1',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000,
});

// Intercepteur pour injecter le token JWT dans l'en-tête Authorization
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('drcc_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Intercepteur pour gérer les réponses et les erreurs de session
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const message = error.response?.data?.message || '';

    // Détection d'un compte expressément désactivé par un administrateur (RG14)
    const isDeactivated = status === 403 && /désactivé|desactive/i.test(message);

    // Cas 1 : Token manquant/invalide/expiré (401) OU Compte désactivé (403 avec mention désactivé)
    if (status === 401 || isDeactivated) {
      localStorage.removeItem('drcc_token');
      localStorage.removeItem('drcc_user');

      const targetPath = isDeactivated ? '/login?deactivated=1' : '/login?expired=1';

      if (navigateCallback) {
        navigateCallback(targetPath);
      } else if (window.location.pathname !== '/login') {
        window.location.href = targetPath;
      }
    }

    // Cas 2 : Erreur 403 ordinaire (permissions insuffisantes d'un agent)
    // -> La session utilisateur est scrupuleusement conservée (aucune suppression de token).
    // -> Affichage d'un message clair et resynchronisation des permissions via refreshUser().
    else if (status === 403) {
      const forbiddenMessage =
        message || 'Accès refusé : vous ne disposez pas des permissions requises pour cette action.';
      toast.error(forbiddenMessage, { id: 'permission-denied-toast' });

      if (refreshUserCallback && !error.config?.url?.includes('/auth/me')) {
        refreshUserCallback().catch(() => {});
      }
    }

    return Promise.reject(error);
  }
);

export default api;
