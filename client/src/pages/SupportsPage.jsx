import { useState, useEffect, useMemo } from 'react';
import {
  HardDrive,
  Plus,
  Edit,
  Trash2,
  MapPin,
  Database,
  Search,
  AlertTriangle,
  AlertCircle,
  X,
  Save,
  Filter,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { supportService } from '../services/supportService';
import { useAuth } from '../hooks/useAuth';
import { getErrorMessage } from '../utils/errorMessage';
import EmptyState from '../components/common/EmptyState';
import { CardSkeleton } from '../components/common/Skeleton';
import { formatDate } from '../utils/formatDate';
import { formatPlural } from '../utils/formatPlural';

export const SupportsPage = () => {
  const { isAdmin } = useAuth();

  const [supports, setSupports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedType, setSelectedType] = useState('');

  // Modal Création / Modification
  const [modalOpen, setModalOpen] = useState(false);
  const [editingSupport, setEditingSupport] = useState(null);
  const [formData, setFormData] = useState({
    type_support: '',
    reference_support: '',
    emplacement: '',
    capacite: '',
  });
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);

  // État de suppression
  const [supportToDelete, setSupportToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Rechargement après action
  const refreshSupports = async () => {
    try {
      const data = await supportService.getAll();
      setSupports(data);
    } catch (err) {
      const msg = await getErrorMessage(
        err,
        'Erreur lors du chargement des supports physiques'
      );
      setError(msg);
    }
  };

  useEffect(() => {
    let isCancelled = false;
    const loadSupports = async () => {
      try {
        const data = await supportService.getAll();
        if (!isCancelled) setSupports(data);
      } catch (err) {
        if (!isCancelled) {
          const msg = await getErrorMessage(
            err,
            'Erreur lors du chargement des supports physiques'
          );
          setError(msg);
        }
      } finally {
        if (!isCancelled) setLoading(false);
      }
    };

    loadSupports();

    return () => {
      isCancelled = true;
    };
  }, []);

  // Rafraîchissement silencieux au retour sur l'onglet
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        refreshSupports();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, []);

  // Types uniques pour le filtre
  const availableTypes = useMemo(() => {
    const types = new Set(supports.map((s) => s.type_support));
    return Array.from(types).filter(Boolean);
  }, [supports]);

  // Filtrage combiné (texte + type)
  const filteredSupports = useMemo(() => {
    return supports.filter((s) => {
      const term = searchTerm.toLowerCase();
      const matchesSearch =
        !searchTerm.trim() ||
        s.reference_support.toLowerCase().includes(term) ||
        s.type_support.toLowerCase().includes(term) ||
        s.emplacement.toLowerCase().includes(term);

      const matchesType = !selectedType || s.type_support === selectedType;

      return matchesSearch && matchesType;
    });
  }, [supports, searchTerm, selectedType]);

  // Ouvrir modal en création
  const handleOpenCreate = () => {
    setEditingSupport(null);
    setFormData({
      type_support: '',
      reference_support: '',
      emplacement: '',
      capacite: '',
    });
    setFormErrors({});
    setModalOpen(true);
  };

  // Ouvrir modal en édition
  const handleOpenEdit = (sup) => {
    setEditingSupport(sup);
    setFormData({
      type_support: sup.type_support || '',
      reference_support: sup.reference_support || '',
      emplacement: sup.emplacement || '',
      capacite: sup.capacite || '',
    });
    setFormErrors({});
    setModalOpen(true);
  };

  // Validation formulaire
  const validateForm = () => {
    const errors = {};
    if (!formData.type_support.trim()) {
      errors.type_support = 'Le type de support est obligatoire (ex: Disque dur, CD)';
    }
    if (!formData.reference_support.trim()) {
      errors.reference_support = 'La référence unique du support est obligatoire';
    }
    if (!formData.emplacement.trim()) {
      errors.emplacement = "L'emplacement est obligatoire";
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Enregistrement
  const handleSubmitForm = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setSaving(true);
    try {
      const payload = {
        type_support: formData.type_support.trim(),
        reference_support: formData.reference_support.trim(),
        emplacement: formData.emplacement.trim(),
        capacite: formData.capacite.trim() || null,
      };

      if (editingSupport) {
        await supportService.update(editingSupport.id_support, payload);
        toast.success('Support physique mis à jour avec succès');
      } else {
        await supportService.create(payload);
        toast.success('Support physique répertorié avec succès');
      }
      setModalOpen(false);
      refreshSupports();
    } catch (err) {
      const message = await getErrorMessage(
        err,
        'Erreur lors de l\'enregistrement du support physique'
      );
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  // Confirmation de suppression (ADMIN uniquement)
  const handleConfirmDelete = async () => {
    if (!supportToDelete) return;
    setDeleting(true);
    try {
      await supportService.delete(supportToDelete.id_support);
      toast.success(
        `Support "${supportToDelete.reference_support}" supprimé avec succès`
      );
      setSupports((prev) =>
        prev.filter((s) => s.id_support !== supportToDelete.id_support)
      );
      setSupportToDelete(null);
    } catch (err) {
      const message = await getErrorMessage(
        err,
        'Impossible de supprimer ce support physique (des archives y sont peut-être rattachées)'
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
              Supports physiques
            </h1>
            {!loading && (
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-900">
                {formatPlural(supports.length, 'support')}
              </span>
            )}
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Inventaire et localisation des supports matériels de stockage
          </p>
        </div>

        {isAdmin && (
          <button
            onClick={handleOpenCreate}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-xl transition-colors shadow-xs shadow-blue-500/20 cursor-pointer w-fit"
          >
            <Plus className="w-4 h-4" />
            <span>Nouveau support</span>
          </button>
        )}
      </div>

      {/* Barre de recherche et filtre */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs flex flex-col sm:flex-row items-center gap-3">
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Rechercher par référence, type ou emplacement..."
            className="w-full pl-10 pr-4 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
          />
        </div>

        {availableTypes.length > 0 && (
          <div className="relative w-full sm:w-56 shrink-0">
            <Filter className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              className="w-full pl-9 pr-8 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all appearance-none cursor-pointer"
            >
              <option value="">Tous les types</option>
              {availableTypes.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* État de chargement / Erreur / Liste */}
      {loading ? (
        <CardSkeleton count={6} />
      ) : error ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-10 text-center space-y-4 max-w-md mx-auto shadow-xs">
          <AlertCircle className="w-8 h-8 text-red-500 mx-auto" />
          <p className="text-xs text-slate-600 dark:text-slate-400">{error}</p>
          <button
            onClick={() => {
              setLoading(true);
              refreshSupports().finally(() => setLoading(false));
            }}
            className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-xl transition-colors cursor-pointer"
          >
            Réessayer
          </button>
        </div>
      ) : filteredSupports.length === 0 ? (
        <EmptyState
          icon={HardDrive}
          title="Aucun support physique trouvé"
          description={
            searchTerm || selectedType
              ? "Aucun support ne correspond à vos critères de recherche."
              : "Aucun support physique n'a encore été référencé."
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredSupports.map((sup) => (
            <div
              key={sup.id_support}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs hover:border-slate-300 dark:hover:border-slate-700 transition-all flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-amber-50 dark:bg-amber-950/80 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0 shadow-2xs">
                      <HardDrive className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                        {sup.type_support}
                      </h3>
                      <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 font-semibold">
                        {sup.reference_support}
                      </span>
                    </div>
                  </div>

                  <span className="text-[10px] text-slate-400 font-mono">
                    ID #{sup.id_support}
                  </span>
                </div>

                <div className="space-y-1.5 pt-1 text-xs text-slate-600 dark:text-slate-400">
                  <div className="flex items-center gap-2" title="Emplacement">
                    <MapPin className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                    <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
                      {sup.emplacement}
                    </span>
                  </div>

                  {sup.capacite && (
                    <div className="flex items-center gap-2" title="Capacité">
                      <Database className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>{sup.capacite}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800 text-[11px]">
                <span className="text-slate-400">
                  {sup.created_at || sup.createdAt
                    ? formatDate(sup.created_at || sup.createdAt)
                    : '—'}
                </span>

                {isAdmin && (
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleOpenEdit(sup)}
                      title="Modifier ce support"
                      className="p-1.5 text-slate-600 dark:text-slate-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/60 rounded-lg transition-colors cursor-pointer"
                    >
                      <Edit className="w-4 h-4" />
                    </button>

                    <button
                      onClick={() => setSupportToDelete(sup)}
                      title="Supprimer ce support"
                      className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/60 rounded-lg transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal Création / Modification de support */}
      {modalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl max-w-md w-full p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-amber-50 dark:bg-amber-950 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                  <HardDrive className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {editingSupport
                    ? 'Modifier le support'
                    : 'Nouveau support'}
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
                  Type de support <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.type_support}
                  onChange={(e) =>
                    setFormData({ ...formData, type_support: e.target.value })
                  }
                  placeholder="Ex : Disque dur externe, CD-ROM, Clé USB, Armoire..."
                  className={`w-full px-3.5 py-2.5 text-xs rounded-xl border bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-hidden focus:ring-2 transition-all ${
                    formErrors.type_support
                      ? 'border-red-500 focus:ring-red-500/20'
                      : 'border-slate-300 dark:border-slate-700 focus:ring-blue-500/20 focus:border-blue-500'
                  }`}
                />
                {formErrors.type_support && (
                  <p className="text-[11px] text-red-500 mt-1">
                    {formErrors.type_support}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">
                  Référence du support <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.reference_support}
                  onChange={(e) =>
                    setFormData({ ...formData, reference_support: e.target.value })
                  }
                  placeholder="Ex : HDD-DRCC-01, DVD-DRCC-2024"
                  className={`w-full px-3.5 py-2.5 text-xs rounded-xl border bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-hidden focus:ring-2 transition-all font-mono ${
                    formErrors.reference_support
                      ? 'border-red-500 focus:ring-red-500/20'
                      : 'border-slate-300 dark:border-slate-700 focus:ring-blue-500/20 focus:border-blue-500'
                  }`}
                />
                {formErrors.reference_support && (
                  <p className="text-[11px] text-red-500 mt-1">
                    {formErrors.reference_support}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">
                  Emplacement de stockage <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.emplacement}
                  onChange={(e) =>
                    setFormData({ ...formData, emplacement: e.target.value })
                  }
                  placeholder="Ex : Bureau DRCC - Armoire B, Rayon 2"
                  className={`w-full px-3.5 py-2.5 text-xs rounded-xl border bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-hidden focus:ring-2 transition-all ${
                    formErrors.emplacement
                      ? 'border-red-500 focus:ring-red-500/20'
                      : 'border-slate-300 dark:border-slate-700 focus:ring-blue-500/20 focus:border-blue-500'
                  }`}
                />
                {formErrors.emplacement && (
                  <p className="text-[11px] text-red-500 mt-1">
                    {formErrors.emplacement}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">
                  Capacité (optionnelle)
                </label>
                <input
                  type="text"
                  value={formData.capacite}
                  onChange={(e) =>
                    setFormData({ ...formData, capacite: e.target.value })
                  }
                  placeholder="Ex : 2 To, 4.7 Go, 64 Go"
                  className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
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
                    {editingSupport ? 'Enregistrer' : 'Enregistrer le support'}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Confirmation de suppression (ADMIN uniquement) */}
      {supportToDelete && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-100 dark:bg-red-950/60 text-red-600 dark:text-red-400 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Supprimer le support
                </h3>
              </div>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Êtes-vous sûr de vouloir supprimer le support{' '}
              <span className="font-semibold font-mono text-slate-900 dark:text-slate-100">
                "{supportToDelete.reference_support}"
              </span>{' '}
              ({supportToDelete.type_support}) ?
            </p>

            <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-900 text-xs text-amber-800 dark:text-amber-300 leading-relaxed">
              Ce support ne peut pas être supprimé s'il est associé à des archives. Veuillez d'abord le dissocier des archives concernées.
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSupportToDelete(null)}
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

export default SupportsPage;
