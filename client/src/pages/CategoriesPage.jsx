import { useState, useEffect, useMemo } from 'react';
import {
  Tag,
  Plus,
  Edit,
  Trash2,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Search,
  AlertCircle,
  X,
  Save,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { categorieService } from '../services/categorieService';
import { useAuth } from '../hooks/useAuth';
import { getErrorMessage } from '../utils/errorMessage';
import EmptyState from '../components/common/EmptyState';
import { TableSkeleton } from '../components/common/Skeleton';
import { formatDate } from '../utils/formatDate';
import { formatPlural } from '../utils/formatPlural';

export const CategoriesPage = () => {
  const { isAdmin } = useAuth();

  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  // État de modal (création / modification)
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [formData, setFormData] = useState({ nom: '', description: '' });
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);

  // État de suppression
  const [categoryToDelete, setCategoryToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // État de bascule actif
  const [togglingId, setTogglingId] = useState(null);

  // Rechargement après action
  const refreshCategories = async () => {
    try {
      const data = await categorieService.getAll();
      setCategories(data);
    } catch (err) {
      const msg = await getErrorMessage(
        err,
        'Erreur lors du chargement des catégories'
      );
      setError(msg);
    }
  };

  useEffect(() => {
    let isCancelled = false;
    const loadCategories = async () => {
      try {
        const data = await categorieService.getAll();
        if (!isCancelled) setCategories(data);
      } catch (err) {
        if (!isCancelled) {
          const msg = await getErrorMessage(
            err,
            'Erreur lors du chargement des catégories'
          );
          setError(msg);
        }
      } finally {
        if (!isCancelled) setLoading(false);
      }
    };

    loadCategories();

    return () => {
      isCancelled = true;
    };
  }, []);

  // Rafraîchissement silencieux au retour sur l'onglet
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        refreshCategories();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, []);

  // Filtrer les catégories selon le terme de recherche
  const filteredCategories = useMemo(() => {
    if (!searchTerm.trim()) return categories;
    const term = searchTerm.toLowerCase();
    return categories.filter(
      (cat) =>
        cat.nom.toLowerCase().includes(term) ||
        (cat.description && cat.description.toLowerCase().includes(term))
    );
  }, [categories, searchTerm]);

  // Ouvrir la modal en création
  const handleOpenCreate = () => {
    setEditingCategory(null);
    setFormData({ nom: '', description: '' });
    setFormErrors({});
    setModalOpen(true);
  };

  // Ouvrir la modal en édition
  const handleOpenEdit = (cat) => {
    setEditingCategory(cat);
    setFormData({
      nom: cat.nom || '',
      description: cat.description || '',
    });
    setFormErrors({});
    setModalOpen(true);
  };

  // Validation formulaire
  const validateForm = () => {
    const errors = {};
    if (!formData.nom.trim()) {
      errors.nom = 'Le nom de la catégorie est obligatoire';
    } else if (formData.nom.trim().length < 2 || formData.nom.trim().length > 100) {
      errors.nom = 'Le nom doit comporter entre 2 et 100 caractères';
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Enregistrement (Création ou Mise à jour)
  const handleSubmitForm = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setSaving(true);
    try {
      if (editingCategory) {
        await categorieService.update(editingCategory.id_categorie, {
          nom: formData.nom.trim(),
          description: formData.description.trim() || null,
        });
        toast.success('Catégorie mise à jour avec succès');
      } else {
        await categorieService.create({
          nom: formData.nom.trim(),
          description: formData.description.trim() || null,
        });
        toast.success('Catégorie créée avec succès');
      }
      setModalOpen(false);
      refreshCategories();
    } catch (err) {
      const message = await getErrorMessage(
        err,
        'Erreur lors de l\'enregistrement de la catégorie'
      );
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  // Bascule du statut actif / inactif
  const handleToggleActif = async (cat) => {
    setTogglingId(cat.id_categorie);
    const newStatus = !cat.actif;
    try {
      await categorieService.toggleActif(cat.id_categorie, newStatus);
      toast.success(
        newStatus
          ? `Catégorie "${cat.nom}" réactivée`
          : `Catégorie "${cat.nom}" désactivée`
      );
      setCategories((prev) =>
        prev.map((c) =>
          c.id_categorie === cat.id_categorie ? { ...c, actif: newStatus } : c
        )
      );
    } catch (err) {
      const message = await getErrorMessage(
        err,
        'Impossible de modifier le statut de la catégorie'
      );
      toast.error(message);
    } finally {
      setTogglingId(null);
    }
  };

  // Confirmation de suppression (ADMIN uniquement)
  const handleConfirmDelete = async () => {
    if (!categoryToDelete) return;
    setDeleting(true);
    try {
      await categorieService.delete(categoryToDelete.id_categorie);
      toast.success(`Catégorie "${categoryToDelete.nom}" supprimée avec succès`);
      setCategories((prev) =>
        prev.filter((c) => c.id_categorie !== categoryToDelete.id_categorie)
      );
      setCategoryToDelete(null);
    } catch (err) {
      const message = await getErrorMessage(
        err,
        'Impossible de supprimer cette catégorie'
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
              Catégories
            </h1>
            {!loading && (
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-900">
                {formatPlural(categories.length, 'catégorie')}
              </span>
            )}
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Organisation et classement thématique des archives
          </p>
        </div>

        {isAdmin && (
          <button
            onClick={handleOpenCreate}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-xl transition-colors shadow-xs shadow-blue-500/20 cursor-pointer w-fit"
          >
            <Plus className="w-4 h-4" />
            <span>Nouvelle catégorie</span>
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
            placeholder="Rechercher une catégorie par nom ou description..."
            className="w-full pl-10 pr-4 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
          />
        </div>
      </div>

      {/* État de chargement / Erreur / Liste */}
      {loading ? (
        <TableSkeleton rows={4} cols={5} />
      ) : error ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-10 text-center space-y-4 max-w-md mx-auto shadow-xs">
          <AlertCircle className="w-8 h-8 text-red-500 mx-auto" />
          <p className="text-xs text-slate-600 dark:text-slate-400">{error}</p>
          <button
            onClick={() => {
              setLoading(true);
              refreshCategories().finally(() => setLoading(false));
            }}
            className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-xl transition-colors cursor-pointer"
          >
            Réessayer
          </button>
        </div>
      ) : filteredCategories.length === 0 ? (
        <EmptyState
          icon={Tag}
          title="Aucune catégorie trouvée"
          description={
            searchTerm
              ? `Aucune catégorie ne correspond à "${searchTerm}".`
              : "Aucune catégorie thématique n'a encore été enregistrée."
          }
        />
      ) : (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 uppercase tracking-wider font-semibold">
                <tr>
                  <th className="px-5 py-3.5">Catégorie</th>
                  <th className="px-5 py-3.5">Description</th>
                  <th className="px-5 py-3.5">Statut</th>
                  <th className="px-5 py-3.5">Date de création</th>
                  {isAdmin && <th className="px-5 py-3.5 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredCategories.map((cat) => {
                  const isToggling = togglingId === cat.id_categorie;

                  return (
                    <tr
                      key={cat.id_categorie}
                      className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-950/80 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                            <Tag className="w-4 h-4" />
                          </div>
                          <div>
                            <span className="font-bold text-slate-900 dark:text-slate-100 block">
                              {cat.nom}
                            </span>
                            <span className="text-[10px] text-slate-400 font-mono">
                              ID: #{cat.id_categorie}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-4 max-w-xs text-slate-600 dark:text-slate-300 truncate">
                        {cat.description || (
                          <span className="text-slate-400 italic">
                            Aucune description
                          </span>
                        )}
                      </td>

                      <td className="px-5 py-4">
                        {isAdmin ? (
                          <button
                            onClick={() => handleToggleActif(cat)}
                            disabled={isToggling}
                            className="inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                            title="Cliquez pour basculer le statut actif/inactif"
                          >
                            {cat.actif ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900">
                                <CheckCircle className="w-3 h-3 text-emerald-600" />
                                <span>Actif</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700">
                                <XCircle className="w-3 h-3 text-slate-400" />
                                <span>Désactivée</span>
                              </span>
                            )}
                          </button>
                        ) : (
                          cat.actif ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900">
                              <CheckCircle className="w-3 h-3 text-emerald-600" />
                              <span>Actif</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700">
                              <XCircle className="w-3 h-3 text-slate-400" />
                              <span>Désactivée</span>
                            </span>
                          )
                        )}
                      </td>

                      <td className="px-5 py-4 text-slate-500 dark:text-slate-400 font-mono text-[11px]">
                        {cat.created_at || cat.createdAt
                          ? formatDate(cat.created_at || cat.createdAt)
                          : '—'}
                      </td>

                      {isAdmin && (
                        <td className="px-5 py-4 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              onClick={() => handleOpenEdit(cat)}
                              title="Modifier cette catégorie"
                              className="p-1.5 text-slate-600 dark:text-slate-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/60 rounded-lg transition-colors cursor-pointer"
                            >
                              <Edit className="w-4 h-4" />
                            </button>

                            <button
                              onClick={() => setCategoryToDelete(cat)}
                              title="Supprimer cette catégorie"
                              className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/60 rounded-lg transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal Création / Modification de catégorie */}
      {modalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl max-w-md w-full p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                  <Tag className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {editingCategory
                    ? 'Modifier la catégorie'
                    : 'Nouvelle catégorie'}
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
                  Nom de la catégorie <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.nom}
                  onChange={(e) =>
                    setFormData({ ...formData, nom: e.target.value })
                  }
                  placeholder="Ex : Événements culturels"
                  className={`w-full px-3.5 py-2.5 text-xs rounded-xl border bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-hidden focus:ring-2 transition-all ${
                    formErrors.nom
                      ? 'border-red-500 focus:ring-red-500/20'
                      : 'border-slate-300 dark:border-slate-700 focus:ring-blue-500/20 focus:border-blue-500'
                  }`}
                />
                {formErrors.nom && (
                  <p className="text-[11px] text-red-500 mt-1">
                    {formErrors.nom}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={formData.description}
                  onChange={(e) =>
                    setFormData({ ...formData, description: e.target.value })
                  }
                  placeholder="Description de la catégorie..."
                  className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all resize-none"
                />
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
                  <span>
                    {editingCategory ? 'Enregistrer' : 'Créer la catégorie'}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Confirmation de suppression (ADMIN uniquement) */}
      {categoryToDelete && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-100 dark:bg-red-950/60 text-red-600 dark:text-red-400 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Supprimer la catégorie
                </h3>
              </div>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Êtes-vous sûr de vouloir supprimer la catégorie{' '}
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                "{categoryToDelete.nom}"
              </span>{' '}
              ?
            </p>

            <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-900 text-xs text-amber-800 dark:text-amber-300 leading-relaxed">
              Cette catégorie ne peut pas être supprimée si elle est utilisée par des archives. Vous pouvez la désactiver à la place.
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCategoryToDelete(null)}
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

export default CategoriesPage;
