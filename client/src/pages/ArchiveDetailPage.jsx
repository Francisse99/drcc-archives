import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  User,
  Tag,
  Clock,
  FileText,
  HardDrive,
  Download,
  Edit,
  Trash2,
  AlertCircle,
  AlertTriangle,
  FileCheck,
  Hash,
  MapPin,
  Database,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { archiveService } from '../services/archiveService';
import { useAuth } from '../hooks/useAuth';
import { useFileDownload } from '../hooks/useFileDownload';
import { getErrorMessage } from '../utils/errorMessage';
import { isNotFound } from '../utils/isNotFound';
import Badge from '../components/common/Badge';
import FileList from '../components/archives/FileList';
import { Skeleton } from '../components/common/Skeleton';
import { formatDate } from '../utils/formatDate';
import { formatBytes } from '../utils/formatBytes';
import { formatPlural } from '../utils/formatPlural';
import { formatArchiveNumber, ARCHIVE_NUMBER_TOOLTIP } from '../utils/formatArchive';

export const ArchiveDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { download, isDownloading } = useFileDownload();
  const { hasPermission } = useAuth();
  const canUpdate = hasPermission('archive.update');
  const canDelete = hasPermission('archive.delete');

  const [archive, setArchive] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    let isCancelled = false;

    const fetchArchive = async () => {
      setLoading(true);
      setError('');
      try {
        const data = await archiveService.getById(id);
        if (!isCancelled) setArchive(data);
      } catch (err) {
        if (!isCancelled) {
          if (isNotFound(err)) {
            toast.error("Cette archive a été supprimée ou n'existe plus. La liste a été actualisée.");
            navigate('/archives', { replace: true });
            return;
          }
          setError(
            err.response?.data?.message ||
              `Impossible de charger les détails de l'archive #${id}.`
          );
        }
      } finally {
        if (!isCancelled) setLoading(false);
      }
    };

    fetchArchive();

    return () => {
      isCancelled = true;
    };
  }, [id]);

  const handleDeleteArchive = async () => {
    setIsDeleting(true);
    try {
      await archiveService.delete(archive.id_archive);
      toast.success("L'archive a été déplacée vers les archives supprimées");
      navigate('/archives');
    } catch (err) {
      if (isNotFound(err)) {
        toast("Cette archive était déjà supprimée.", { icon: 'ℹ️' });
        navigate('/archives', { replace: true });
        return;
      }
      const msg = await getErrorMessage(err);
      toast.error(msg);
      setIsDeleting(false);
      setShowDeleteModal(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6 animate-fade-in">
        <div className="flex justify-between items-center">
          <Skeleton className="h-4 w-44" />
          <Skeleton className="h-8 w-28 rounded-xl" />
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 space-y-4">
          <div className="flex gap-2">
            <Skeleton className="h-6 w-20 rounded-full" />
            <Skeleton className="h-6 w-32 rounded-full" />
          </div>
          <Skeleton className="h-7 w-3/4" />
          <Skeleton className="h-16 w-full" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-3">
            <Skeleton className="h-5 w-36" />
            <Skeleton className="h-20 w-full" />
          </div>
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-3">
            <Skeleton className="h-5 w-36" />
            <Skeleton className="h-20 w-full" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !archive) {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-12 text-center space-y-4 max-w-xl mx-auto shadow-xs">
        <div className="w-12 h-12 rounded-full bg-red-100 dark:bg-red-950/60 text-red-600 dark:text-red-400 flex items-center justify-center mx-auto">
          <AlertCircle className="w-6 h-6" />
        </div>
        <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
          Archive introuvable
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          {error || `L'archive #${id} n'existe pas ou n'est plus accessible.`}
        </p>
        <button
          onClick={() => navigate('/archives')}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-xl transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Retour aux archives</span>
        </button>
      </div>
    );
  }

  const fichiers = archive.fichiers || [];
  const supports = archive.supports || [];
  const motsCles = archive.motsCles || [];

  return (
    <div className="space-y-6">
      {/* Barre de retour et d'actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <Link
          to="/archives"
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors w-fit"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Retour à la liste des archives</span>
        </Link>

        <div className="flex items-center gap-2">
          {canUpdate && (
            <Link
              to={`/archives/${archive.id_archive}/modifier`}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60 hover:bg-amber-100 dark:hover:bg-amber-950 border border-amber-200 dark:border-amber-800 rounded-xl transition-colors shadow-2xs"
            >
              <Edit className="w-3.5 h-3.5" />
              <span>Modifier l'archive</span>
            </Link>
          )}
          {canDelete && (
            <button
              type="button"
              onClick={() => setShowDeleteModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/60 hover:bg-red-100 dark:hover:bg-red-950 border border-red-200 dark:border-red-800 rounded-xl transition-colors shadow-2xs cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Supprimer</span>
            </button>
          )}
        </div>
      </div>

      {/* Fiche d'en-tête de l'archive */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 shadow-xs space-y-6 transition-colors">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <Badge type={archive.type_contenu} size="lg" />
            <span className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
              <Tag className="w-3.5 h-3.5 text-slate-400" />
              <span>{archive.categorie?.nom || 'Sans catégorie'}</span>
            </span>
            <span
              title={ARCHIVE_NUMBER_TOOLTIP}
              className="text-xs text-slate-400 font-medium cursor-help"
            >
              {formatArchiveNumber(archive.id_archive)}
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-100 tracking-tight leading-snug">
            {archive.titre}
          </h1>

          {archive.description ? (
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line pt-2">
              {archive.description}
            </p>
          ) : (
            <p className="text-sm text-slate-400 italic pt-1">
              Aucune description pour cette archive.
            </p>
          )}
        </div>

        {/* Mots-clés associés */}
        {motsCles.length > 0 && (
          <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2.5">
              <Hash className="w-3.5 h-3.5 text-blue-500" />
              <span>Mots-clés associés</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {motsCles.map((mc) => (
                <span
                  key={mc.id_mot_cle}
                  className="px-2.5 py-1 text-xs font-medium bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200/80 dark:border-blue-900/60 rounded-lg"
                >
                  #{mc.libelle}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Métadonnées en grille */}
        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 font-medium mb-1">
              <Calendar className="w-3.5 h-3.5 text-blue-500" />
              <span>Date de production</span>
            </div>
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
              {formatDate(archive.date_production)}
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 font-medium mb-1">
              <Clock className="w-3.5 h-3.5 text-purple-500" />
              <span>Date d'enregistrement</span>
            </div>
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
              {formatDate(archive.date_creation || archive.created_at, true)}
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 font-medium mb-1">
              <User className="w-3.5 h-3.5 text-emerald-500" />
              <span>Enregistré par</span>
            </div>
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
              {archive.enregistreePar
                ? [archive.enregistreePar.prenom, archive.enregistreePar.nom].filter(Boolean).join(' ') || archive.enregistreePar.login || 'Utilisateur'
                : 'Système'}
            </p>
            {archive.enregistreePar?.login && (
              <p className="text-[11px] text-slate-400 font-mono mt-0.5">
                @{archive.enregistreePar.login}
              </p>
            )}
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 font-medium mb-1">
              <Tag className="w-3.5 h-3.5 text-amber-500" />
              <span>Catégorie</span>
            </div>
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
              {archive.categorie?.nom || 'Général'}
            </p>
          </div>
        </div>
      </div>

      {/* Grille : Fichiers numériques attachés & Supports physiques */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Section 1 : Fichiers numériques */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-4 transition-colors">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 flex items-center justify-center">
                <FileText className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Fichiers associés
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {formatPlural(fichiers.length, 'fichier')}
                </p>
              </div>
            </div>
          </div>

          <FileList files={fichiers} allowDelete={false} />
        </div>

        {/* Section 2 : Supports physiques */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-4 transition-colors">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                <HardDrive className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Supports physiques
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {formatPlural(supports.length, 'support')}
                </p>
              </div>
            </div>
          </div>

          {supports.length === 0 ? (
            <div className="p-8 text-center bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-dashed border-slate-200 dark:border-slate-700">
              <HardDrive className="w-8 h-8 text-slate-400 mx-auto mb-2" />
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                Aucun support physique n'est rattaché à cette archive.
              </p>
              <p className="text-[11px] text-slate-400 mt-1">
                Vous pouvez associer des supports en modifiant l'archive.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {supports.map((supp) => (
                <div
                  key={supp.id_support}
                  className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                      {supp.type_support}
                    </span>
                    <span className="text-[10px] font-mono bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 px-1.5 py-0.5 rounded-md">
                      {supp.reference_support}
                    </span>
                  </div>

                  <div className="text-xs text-slate-600 dark:text-slate-400 space-y-1">
                    <div className="flex items-center gap-1.5" title="Emplacement">
                      <MapPin className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                      <span className="truncate">{supp.emplacement}</span>
                    </div>

                    {supp.capacite && (
                      <div className="flex items-center gap-1.5" title="Capacité du support">
                        <Database className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>{supp.capacite}</span>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Modal de confirmation de suppression logique (RG21) */}
      {showDeleteModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-100 dark:bg-red-950/60 text-red-600 dark:text-red-400 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Supprimer l'archive
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Suppression logique
                </p>
              </div>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              L'archive sera déplacée vers les archives supprimées, ses fichiers et supports sont conservés.
            </p>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowDeleteModal(false)}
                disabled={isDeleting}
                className="px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition-colors cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={handleDeleteArchive}
                disabled={isDeleting}
                className="px-4 py-2 text-xs font-semibold text-white bg-red-600 hover:bg-red-500 rounded-xl transition-colors cursor-pointer flex items-center gap-1.5 shadow-xs disabled:opacity-50"
              >
                {isDeleting ? (
                  <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <Trash2 className="w-3.5 h-3.5" />
                )}
                <span>Confirmer la suppression</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ArchiveDetailPage;
