import { useState, useEffect, useRef, useCallback } from 'react';
import {
  PlusCircle,
  LayoutList,
  LayoutGrid,
  AlertCircle,
  FolderOpen,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useDebounce } from '../hooks/useDebounce';
import { archiveService } from '../services/archiveService';
import { categorieService } from '../services/categorieService';
import { getErrorMessage } from '../utils/errorMessage';
import ArchiveFilters from '../components/archives/ArchiveFilters';
import ArchiveTable from '../components/archives/ArchiveTable';
import ArchiveCard from '../components/archives/ArchiveCard';
import Pagination from '../components/common/Pagination';
import EmptyState from '../components/common/EmptyState';
import { TableSkeleton, CardSkeleton } from '../components/common/Skeleton';
import { formatPlural } from '../utils/formatPlural';

const INITIAL_FILTERS = {
  page: 1,
  limit: 10,
  search: '',
  id_categorie: '',
  type_contenu: '',
  annee: '',
  date_debut: '',
  date_fin: '',
  mot_cle: '',
  tri_par: 'date_creation',
  ordre: 'DESC',
};

/**
 * Valide et assainit les filtres avant transmission à l'API backend
 * - annee : incluse seulement si 4 chiffres exacts (1800 à 2100)
 * - date_debut / date_fin : si les deux sont fournies et début > fin, aucune n'est transmise
 * - chaînes vides omises
 */
const sanitizeFiltersForApi = (rawFilters) => {
  const clean = {};

  if (rawFilters.page) clean.page = rawFilters.page;
  if (rawFilters.limit) clean.limit = rawFilters.limit;
  if (rawFilters.tri_par) clean.tri_par = rawFilters.tri_par;
  if (rawFilters.ordre) clean.ordre = rawFilters.ordre;

  if (rawFilters.search && rawFilters.search.trim()) {
    clean.search = rawFilters.search.trim();
  }
  if (rawFilters.id_categorie) {
    clean.id_categorie = rawFilters.id_categorie;
  }
  if (rawFilters.type_contenu && rawFilters.type_contenu.trim()) {
    clean.type_contenu = rawFilters.type_contenu.trim();
  }
  if (rawFilters.mot_cle && rawFilters.mot_cle.trim()) {
    clean.mot_cle = rawFilters.mot_cle.trim();
  }

  // Année : 4 chiffres exacts compris entre 1800 et 2100
  if (rawFilters.annee !== undefined && rawFilters.annee !== null && String(rawFilters.annee).trim() !== '') {
    const anneeStr = String(rawFilters.annee).trim();
    if (/^\d{4}$/.test(anneeStr)) {
      const anneeNum = parseInt(anneeStr, 10);
      if (anneeNum >= 1800 && anneeNum <= 2100) {
        clean.annee = anneeNum;
      }
    }
  }

  // Dates : si début > fin, on omet les deux
  const debut = rawFilters.date_debut ? String(rawFilters.date_debut).trim() : '';
  const fin = rawFilters.date_fin ? String(rawFilters.date_fin).trim() : '';

  if (debut && fin) {
    if (debut <= fin) {
      clean.date_debut = debut;
      clean.date_fin = fin;
    }
  } else if (debut) {
    clean.date_debut = debut;
  } else if (fin) {
    clean.date_fin = fin;
  }

  return clean;
};

