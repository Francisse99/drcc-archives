import { useEffect, useRef } from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../hooks/useAuth';

/**
 * Route protégée par permission granulaire (V2).
 * Vérifie si l'utilisateur connecté dispose de la permission requise (ou est ADMIN).
 * Redirige vers /dashboard avec un message d'alerte en cas de droits insuffisants.
 *
 * Réagit en temps réel aux changements de `permissions` dans le contexte AuthContext :
 * si un admin révoque une permission, ce composant reçoit les nouvelles permissions
 * via le contexte React dès que `refreshUser()` a mis à jour l'état, et redirige
 * immédiatement l'agent si sa route n'est plus autorisée.
 *
 * @param {{ permission: string, children?: React.ReactNode }} props
 */
export const PermissionRoute = ({ permission, children }) => {
  const { isAuthenticated, hasPermission, loading } = useAuth();

  const allowed = hasPermission(permission);
  // Ref pour ne déclencher le toast qu'une seule fois par transition "autorisé → refusé"
  const wasAllowedRef = useRef(null);

  useEffect(() => {
    if (loading || !isAuthenticated) return;

    if (!allowed && wasAllowedRef.current === true) {
      // La permission vient d'être révoquée en cours de session
      toast.error(
        'Vous n\'avez plus les droits nécessaires pour accéder à cette page.',
        { id: `permission-revoked-${permission}`, duration: 5000 }
      );
    } else if (!allowed && wasAllowedRef.current === null) {
      // Premier accès refusé (jamais eu la permission)
      toast.error(
        'Vous ne disposez pas des permissions requises pour accéder à cette page.',
        { id: `forbidden-route-${permission}` }
      );
    }

    wasAllowedRef.current = allowed;
  }, [loading, isAuthenticated, allowed, permission]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-900">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
            Vérification des droits...
          </p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (!allowed) {
    return <Navigate to="/dashboard" replace />;
  }

  return children ? children : <Outlet />;
};

export default PermissionRoute;

