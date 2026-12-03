import { useState, useEffect } from 'react';
import {
  Users,
  Plus,
  Edit,
  Shield,
  KeyRound,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Search,
  Filter,
  AlertCircle,
  UserCheck,
  UserX,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { utilisateurService } from '../services/utilisateurService';
import { permissionService } from '../services/permissionService';
import { useAuth } from '../hooks/useAuth';
import UserFormModal from '../components/users/UserFormModal';
import UserPermissionsModal from '../components/users/UserPermissionsModal';
import Pagination from '../components/common/Pagination';
import EmptyState from '../components/common/EmptyState';
import { TableSkeleton } from '../components/common/Skeleton';
import { formatDate } from '../utils/formatDate';
import { formatPlural } from '../utils/formatPlural';

export const UtilisateursPage = () => {
  const { user: currentLoggedAdmin } = useAuth();

  const [users, setUsers] = useState([]);
  const [userPermissionsMap, setUserPermissionsMap] = useState({});
  const [pagination, setPagination] = useState({ total: 0, totalPages: 1, page: 1, limit: 10 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Filtres
  const [search, setSearch] = useState('');
  const [filterActif, setFilterActif] = useState(''); // '' | 'true' | 'false'
  const [currentPage, setCurrentPage] = useState(1);

  // Modals
  const [modalOpen, setModalOpen] = useState(false);
  const [userToEdit, setUserToEdit] = useState(null);
  const [userForPermissions, setUserForPermissions] = useState(null);

  // Modal confirmation de suspension
  const [userToToggleStatus, setUserToToggleStatus] = useState(null);
  const [statusToggling, setStatusToggling] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  // Charger les utilisateurs
  useEffect(() => {
    let isCancelled = false;

    const loadUsers = async () => {
      setLoading(true);
      setError('');
      try {
        const result = await utilisateurService.getAll({
          page: currentPage,
          limit: 10,
          search,
          actif: filterActif,
        });

        if (!isCancelled) {
          const list = result.utilisateurs || [];
          setUsers(list);
          setPagination({
            total: result.total || 0,
            totalPages: result.totalPages || 1,
            page: result.page || 1,
            limit: 10,
          });

          // Récupérer les permissions actuelles des agents (RG16, RG17)
          const agents = list.filter((u) => u.role?.nom === 'AGENT');
          Promise.all(
            agents.map(async (ag) => {
              try {
                const res = await permissionService.getUserPermissions(ag.id_utilisateur);
                return [
                  ag.id_utilisateur,
                  (res?.permissions || []).map((p) => (typeof p === 'string' ? p : p.code)),
                ];
              } catch {
                return [ag.id_utilisateur, []];
              }
            })
          ).then((entries) => {
            if (!isCancelled) {
              setUserPermissionsMap((prev) => ({
                ...prev,
                ...Object.fromEntries(entries),
              }));
            }
          });
        }
      } catch (err) {
        if (!isCancelled) {
          setError(
            err.response?.data?.message ||
              'Impossible de charger la liste des utilisateurs.'
          );
        }
      } finally {
        if (!isCancelled) {
          setLoading(false);
        }
      }
    };

    loadUsers();

    return () => {
      isCancelled = true;
    };
  }, [currentPage, search, filterActif, refreshKey]);

  // Rafraîchissement silencieux au retour sur l'onglet
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        setRefreshKey((k) => k + 1);
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, []);

  // Recharger manuellement après modification
  const refreshUsers = async () => {
    try {
      const result = await utilisateurService.getAll({
        page: currentPage,
        limit: 10,
        search,
        actif: filterActif,
      });
      const list = result.utilisateurs || [];
      setUsers(list);
      setPagination({
        total: result.total || 0,
        totalPages: result.totalPages || 1,
        page: result.page || 1,
        limit: 10,
      });

      const agents = list.filter((u) => u.role?.nom === 'AGENT');
      const entries = await Promise.all(
        agents.map(async (ag) => {
          try {
            const res = await permissionService.getUserPermissions(ag.id_utilisateur);
            return [
              ag.id_utilisateur,
              (res?.permissions || []).map((p) => (typeof p === 'string' ? p : p.code)),
            ];
          } catch {
            return [ag.id_utilisateur, []];
          }
        })
      );
      setUserPermissionsMap((prev) => ({
        ...prev,
        ...Object.fromEntries(entries),
      }));
    } catch {
      // Ignorer
    }
  };

  const handleOpenCreate = () => {
    setUserToEdit(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (user) => {
    setUserToEdit(user);
    setModalOpen(true);
  };

  // Demander confirmation avant de basculer le statut actif/suspendu
  const requestToggleStatus = (u) => {
    // Règle de sécurité : interdire l'auto-désactivation
    if (
      currentLoggedAdmin &&
      parseInt(u.id_utilisateur, 10) === parseInt(currentLoggedAdmin.id_utilisateur, 10) &&
      u.actif
    ) {
      toast.error('Sécurité : vous ne pouvez pas désactiver votre propre compte administrateur.');
      return;
    }

    setUserToToggleStatus(u);
  };

  // Confirmer le basculement d'activation / suspension
  const confirmToggleStatus = async () => {
    if (!userToToggleStatus) return;

    setStatusToggling(true);
    const newStatus = !userToToggleStatus.actif;

    try {
      await utilisateurService.toggleActif(
        userToToggleStatus.id_utilisateur,
        newStatus
      );

      toast.success(
        newStatus
          ? `Compte de "${userToToggleStatus.login}" réactivé avec succès`
          : `Compte de "${userToToggleStatus.login}" suspendu`
      );

      setUserToToggleStatus(null);
      refreshUsers();
    } catch (err) {
      const message =
        err.response?.data?.message ||
        'Erreur lors de la mise à jour du statut du compte';
      toast.error(message);
    } finally {
      setStatusToggling(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* En-tête de page */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">
              Administration des utilisateurs
            </h1>
            {!loading && (
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-900">
                {formatPlural(pagination.total, 'compte')}
              </span>
            )}
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Gestion des comptes et des droits d'accès des utilisateurs
          </p>
        </div>

        <button
          onClick={handleOpenCreate}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-xl transition-colors shadow-xs shadow-blue-500/20 cursor-pointer w-fit"
        >
          <Plus className="w-4 h-4" />
          <span>Nouvel utilisateur</span>
        </button>
      </div>

      {/* Barre de filtres et recherche */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs flex flex-col sm:flex-row items-center gap-3">
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Rechercher par nom, prénom, login ou email..."
            className="w-full pl-10 pr-4 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
          />
        </div>

        <div className="relative w-full sm:w-52 shrink-0">
          <Filter className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <select
            value={filterActif}
            onChange={(e) => {
              setFilterActif(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full pl-9 pr-8 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all appearance-none cursor-pointer"
          >
            <option value="">Tous les statuts</option>
            <option value="true">Actifs uniquement</option>
            <option value="false">Suspendus</option>
          </select>
        </div>
      </div>

      {/* Tableau des utilisateurs */}
      {loading ? (
        <TableSkeleton rows={5} cols={5} />
      ) : error ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-10 text-center space-y-4 max-w-md mx-auto shadow-xs">
          <AlertCircle className="w-8 h-8 text-red-500 mx-auto" />
          <p className="text-xs text-slate-600 dark:text-slate-400">{error}</p>
          <button
            onClick={refreshUsers}
            className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-xl transition-colors cursor-pointer"
          >
            Réessayer
          </button>
        </div>
      ) : users.length === 0 ? (
        <EmptyState
          icon={Users}
          title="Aucun utilisateur trouvé"
          description={
            search || filterActif
              ? "Aucun compte utilisateur ne correspond à vos filtres de recherche."
              : "Aucun utilisateur répertorié dans la base."
          }
        />
      ) : (
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 uppercase tracking-wider font-semibold">
                  <tr>
                    <th className="px-5 py-3.5">Utilisateur</th>
                    <th className="px-5 py-3.5">Rôle</th>
                    <th className="px-5 py-3.5">Permissions</th>
                    <th className="px-5 py-3.5">Statut</th>
                    <th className="px-5 py-3.5">Date de création</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {users.map((u) => {
                    const isSelf =
                      currentLoggedAdmin &&
                      parseInt(u.id_utilisateur, 10) === parseInt(currentLoggedAdmin.id_utilisateur, 10);
                    const isAdminRole = u.role?.nom === 'ADMIN';

                    return (
                      <tr
                        key={u.id_utilisateur}
                        className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-xl bg-blue-100 dark:bg-blue-950/80 text-blue-700 dark:text-blue-300 font-bold flex items-center justify-center shrink-0 text-xs shadow-2xs">
                              {u.prenom?.[0]?.toUpperCase()}
                              {u.nom?.[0]?.toUpperCase()}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="font-bold text-slate-900 dark:text-slate-100 truncate">
                                  {[u.prenom, u.nom].filter(Boolean).join(' ')}
                                </span>
                                {isSelf && (
                                  <span className="px-1.5 py-0.2 rounded-md bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400 text-[10px] font-semibold border border-blue-200 dark:border-blue-800">
                                    Vous
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-2 text-[11px] text-slate-400 font-mono mt-0.5">
                                <span>@{u.login}</span>
                                {u.email && (
                                  <>
                                    <span>•</span>
                                    <span className="truncate">{u.email}</span>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>
                        </td>

                        <td className="px-5 py-4">
                          {isAdminRole ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-purple-100 dark:bg-purple-950 text-purple-800 dark:text-purple-300 border border-purple-200 dark:border-purple-800">
                              <Shield className="w-3 h-3 text-purple-600" />
                              <span>Administrateur</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                              <span>Agent</span>
                            </span>
                          )}
                        </td>

                        {/* Permissions actuelles (RG16, RG17) */}
                        <td className="px-5 py-4">
                          {isAdminRole ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800">
                              <Shield className="w-3 h-3 text-purple-600" />
                              <span>Tous les droits (non modifiable)</span>
                            </span>
                          ) : (
                            <div className="flex flex-wrap gap-1 max-w-xs">
                              {(() => {
                                const perms =
                                  userPermissionsMap[u.id_utilisateur] ||
                                  u.permissions ||
                                  [];
                                if (!perms || perms.length === 0) {
                                  return (
                                    <span className="text-[11px] text-slate-400 dark:text-slate-500 italic">
                                      Aucune permission
                                    </span>
                                  );
                                }
                                return perms.map((p) => {
                                  const code = typeof p === 'string' ? p : p.code;
                                  const label =
                                    code === 'archive.read'
                                      ? 'Lecture'
                                      : code === 'archive.create'
                                      ? 'Création'
                                      : code === 'archive.update'
                                      ? 'Modification'
                                      : code === 'archive.delete'
                                      ? 'Suppression'
                                      : code;
                                  return (
                                    <span
                                      key={code}
                                      className="px-2 py-0.5 rounded-md text-[10px] font-medium bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800"
                                    >
                                      {label}
                                    </span>
                                  );
                                });
                              })()}
                            </div>
                          )}
                        </td>

                        <td className="px-5 py-4">
                          <button
                            type="button"
                            onClick={() => requestToggleStatus(u)}
                            disabled={isSelf && u.actif}
                            className={`inline-flex items-center gap-1.5 transition-opacity ${
                              isSelf && u.actif
                                ? 'opacity-70 cursor-not-allowed'
                                : 'cursor-pointer hover:opacity-80'
                            }`}
                            title={
                              isSelf && u.actif
                                ? 'Vous ne pouvez pas désactiver votre propre compte'
                                : 'Cliquer pour changer le statut'
                            }
                          >
                            {u.actif ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900">
                                <CheckCircle className="w-3 h-3 text-emerald-600" />
                                <span>Actif</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-red-50 dark:bg-red-950/60 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-900">
                                <XCircle className="w-3 h-3 text-red-600" />
                                <span>Suspendu</span>
                              </span>
                            )}
                          </button>
                        </td>

                        <td className="px-5 py-4 text-slate-500 dark:text-slate-400 font-mono text-[11px]">
                          {u.created_at || u.createdAt
                            ? formatDate(u.created_at || u.createdAt)
                            : '—'}
                        </td>

                        <td className="px-5 py-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {!isAdminRole && (
                              <button
                                type="button"
                                onClick={() => setUserForPermissions(u)}
                                title="Gérer les permissions de l'agent"
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900 border border-blue-200 dark:border-blue-800 rounded-lg transition-colors cursor-pointer"
                              >
                                <KeyRound className="w-3.5 h-3.5" />
                                <span>Permissions</span>
                              </button>
                            )}

                            <button
                              onClick={() => handleOpenEdit(u)}
                              title="Modifier ce compte"
                              className="p-1.5 text-slate-600 dark:text-slate-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/60 rounded-lg transition-colors cursor-pointer"
                            >
                              <Edit className="w-4 h-4" />
                            </button>

                            {!(isSelf && u.actif) && (
                              <button
                                onClick={() => requestToggleStatus(u)}
                                title={
                                  u.actif
                                    ? 'Suspendre ce compte'
                                    : 'Réactiver ce compte'
                                }
                                className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                                  u.actif
                                    ? 'text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/60'
                                    : 'text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/60'
                                }`}
                              >
                                {u.actif ? (
                                  <UserX className="w-4 h-4" />
                                ) : (
                                  <UserCheck className="w-4 h-4" />
                                )}
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Pagination */}
          {pagination.totalPages > 1 && (
            <div className="flex justify-center pt-2">
              <Pagination
                currentPage={currentPage}
                totalPages={pagination.totalPages}
                onPageChange={setCurrentPage}
              />
            </div>
          )}
        </div>
      )}

      {/* Modal Création / Modification d'utilisateur */}
      {modalOpen && (
        <UserFormModal
          key={userToEdit ? userToEdit.id_utilisateur : 'new-user'}
          isOpen={modalOpen}
          onClose={() => setModalOpen(false)}
          userToEdit={userToEdit}
          onSuccess={refreshUsers}
        />
      )}

      {/* Modal Confirmation de bascule d'état (Activation / Suspension) */}
      {userToToggleStatus && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  userToToggleStatus.actif
                    ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400'
                    : 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400'
                }`}
              >
                {userToToggleStatus.actif ? (
                  <AlertTriangle className="w-5 h-5" />
                ) : (
                  <UserCheck className="w-5 h-5" />
                )}
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {userToToggleStatus.actif
                    ? 'Suspendre le compte'
                    : 'Réactiver le compte'}
                </h3>
              </div>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              {userToToggleStatus.actif ? (
                <>
                  Voulez-vous suspendre l'accès pour l'utilisateur{' '}
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    {[userToToggleStatus.prenom, userToToggleStatus.nom].filter(Boolean).join(' ')}
                  </span>{' '}
                  (<span className="font-mono">@{userToToggleStatus.login}</span>) ? L'utilisateur ne pourra plus se connecter ni effectuer d'actions dans l'application.
                </>
              ) : (
                <>
                  Voulez-vous réactiver l'accès pour l'utilisateur{' '}
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    {[userToToggleStatus.prenom, userToToggleStatus.nom].filter(Boolean).join(' ')}
                  </span>{' '}
                  (<span className="font-mono">@{userToToggleStatus.login}</span>) ?
                </>
              )}
            </p>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setUserToToggleStatus(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition-colors cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={confirmToggleStatus}
                disabled={statusToggling}
                className={`px-4 py-2 text-xs font-semibold text-white rounded-xl transition-colors cursor-pointer flex items-center gap-1.5 shadow-xs ${
                  userToToggleStatus.actif
                    ? 'bg-amber-600 hover:bg-amber-500'
                    : 'bg-emerald-600 hover:bg-emerald-500'
                }`}
              >
                {statusToggling ? (
                  <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : userToToggleStatus.actif ? (
                  <UserX className="w-3.5 h-3.5" />
                ) : (
                  <UserCheck className="w-3.5 h-3.5" />
                )}
                <span>
                  {userToToggleStatus.actif ? 'Suspendre le compte' : 'Réactiver'}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Modal de gestion des permissions des agents (RG18, RG19, RG28) */}
      {userForPermissions && (
        <UserPermissionsModal
          isOpen={Boolean(userForPermissions)}
          user={userForPermissions}
          onClose={() => setUserForPermissions(null)}
          onSuccess={(updatedCodes) => {
            setUserPermissionsMap((prev) => ({
              ...prev,
              [userForPermissions.id_utilisateur]: updatedCodes,
            }));
            refreshUsers();
          }}
        />
      )}
    </div>
  );
};

export default UtilisateursPage;
