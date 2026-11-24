import { useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import toast from 'react-hot-toast';

/**
 * AuthSync — composant invisible monté dans le MainLayout.
 *
 * Rôle : déclencher un rafraîchissement silencieux de `/auth/me` à chaque
 * changement de route. Permet à l'interface de l'agent de refléter
 * immédiatement une modification de ses permissions ou de son statut effectuée
 * par un administrateur, sans nécessiter un rechargement de page complet.
 *
 * Ne rend rien côté DOM.
 * N'affiche aucun loader global (rafraîchissement totalement silencieux).
 * La protection contre les appels simultanés est assurée par `refreshUser` lui-même.
 */
const AuthSync = () => {
  const { refreshUser, hasPermission, isAdmin } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const prevLocationRef = useRef(null);

  useEffect(() => {
    // Ne pas rafraîchir si on est déjà sur la page de connexion
    if (location.pathname === '/login') return;

    // Ne pas rafraîchir si la route n'a pas changé (évite le double-appel initial)
    if (prevLocationRef.current === location.pathname) return;
    prevLocationRef.current = location.pathname;

    // Rafraîchissement silencieux
    refreshUser()
      .then((freshUser) => {
        if (!freshUser || isAdmin) return;

        // Vérifie si la route actuelle nécessite une permission que l'agent n'a plus
        const permissionForPath = {
          '/archives/nouveau': 'archive.create',
          '/archives': 'archive.read',
        };

        // Vérification sur les routes paramétrées
        const path = location.pathname;
        let requiredPermission = permissionForPath[path];

        // Vérifie les routes paramétrées (/archives/:id/modifier, /archives/:id)
        if (!requiredPermission) {
          if (path.match(/^\/archives\/[^/]+\/modifier$/)) {
            requiredPermission = 'archive.update';
          } else if (path.match(/^\/archives\/[^/]+$/) && !path.includes('supprimees')) {
            requiredPermission = 'archive.read';
          }
        }

        if (requiredPermission) {
          const freshPerms = Array.isArray(freshUser.permissions)
            ? freshUser.permissions.map((p) => (typeof p === 'string' ? p : p?.code))
            : [];
          const stillAllowed = freshPerms.includes(requiredPermission);
          if (!stillAllowed) {
            toast.error('Vous n\'avez plus les droits nécessaires pour accéder à cette page.', {
              id: 'permission-revoked-redirect',
              duration: 5000,
            });
            navigate('/dashboard', { replace: true });
          }
        }
      })
      .catch(() => {
        // Les erreurs 401 / 403-désactivé sont gérées par l'intercepteur Axios dans api.js
      });
  }, [location.pathname, refreshUser, isAdmin, navigate]);

  // Composant purement logique : ne rend rien
  return null;
};

export default AuthSync;