export const ArchivesPage = () => {
  const { hasPermission } = useAuth();
  const canCreate = hasPermission('archive.create');

  const [archives, setArchives] = useState([]);
  const [categories, setCategories] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, totalPages: 1 });
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [warning, setWarning] = useState('');
  const [viewMode, setViewMode] = useState('table'); // 'table' | 'grid'

  const lastSuccessfulParamsKeyRef = useRef('');
  const hasArchivesRef = useRef(false);
  const debouncedFiltersRef = useRef(null);
  hasArchivesRef.current = archives.length > 0;

  // Temporiser les filtres pour éviter les requêtes à chaque frappe
  const debouncedFilters = useDebounce(filters, 300);

  // Charger les catégories une seule fois pour le filtre déroulant
  useEffect(() => {
    let isMounted = true;
    const loadCategories = async () => {
      try {
        const data = await categorieService.getAll();
        if (isMounted) setCategories(data);
      } catch {
        // Erreur silencieuse pour les filtres
      }
    };
    loadCategories();
    return () => {
      isMounted = false;
    };
  }, []);

  // Charger les archives à chaque changement effectif des filtres
  useEffect(() => {
    let isCancelled = false;

    const fetchArchives = async () => {
      const apiParams = sanitizeFiltersForApi(debouncedFilters);
      const paramsKey = JSON.stringify(apiParams);

      // Si les paramètres effectifs sont inchangés et qu'on a déjà des archives,
      // on évite une requête redondante (garde les résultats précédents sans flash)
      if (paramsKey === lastSuccessfulParamsKeyRef.current && hasArchivesRef.current) {
        return;
      }

      setLoading(true);
      try {
        const result = await archiveService.getAll(apiParams);
        if (!isCancelled) {
          setArchives(result.archives || []);
          setPagination({
            total: result.total || 0,
            totalPages: result.totalPages || 1,
          });
          setError('');
          setWarning('');
          lastSuccessfulParamsKeyRef.current = paramsKey;
        }
      } catch (err) {
        if (!isCancelled) {
          const is400 = err.response && err.response.status === 400;
          const msg = await getErrorMessage(
            err,
            'Impossible de récupérer la liste des archives.'
          );

          if (is400) {
            // Réponse 400 : ne remplace pas la liste par le bloc d'erreur.
            // Affiche un message discret et conserve les résultats précédents.
            setWarning(msg);
            setError('');
          } else {
            // Erreurs réseau ou 5xx : conserve le bloc "Réessayer" actuel.
            setError(msg);
            setWarning('');
          }
        }
      } finally {
        if (!isCancelled) {
          setLoading(false);
        }
      }
    };

    fetchArchives();

    return () => {
      isCancelled = true;
    };
  }, [debouncedFilters]);

  const handleFilterChange = (newValues) => {
    setFilters((prev) => ({ ...prev, ...newValues }));
  };

  const handleResetFilters = () => {
    lastSuccessfulParamsKeyRef.current = '';
    setError('');
    setWarning('');
    setFilters(INITIAL_FILTERS);
  };

  const handlePageChange = (newPage) => {
    setFilters((prev) => ({ ...prev, page: newPage }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePageSizeChange = (newSize) => {
    setFilters((prev) => ({ ...prev, limit: newSize, page: 1 }));
  };

  // Rafraichissement silencieux quand l'onglet redevient visible (sans spinner plein-ecran)
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        // Forcer un rechargement en effacant le cache des params
        // Les filtres/page/tri sont preserves via debouncedFiltersRef
        lastSuccessfulParamsKeyRef.current = '';
        setFilters((prev) => ({ ...prev }));
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, []);

  const handleArchiveDeleted = (deletedId) => {
    setArchives((prev) => prev.filter((a) => a.id_archive !== deletedId));
    setPagination((prev) => ({
      ...prev,
      total: Math.max(0, prev.total - 1),
    }));
  };

  return (
    <div className="space-y-6">
      {/* En-tête de la page */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
              Fonds d'archives
            </h1>
            {!loading && (
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-900">
                {formatPlural(pagination.total, 'document')}
              </span>
            )}
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Inventaire et recherche des documents et médias
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {/* Commutateur de vue : Tableau ou Grille */}
          <div className="inline-flex p-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-2xs">
            <button
              onClick={() => setViewMode('table')}
              title="Vue tableau"
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                viewMode === 'table'
                  ? 'bg-blue-50 dark:bg-blue-950/80 text-blue-600 dark:text-blue-400'
                  : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
              }`}
            >
              <LayoutList className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('grid')}
              title="Vue grille"
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-blue-50 dark:bg-blue-950/80 text-blue-600 dark:text-blue-400'
                  : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
          </div>

          {/* Bouton Nouvelle archive */}
          {canCreate && (
            <Link
              to="/archives/nouveau"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-xl transition-colors shadow-xs shadow-blue-500/20"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Nouvelle archive</span>
            </Link>
          )}
        </div>
      </div>

      {/* Barre et panneau de filtres multicritères */}
      <ArchiveFilters
        filters={filters}
        categories={categories}
        onFilterChange={handleFilterChange}
        onReset={handleResetFilters}
      />

      {/* Message d'avertissement discret pour erreur 400 (critères invalides) */}
      {warning && (
        <div className="flex items-center gap-3 p-4 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 rounded-2xl text-amber-900 dark:text-amber-200 text-xs font-medium animate-fadeIn">
          <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
          <div className="flex-1">
            <span className="font-semibold">Critère de recherche : </span>
            <span>{warning}</span>
          </div>
          <button
            type="button"
            onClick={() => setWarning('')}
            className="text-amber-700 dark:text-amber-300 hover:text-amber-950 dark:hover:text-amber-100 text-xs underline cursor-pointer shrink-0"
          >
            Fermer
          </button>
        </div>
      )}

      {/* État de chargement initial avec squelettes animés (uniquement si aucune donnée n'est encore chargée) */}
      {loading && archives.length === 0 && !error && (
        <div className="animate-fade-in">
          {viewMode === 'grid' ? (
            <CardSkeleton count={6} />
          ) : (
            <TableSkeleton rows={6} cols={5} />
          )}
        </div>
      )}

      {/* Message d'erreur bloquant (réseau ou 5xx : panne réelle) */}
      {!loading && error && (
        <div className="bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 rounded-2xl p-6 text-center space-y-3">
          <div className="w-10 h-10 rounded-full bg-red-100 dark:bg-red-900/50 text-red-600 dark:text-red-400 flex items-center justify-center mx-auto">
            <AlertCircle className="w-5 h-5" />
          </div>
          <p className="text-sm font-semibold text-red-900 dark:text-red-300">{error}</p>
          <button
            onClick={() => {
              lastSuccessfulParamsKeyRef.current = '';
              setFilters((prev) => ({ ...prev }));
            }}
            className="px-4 py-2 text-xs font-medium text-white bg-red-600 hover:bg-red-500 rounded-xl cursor-pointer"
          >
            Réessayer
          </button>
        </div>
      )}

      {/* Aucune archive trouvée */}
      {!loading && !error && archives.length === 0 && (
        <EmptyState
          icon={FolderOpen}
          title="Aucune archive trouvée"
          description={
            filters.search || filters.id_categorie || filters.type_contenu || filters.mot_cle || filters.annee || filters.date_debut || filters.date_fin
              ? 'Aucun enregistrement ne correspond à vos critères de recherche actuels.'
              : 'Le fonds documentaire ne contient actuellement aucune archive enregistrée.'
          }
          action={
            <div className="flex gap-2">
              <button
                onClick={handleResetFilters}
                className="px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition-colors cursor-pointer"
              >
                Réinitialiser les filtres
              </button>
              <Link
                to="/archives/nouveau"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-xl transition-colors"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                <span>Enregistrer une archive</span>
              </Link>
            </div>
          }
        />
      )}

      {/* Affichage des résultats (reste affiché en cas de filtre incomplet ou chargement en arrière-plan) */}
      {!error && archives.length > 0 && (
        <div className={`space-y-4 transition-opacity duration-200 ${loading ? 'opacity-60 pointer-events-none' : 'opacity-100'}`}>
          {viewMode === 'table' ? (
            <ArchiveTable archives={archives} onArchiveDeleted={handleArchiveDeleted} />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {archives.map((archive) => (
                <ArchiveCard
                  key={archive.id_archive}
                  archive={archive}
                  onArchiveDeleted={handleArchiveDeleted}
                />
              ))}
            </div>
          )}

          {/* Barre de pagination */}
          <Pagination
            currentPage={filters.page}
            totalPages={pagination.totalPages}
            totalItems={pagination.total}
            pageSize={filters.limit}
            onPageChange={handlePageChange}
            onPageSizeChange={handlePageSizeChange}
          />
        </div>
      )}
    </div>
  );
};

export default ArchivesPage;
