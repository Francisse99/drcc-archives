import { useState, useEffect } from 'react';
import { KeyRound, X, Save, AlertCircle, Info, ShieldCheck, Check } from 'lucide-react';
import toast from 'react-hot-toast';
import { permissionService } from '../../services/permissionService';
import { getErrorMessage } from '../../utils/errorMessage';
import { formatPlural } from '../../utils/formatPlural';

const DEFAULT_PERMISSIONS = [
  {
    code: 'archive.read',
    nom: 'Consulter les archives',
    description: 'Permet de consulter, rechercher et télécharger les archives et leurs fichiers numériques.',
  },
  {
    code: 'archive.create',
    nom: 'Enregistrer des archives',
    description: "Permet d'enregistrer une nouvelle archive et d'importer des fichiers numériques.",
  },
  {
    code: 'archive.update',
    nom: 'Modifier les archives',
    description: 'Permet de modifier une archive existante et de gérer ses supports physiques.',
  },
  {
    code: 'archive.delete',
    nom: 'Supprimer les archives',
    description: "Permet de supprimer une archive. Elle reste récupérable par l'administrateur.",
  },
];

export const UserPermissionsModal = ({ isOpen, onClose, user, onSuccess }) => {
  const [permissionsCatalog, setPermissionsCatalog] = useState(DEFAULT_PERMISSIONS);
  const [selectedCodes, setSelectedCodes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen || !user) return;

    let isCancelled = false;

    const loadData = async () => {
      setLoading(true);
      setError('');
      try {
        const [catalog, userData] = await Promise.all([
          permissionService.getAll().catch(() => DEFAULT_PERMISSIONS),
          permissionService.getUserPermissions(user.id_utilisateur).catch(() => null),
        ]);

        if (isCancelled) return;

        if (Array.isArray(catalog) && catalog.length > 0) {
          setPermissionsCatalog(catalog);
        }

        const initialCodes = (
          userData?.permissions ||
          user.permissions ||
          []
        ).map((p) => (typeof p === 'string' ? p : p.code));

        setSelectedCodes(initialCodes);
      } catch (err) {
        if (!isCancelled) {
          const msg = await getErrorMessage(err);
          setError(msg || 'Impossible de charger les permissions.');
        }
      } finally {
        if (!isCancelled) {
          setLoading(false);
        }
      }
    };

    loadData();

    return () => {
      isCancelled = true;
    };
  }, [isOpen, user]);

  if (!isOpen || !user) return null;

  /**
   * Gestion des règles d'interface :
   * - Cocher create, update ou delete coche automatiquement archive.read (RG19)
   * - Décocher archive.read décoche automatiquement les trois autres (RG28)
   */
  const handleToggle = (code) => {
    setSelectedCodes((prev) => {
      const next = new Set(prev);

      if (next.has(code)) {
        // Décochage
        next.delete(code);
        if (code === 'archive.read') {
          next.delete('archive.create');
          next.delete('archive.update');
          next.delete('archive.delete');
        }
      } else {
        // Cochage
        next.add(code);
        if (['archive.create', 'archive.update', 'archive.delete'].includes(code)) {
          next.add('archive.read');
        }
      }

      return Array.from(next);
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await permissionService.setUserPermissions(user.id_utilisateur, selectedCodes);
      const nomAgent = [user.prenom, user.nom].filter(Boolean).join(' ') || user.login;
      toast.success(
        `Permissions mises à jour pour l'agent "${nomAgent}"`
      );
      onSuccess?.(selectedCodes);
      onClose();
    } catch (err) {
      const msg = await getErrorMessage(
        err,
        'Erreur lors de la mise à jour des permissions'
      );
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl max-w-lg w-full p-6 space-y-5 animate-fade-in">
        {/* En-tête */}
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <KeyRound className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Permissions de l'agent
              </h3>
              <p className="text-[11px] text-slate-400">
                {[user.prenom, user.nom].filter(Boolean).join(' ')} (@{user.login})
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Message d'aide officiel */}
        <div className="p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/50 rounded-xl flex items-start gap-2.5 text-xs text-amber-800 dark:text-amber-300">
          <Info className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
          <p className="leading-relaxed">
            Sans la permission de consultation, l'agent ne peut rien faire sur les archives.
          </p>
        </div>

        {error && (
          <div className="p-3 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 rounded-xl flex items-center gap-2 text-xs text-red-600 dark:text-red-400">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Formulaire des 4 cases à cocher */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {loading ? (
            <div className="space-y-2.5 py-4">
              <div className="h-14 bg-slate-100 dark:bg-slate-800 rounded-xl animate-pulse" />
              <div className="h-14 bg-slate-100 dark:bg-slate-800 rounded-xl animate-pulse" />
              <div className="h-14 bg-slate-100 dark:bg-slate-800 rounded-xl animate-pulse" />
              <div className="h-14 bg-slate-100 dark:bg-slate-800 rounded-xl animate-pulse" />
            </div>
          ) : (
            <div className="space-y-2.5">
              {permissionsCatalog.map((perm) => {
                const isChecked = selectedCodes.includes(perm.code);
                const isRead = perm.code === 'archive.read';

                return (
                  <label
                    key={perm.code}
                    onClick={() => handleToggle(perm.code)}
                    title={perm.code}
                    className={`flex items-start gap-3 p-3 rounded-xl border transition-all cursor-pointer select-none ${
                      isChecked
                        ? 'border-blue-500 bg-blue-50/50 dark:bg-blue-950/30 shadow-2xs'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50/30 dark:bg-slate-900/40 hover:bg-slate-50 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    <div className="pt-0.5">
                      <div
                        className={`w-4 h-4 rounded border flex items-center justify-center transition-colors ${
                          isChecked
                            ? 'bg-blue-600 border-blue-600 text-white'
                            : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800'
                        }`}
                      >
                        {isChecked && <Check className="w-3 h-3 stroke-[3]" />}
                      </div>
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                          {perm.nom}
                        </span>
                        {isRead && (
                          <span
                            title="Nécessaire pour toutes les autres permissions"
                            className="text-[10px] font-semibold text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 px-1.5 py-0.2 rounded"
                          >
                            Obligatoire
                          </span>
                        )}
                      </div>
                      {perm.description && (
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                          {perm.description}
                        </p>
                      )}
                    </div>
                  </label>
                );
              })}
            </div>
          )}

          {/* Pied de page et boutons */}
          <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800">
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {formatPlural(selectedCodes.length, 'permission sélectionnée', 'permissions sélectionnées')}
            </span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition-colors cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={loading || saving}
                className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 disabled:opacity-50 rounded-xl transition-colors cursor-pointer flex items-center gap-1.5 shadow-xs"
              >
                {saving ? (
                  <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <Save className="w-3.5 h-3.5" />
                )}
                <span>Enregistrer</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export default UserPermissionsModal;
