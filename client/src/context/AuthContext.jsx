import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { authService } from '../services/authService';
import { setRefreshUser } from '../services/api';
import { ROLES } from '../utils/constants';
import { AuthContext } from './authContextInstance';
import toast from 'react-hot-toast';

/** Délai entre chaque rafraîchissement silencieux périodique (en ms). */
const POLL_INTERVAL_MS = 60_000;

/**
 * Normalise la liste des permissions renvoyées par le backend (objets Sequelize { code, ... } ou strings)
 * en un tableau simple de codes de permissions uniques (ex: ['archive.read', 'archive.create']).
 *
 * @param {Object} userData
 * @returns {string[]}
 */
const extractPermissionCodes = (userData) => {
  if (!userData || !Array.isArray(userData.permissions)) {
    return [];
  }
  return userData.permissions
    .map((p) => (typeof p === 'string' ? p : p?.code))
    .filter(Boolean);
};

/**
 * Normalise l'objet utilisateur pour que `user.permissions` soit toujours un tableau de chaînes.
 *
 * @param {Object} userData
 * @returns {Object|null}
 */
const normalizeUser = (userData) => {
  if (!userData) return null;
  return {
    ...userData,
    permissions: extractPermissionCodes(userData),
  };
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const savedUser = localStorage.getItem('drcc_user');
      return savedUser ? normalizeUser(JSON.parse(savedUser)) : null;
    } catch {
      return null;
    }
  });

  const [token, setToken] = useState(() => localStorage.getItem('drcc_token') || null);
  const [loading, setLoading] = useState(true);

  // Ref anti-doublon : évite les appels simultanés à refreshUser
  const refreshingRef = useRef(false);
  // Ref sur les permissions précédentes pour détecter les changements silencieux
  const prevPermissionsRef = useRef(null);

  // Fonction pour recharger le profil et les permissions actuelles depuis GET /auth/me.
  // Silencieux : n'affiche aucun loader global. Anti-doublon via refreshingRef.
  const refreshUser = useCallback(async () => {
    if (refreshingRef.current) return null;

    const storedToken = localStorage.getItem('drcc_token');
    if (!storedToken) {
      setUser(null);
      setToken(null);
      return null;
    }

    refreshingRef.current = true;
    try {
      const response = await authService.getMe();
      const freshUser = response.data?.utilisateur;
      if (freshUser) {
        const normalized = normalizeUser(freshUser);
        const freshCodes = extractPermissionCodes(normalized);

        // Détecte un changement de permissions et en informe l'utilisateur discrètement
        if (prevPermissionsRef.current !== null) {
          const prev = prevPermissionsRef.current;
          const changed =
            prev.length !== freshCodes.length ||
            freshCodes.some((c) => !prev.includes(c)) ||
            prev.some((c) => !freshCodes.includes(c));
          if (changed) {
            toast('Vos droits d\'accès ont été modifiés.', {
              id: 'permissions-changed',
              icon: 'ℹ️',
              duration: 5000,
            });
          }
        }
        prevPermissionsRef.current = freshCodes;

        setUser(normalized);
        localStorage.setItem('drcc_user', JSON.stringify(normalized));
        return normalized;
      }
    } catch (err) {
      // Les erreurs 401 et 403 (compte désactivé) sont prises en charge par api.js
      throw err;
    } finally {
      refreshingRef.current = false;
    }
    return null;
  }, []);

  // Enregistrer le callback auprès de l'intercepteur Axios pour resynchronisation sur 403
  useEffect(() => {
    setRefreshUser(refreshUser);
    return () => {
      setRefreshUser(null);
    };
  }, [refreshUser]);

  // Synchronisation et vérification de la session active au chargement
  // Au démarrage de l'application, si un token existe, recharge /auth/me pour rafraîchir utilisateur et permissions
  useEffect(() => {
    let isMounted = true;

    const verifyAuth = async () => {
      const storedToken = localStorage.getItem('drcc_token');
      if (!storedToken) {
        if (isMounted) {
          setUser(null);
          setToken(null);
          setLoading(false);
        }
        return;
      }

      try {
        const response = await authService.getMe();
        if (isMounted) {
          const freshUser = response.data?.utilisateur;
          const normalized = normalizeUser(freshUser);
          const initialCodes = extractPermissionCodes(normalized);
          prevPermissionsRef.current = initialCodes;
          setUser(normalized);
          localStorage.setItem('drcc_user', JSON.stringify(normalized));
        }
      } catch {
        // En cas d'erreur au démarrage (token invalide, expiré ou compte inactif)
        if (isMounted) {
          localStorage.removeItem('drcc_token');
          localStorage.removeItem('drcc_user');
          setUser(null);
          setToken(null);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    verifyAuth();

    return () => {
      isMounted = false;
    };
  }, []);

  // ── Rafraîchissement périodique et événements de visibilité ────────────────
  // Déclenche refreshUser() :
  //   - Toutes les 60 secondes tant que l'onglet est visible et l'utilisateur connecté
  //   - Dès que l'onglet reprend le focus (visibilitychange → visible) ou reçoit le focus
  // Ne s'active pas sur la page de connexion.
  useEffect(() => {
    const isLoginPage = () => window.location.pathname === '/login';

    const silentRefresh = () => {
      if (!localStorage.getItem('drcc_token') || isLoginPage()) return;
      refreshUser().catch(() => {});
    };

    // Reprise de visibilité
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        silentRefresh();
      }
    };

    // Reprise de focus de la fenêtre
    const handleFocus = () => {
      silentRefresh();
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('focus', handleFocus);

    // Minuterie périodique : active seulement quand l'onglet est visible
    const startTimer = () =>
      setInterval(() => {
        if (document.visibilityState === 'visible') {
          silentRefresh();
        }
      }, POLL_INTERVAL_MS);

    let timer = startTimer();

    // Repart proprement quand l'onglet redevient visible (pas besoin d'attendre 60s)
    const handleRestart = () => {
      if (document.visibilityState === 'hidden') {
        clearInterval(timer);
      } else {
        clearInterval(timer);
        timer = startTimer();
      }
    };
    document.addEventListener('visibilitychange', handleRestart);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      document.removeEventListener('visibilitychange', handleRestart);
      window.removeEventListener('focus', handleFocus);
      clearInterval(timer);
    };
  }, [refreshUser]);

  const login = async (credentials) => {
    const res = await authService.login(credentials);
    const { token: receivedToken, utilisateur: receivedUser } = res.data;

    localStorage.setItem('drcc_token', receivedToken);
    setToken(receivedToken);

    // Recharger /auth/me pour obtenir immédiatement les permissions réelles (car /auth/login ne renvoie que le rôle)
    try {
      const meRes = await authService.getMe();
      const fullUser = normalizeUser(meRes.data?.utilisateur) || normalizeUser(receivedUser);
      const initialCodes = extractPermissionCodes(fullUser);
      prevPermissionsRef.current = initialCodes;
      localStorage.setItem('drcc_user', JSON.stringify(fullUser));
      setUser(fullUser);
    } catch {
      const normalized = normalizeUser(receivedUser);
      prevPermissionsRef.current = extractPermissionCodes(normalized);
      localStorage.setItem('drcc_user', JSON.stringify(normalized));
      setUser(normalized);
    }

    return res;
  };

  const logout = async () => {
    try {
      await authService.logout();
    } finally {
      prevPermissionsRef.current = null;
      localStorage.removeItem('drcc_token');
      localStorage.removeItem('drcc_user');
      setToken(null);
      setUser(null);
    }
  };

  const isAdmin = user?.role?.nom === ROLES.ADMIN || user?.id_role === 1;

  const permissions = useMemo(() => {
    return extractPermissionCodes(user);
  }, [user]);

  const hasPermission = useCallback(
    (code) => {
      if (isAdmin) return true;
      return permissions.includes(code);
    },
    [isAdmin, permissions]
  );

  const value = {
    user,
    token,
    loading,
    isAuthenticated: !!token && !!user,
    isAdmin,
    permissions,
    hasPermission,
    refreshUser,
    login,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export default AuthProvider;
