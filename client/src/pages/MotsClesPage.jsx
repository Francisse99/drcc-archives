import { useState, useEffect, useMemo } from 'react';
import {
  KeyRound,
  Plus,
  Edit,
  Trash2,
  AlertTriangle,
  Search,
  AlertCircle,
  X,
  Save,
  Tag,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { motCleService } from '../services/motCleService';
import { useAuth } from '../hooks/useAuth';
import { getErrorMessage } from '../utils/errorMessage';
import EmptyState from '../components/common/EmptyState';
import { Skeleton } from '../components/common/Skeleton';
import { formatPlural } from '../utils/formatPlural';

export const MotsClesPage = () => {
  const { isAdmin } = useAuth();

  const [motsCles, setMotsCles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  // Modal Création / Modification
  const [modalOpen, setModalOpen] = useState(false);
  const [editingMotCle, setEditingMotCle] = useState(null);
  const [libelle, setLibelle] = useState('');
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  // État de suppression (ADMIN uniquement)
  const [motCleToDelete, setMotCleToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Rechargement après action
  const refreshMotsCles = async () => {
    try {
      const data = await motCleService.getAll();
      setMotsCles(data);
    } catch (err) {
      const msg = await getErrorMessage(
        err,
        'Erreur lors du chargement des mots-clés'
      );
      setError(msg);
    }
  };

  useEffect(() => {
    let isCancelled = false;
    const loadMotsCles = async () => {
      try {
        const data = await motCleService.getAll();
        if (!isCancelled) setMotsCles(data);
      } catch (err) {
        if (!isCancelled) {
          const msg = await getErrorMessage(
            err,
            'Erreur lors du chargement des mots-clés'
          );
          setError(msg);
        }
      } finally {
        if (!isCancelled) setLoading(false);
      }
    };

    loadMotsCles();

    return () => {
      isCancelled = true;
    };
  }, []);

  // Rafraîchissement silencieux au retour sur l'onglet
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        refreshMotsCles();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, []);

  // Filtrage selon la saisie
  const filteredMotsCles = useMemo(() => {
    if (!searchTerm.trim()) return motsCles;
    const term = searchTerm.toLowerCase();
    return motsCles.filter((m) => m.libelle.toLowerCase().includes(term));
  }, [motsCles, searchTerm]);

  // Ouvrir modal en création
  const handleOpenCreate = () => {
    setEditingMotCle(null);
    setLibelle('');
    setFormError('');
    setModalOpen(true);
  };

  // Ouvrir modal en édition
  const handleOpenEdit = (mot) => {
    setEditingMotCle(mot);
    setLibelle(mot.libelle || '');
    setFormError('');
    setModalOpen(true);
  };

  // Validation
  const validate = () => {
    const clean = libelle.trim();
    if (!clean) {
      setFormError('Le libellé du mot-clé est obligatoire');
      return false;
    }
    if (clean.length < 2 || clean.length > 100) {
      setFormError('Le mot-clé doit comporter entre 2 et 100 caractères');
      return false;
    }
    setFormError('');
    return true;
  };

  // Enregistrement (Création ou Mise à jour)
  const handleSubmitForm = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setSaving(true);
    try {
      const cleanLibelle = libelle.trim().toLowerCase();

      if (editingMotCle) {
        await motCleService.update(editingMotCle.id_mot_cle, {
          libelle: cleanLibelle,
        });
        toast.success('Mot-clé mis à jour avec succès');
      } else {
        await motCleService.create({
          libelle: cleanLibelle,
        });
        toast.success('Mot-clé créé avec succès');
      }
      setModalOpen(false);
      refreshMotsCles();
    } catch (err) {
      const message = await getErrorMessage(
        err,
        'Erreur lors de l\'enregistrement du mot-clé'
      );
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  // Confirmation de suppression (ADMIN uniquement)
  const handleConfirmDelete = async () => {
    if (!motCleToDelete) return;
    setDeleting(true);
    try {
      await motCleService.delete(motCleToDelete.id_mot_cle);
      toast.success(`Mot-clé "${motCleToDelete.libelle}" supprimé avec succès`);
      setMotsCles((prev) =>
        prev.filter((m) => m.id_mot_cle !== motCleToDelete.id_mot_cle)
      );
      setMotCleToDelete(null);
    } catch (err) {
      const message = await getErrorMessage(
        err,
        'Impossible de supprimer ce mot-clé'
      );
      toast.error(message, { duration: 5000 });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* En-tête de page */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">
              Mots-clés
            </h1>
            {!loading && (
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-purple-100 dark:bg-purple-950 text-purple-800 dark:text-purple-300 border border-purple-200 dark:border-purple-900">
                {formatPlural(motsCles.length, 'mot-clé', 'mots-clés')}
              </span>
            )}
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Gestion des mots-clés pour l'indexation et la recherche des archives
          </p>
        </div>

        {isAdmin && (
          <button
            onClick={handleOpenCreate}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-xl transition-colors shadow-xs shadow-blue-500/20 cursor-pointer w-fit"
          >
            <Plus className="w-4 h-4" />
            <span>Nouveau mot-clé</span>
          </button>
        )}
      </div>

      {/* Barre de recherche */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Rechercher un mot-clé par libellé..."
            className="w-full pl-10 pr-4 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
          />
        </div>
      </div>

      {/* État de chargement / Erreur / Liste */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 animate-fade-in">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div
              key={`kw-skel-${idx}`}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-2.5 flex-1">
                <Skeleton className="w-7 h-7 rounded-lg shrink-0" />
                <div className="space-y-1.5 flex-1">
                  <Skeleton className="h-3 w-3/4" />
                  <Skeleton className="h-2 w-1/3" />
                </div>
              </div>
              <Skeleton className="w-6 h-6 rounded-lg shrink-0" />
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-10 text-center space-y-4 max-w-md mx-auto shadow-xs">
          <AlertCircle className="w-8 h-8 text-red-500 mx-auto" />
          <p className="text-xs text-slate-600 dark:text-slate-400">{error}</p>
          <button
            onClick={() => {
              setLoading(true);
              refreshMotsCles().finally(() => setLoading(false));
            }}
            className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-xl transition-colors cursor-pointer"
          >
            Réessayer
          </button>
        </div>
      ) : filteredMotsCles.length === 0 ? (
        <EmptyState
          icon={KeyRound}
          title="Aucun mot-clé trouvé"
          description={
            searchTerm
              ? `Aucun mot-clé ne correspond à "${searchTerm}".`
              : "Aucun mot-clé d'indexation n'a encore été créé."
          }
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
          {filteredMotsCles.map((mot) => (
            <div
              key={mot.id_mot_cle}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 shadow-xs hover:border-slate-300 dark:hover:border-slate-700 transition-all flex items-center justify-between gap-3 group"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-7 h-7 rounded-lg bg-purple-50 dark:bg-purple-950/80 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0">
                  <Tag className="w-3.5 h-3.5" />
                </div>
                <div className="min-w-0">
                  <span className="font-semibold text-xs text-slate-900 dark:text-slate-100 block truncate">
                    {mot.libelle}
                  </span>
                  <span className="text-[10px] text-slate-400 font-mono">
                    ID #{mot.id_mot_cle}
                  </span>
                </div>
              </div>

              {isAdmin && (
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={() => handleOpenEdit(mot)}
                    title="Modifier ce mot-clé"
                    className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/60 rounded-lg transition-colors cursor-pointer"
                  >
                    <Edit className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => setMotCleToDelete(mot)}
                    title="Supprimer ce mot-clé"
                    className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/60 rounded-lg transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Modal Création / Modification de mot-clé */}
      {modalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl max-w-sm w-full p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-purple-50 dark:bg-purple-950 text-purple-600 dark:text-purple-400 flex items-center justify-center">
                  <KeyRound className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {editingMotCle ? 'Modifier le mot-clé' : 'Nouveau mot-clé'}
                </h3>
              </div>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitForm} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">
                  Libellé du mot-clé <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={libelle}
                  onChange={(e) => setLibelle(e.target.value)}
                  placeholder="Ex : patrimoine, discours, festival..."
                  autoFocus
                  className={`w-full px-3.5 py-2.5 text-xs rounded-xl border bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-hidden focus:ring-2 transition-all ${
                    formError
                      ? 'border-red-500 focus:ring-red-500/20'
                      : 'border-slate-300 dark:border-slate-700 focus:ring-blue-500/20 focus:border-blue-500'
                  }`}
                />
                {formError && (
                  <p className="text-[11px] text-red-500 mt-1">
                    {formError}
                  </p>
                )}
                <p className="text-[11px] text-slate-400 mt-1.5">
                  Les mots-clés sont enregistrés en minuscules.
                </p>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition-colors cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 disabled:opacity-50 rounded-xl transition-colors cursor-pointer flex items-center gap-1.5 shadow-xs"
                >
                  {saving ? (
                    <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <Save className="w-3.5 h-3.5" />
                  )}
                  <span>{editingMotCle ? 'Enregistrer' : 'Créer'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Confirmation de suppression (ADMIN uniquement) */}
      {motCleToDelete && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-100 dark:bg-red-950/60 text-red-600 dark:text-red-400 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Supprimer le mot-clé
                </h3>
              </div>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Êtes-vous sûr de vouloir supprimer le mot-clé{' '}
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                "{motCleToDelete.libelle}"
              </span>{' '}
              ?
            </p>

            <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-900 text-xs text-amber-800 dark:text-amber-300 leading-relaxed">
              Ce mot-clé ne peut pas être supprimé s'il est associé à des archives.
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setMotCleToDelete(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition-colors cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={deleting}
                className="px-4 py-2 text-xs font-semibold text-white bg-red-600 hover:bg-red-500 disabled:opacity-50 rounded-xl transition-colors cursor-pointer flex items-center gap-1.5 shadow-xs"
              >
                {deleting ? (
                  <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <Trash2 className="w-3.5 h-3.5" />
                )}
                <span>Supprimer</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MotsClesPage;
