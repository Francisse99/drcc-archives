import { useState, useEffect } from 'react';
import {
  FolderArchive,
  FileText,
  HardDrive,
  Tag,
  Users,
  Database,
  RefreshCw,
  AlertCircle,
  PlusCircle,
  Search,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { statistiqueService } from '../services/statistiqueService';
import { getErrorMessage } from '../utils/errorMessage';
import StatCard from '../components/dashboard/StatCard';
import ChartCategories from '../components/dashboard/ChartCategories';
import ChartTypeContenu from '../components/dashboard/ChartTypeContenu';
import ChartEvolution from '../components/dashboard/ChartEvolution';
import ChartSupports from '../components/dashboard/ChartSupports';
import { Skeleton, StatCardSkeleton } from '../components/common/Skeleton';

export const DashboardPage = () => {
  const { hasPermission } = useAuth();
  const canReadArchives = hasPermission('archive.read');
  const canCreateArchive = hasPermission('archive.create');

  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadTrigger, setReloadTrigger] = useState(0);

  useEffect(() => {
    let isCancelled = false;

    const fetchStats = async () => {
      try {
        const data = await statistiqueService.getStats();
        if (!isCancelled) {
          setStats(data);
          setError('');
        }
      } catch (err) {
        if (!isCancelled) {
          const msg = await getErrorMessage(
            err,
            'Impossible de charger les statistiques. Vérifiez que le serveur est démarré.'
          );
          setError(msg);
        }
      } finally {
        if (!isCancelled) {
          setLoading(false);
        }
      }
    };

    fetchStats();

    return () => {
      isCancelled = true;
    };
  }, [reloadTrigger]);

  const handleRefresh = () => {
    setLoading(true);
    setReloadTrigger((prev) => prev + 1);
  };

  const totaux = stats?.totaux || {};
  const repartitions = stats?.repartitions || {};

  return (
    <div className="space-y-8">
      {/* En-tête du Dashboard */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
            Tableau de bord
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Indicateurs clés et vue d'ensemble du fonds documentaire régional
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={handleRefresh}
            disabled={loading}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-700 active:bg-slate-100 transition-colors shadow-xs disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Actualiser</span>
          </button>

          {canReadArchives && (
            <Link
              to="/archives"
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-500 rounded-xl transition-colors shadow-xs shadow-blue-500/20"
            >
              <Search className="w-3.5 h-3.5" />
              <span>Explorer les archives</span>
            </Link>
          )}
        </div>
      </div>

      {/* Message d'information si l'utilisateur n'a pas la permission de lire les archives */}
      {!canReadArchives && (
        <div className="flex items-center gap-3 p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 shadow-xs">
          <AlertCircle className="w-5 h-5 shrink-0 text-amber-600 dark:text-amber-400" />
          <p className="text-sm font-medium">
            Vous n'avez pas la permission de consulter les archives. Contactez un administrateur.
          </p>
        </div>
      )}

      {/* État de chargement avec squelettes animés */}
      {loading && (
        <div className="space-y-6 animate-fade-in">
          <StatCardSkeleton count={6} />
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 space-y-4">
              <Skeleton className="h-5 w-48" />
              <Skeleton className="h-64 w-full" />
            </div>
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 space-y-4">
              <Skeleton className="h-5 w-48" />
              <Skeleton className="h-64 w-full" />
            </div>
          </div>
        </div>
      )}

      {/* Erreur de chargement */}
      {!loading && error && (
        <div className="bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 rounded-2xl p-6 text-center space-y-3">
          <div className="w-10 h-10 rounded-full bg-red-100 dark:bg-red-900/50 text-red-600 dark:text-red-400 flex items-center justify-center mx-auto">
            <AlertCircle className="w-5 h-5" />
          </div>
          <p className="text-sm font-semibold text-red-900 dark:text-red-300">{error}</p>
          <button
            onClick={handleRefresh}
            className="px-4 py-2 text-xs font-medium text-white bg-red-600 hover:bg-red-500 rounded-xl cursor-pointer"
          >
            Réessayer
          </button>
        </div>
      )}

      {/* Contenu principal */}
      {!loading && !error && (
        <>
          {/* Cartes d'indicateurs totaux */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
            <StatCard
              title="Archives"
              value={totaux.archives ?? 0}
              subValue="Enregistrements"
              icon={FolderArchive}
              colorScheme="blue"
            />
            <StatCard
              title="Fichiers"
              value={totaux.fichiersNumeriques ?? 0}
              subValue="Documents & médias"
              icon={FileText}
              colorScheme="purple"
            />
            <StatCard
              title="Volume total"
              value={totaux.volumeTotalLisible || '0 Octet'}
              subValue="Stockage disque"
              icon={Database}
              colorScheme="emerald"
            />
            <StatCard
              title="Supports"
              value={totaux.supportsPhysiques ?? 0}
              subValue="CD, disques, clés..."
              icon={HardDrive}
              colorScheme="amber"
            />
            <StatCard
              title="Catégories"
              value={totaux.categoriesActives ?? 0}
              subValue="Thématiques actives"
              icon={Tag}
              colorScheme="indigo"
            />
            <StatCard
              title="Utilisateurs"
              value={totaux.utilisateursActifs ?? 0}
              subValue="Comptes actifs"
              icon={Users}
              colorScheme="slate"
            />
          </div>

          {/* Grille des graphiques */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Graphique 1 : Répartition par Catégorie */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4 transition-colors">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    Archives par catégorie
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Distribution thématique du fonds documentaire
                  </p>
                </div>
                <Tag className="w-5 h-5 text-blue-500" />
              </div>
              <ChartCategories data={repartitions.parCategorie} />
            </div>

            {/* Graphique 2 : Répartition par Type de contenu */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4 transition-colors">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    Types de contenu
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Proportion photo, document, vidéo, audio
                  </p>
                </div>
                <FileText className="w-5 h-5 text-purple-500" />
              </div>
              <ChartTypeContenu data={repartitions.parTypeContenu} />
            </div>

            {/* Graphique 3 : Évolution chronologique */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4 transition-colors">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    Historique chronologique
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Production documentaire et entrées dans le système
                  </p>
                </div>
                <FolderArchive className="w-5 h-5 text-emerald-500" />
              </div>
              <ChartEvolution
                parAnneeProduction={repartitions.parAnneeProduction}
                parAnneeEnregistrement={repartitions.parAnneeEnregistrement}
              />
            </div>

            {/* Graphique 4 : Supports physiques */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4 transition-colors">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    Supports physiques
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Inventaire des supports matériels enregistrés
                  </p>
                </div>
                <HardDrive className="w-5 h-5 text-indigo-500" />
              </div>
              <ChartSupports data={repartitions.parTypeSupport} />
            </div>
          </div>

          {/* Raccourcis et Actions rapides */}
          <div className="bg-linear-to-r from-blue-900 to-slate-900 dark:from-blue-950 dark:to-slate-900 rounded-2xl p-6 text-white border border-transparent dark:border-slate-800 shadow-md flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="space-y-1 text-center md:text-left">
              <h3 className="text-base font-bold">
                Fonds documentaire
              </h3>
              <p className="text-xs text-slate-300 max-w-xl">
                Consultez, recherchez ou enregistrez des documents dans le fonds d'archives de la DRCC.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 shrink-0">
              {canReadArchives ? (
                <>
                  <Link
                    to="/archives"
                    className="px-4 py-2 text-xs font-semibold bg-white text-slate-900 hover:bg-slate-100 dark:bg-slate-100 dark:hover:bg-white rounded-xl transition-colors shadow-xs"
                  >
                    Rechercher une archive
                  </Link>
                  {canCreateArchive && (
                    <Link
                      to="/archives/nouveau"
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-blue-600 text-white rounded-xl hover:bg-blue-500 transition-colors shadow-xs"
                    >
                      <PlusCircle className="w-3.5 h-3.5" />
                      <span>Nouvelle archive</span>
                    </Link>
                  )}
                </>
              ) : (
                <span className="text-xs text-amber-200 bg-amber-950/60 border border-amber-800/80 rounded-xl px-3.5 py-2">
                  Consultation des archives non autorisée
                </span>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default DashboardPage;
