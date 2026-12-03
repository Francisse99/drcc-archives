import { useState, useEffect } from 'react';
import {
  RotateCcw,
  Eye,
  Trash2,
  AlertCircle,
  AlertTriangle,
  FolderOpen,
  Calendar,
  Clock,
  User,
  Tag,
  Hash,
  MapPin,
  Database,
  FileText,
  HardDrive,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { archiveService } from '../services/archiveService';
import { getErrorMessage } from '../utils/errorMessage';
import { isNotFound } from '../utils/isNotFound';
import { formatDate } from '../utils/formatDate';
import Badge from '../components/common/Badge';
import Pagination from '../components/common/Pagination';
import EmptyState from '../components/common/EmptyState';
import FileList from '../components/archives/FileList';
import { TableSkeleton, Skeleton } from '../components/common/Skeleton';
import { formatPlural } from '../utils/formatPlural';
import { formatArchiveNumber, ARCHIVE_NUMBER_TOOLTIP } from '../utils/formatArchive';

export const ArchivesSupprimeesPage = () => {
  const [archives, setArchives] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Modal de restauration
  const [archiveToRestore, setArchiveToRestore] = useState(null);
  const [isRestoring, setIsRestoring] = useState(false);

  // Vue détaillée d'une archive supprimée
  const [selectedArchiveId, setSelectedArchiveId] = useState(null);
  const [selectedArchive, setSelectedArchive] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState('');

  const fetchArchives = async (page = pagination.page, limit = pagination.limit) => {
    setLoading(true);
    setError('');
    try {
      const data = await archiveService.getSupprimees({ page, limit });
      setArchives(data.archives || []);
      setPagination({
        page: data.page || page,
        limit: data.limit || limit,
        total: data.total || 0,
        totalPages: data.totalPages || 1,
      });
    } catch (err) {
      const msg = await getErrorMessage(err);
      setError(msg || 'Impossible de charger la corbeille des archives.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchArchives(pagination.page, pagination.limit);
  }, [pagination.page, pagination.limit]);

  // Rafraîchissement silencieux au retour sur l'onglet
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        fetchArchives(pagination.page, pagination.limit);
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [pagination.page, pagination.limit]);

  // Chargement du détail d'une archive supprimée
  const handleOpenDetail = async (idArchive) => {
    setSelectedArchiveId(idArchive);
    setDetailLoading(true);
    setDetailError('');
    try {
      const data = await archiveService.getSupprimeeById(idArchive);
      setSelectedArchive(data);
    } catch (err) {
      const msg = await getErrorMessage(err);
      setDetailError(msg || "Impossible de charger les détails de l'archive supprimée.");
    } finally {
      setDetailLoading(false);
    }
  };

  const handleCloseDetail = () => {
    setSelectedArchiveId(null);
    setSelectedArchive(null);
    setDetailError('');
  };

  // Restauration d'une archive (RG22)
  const handleConfirmRestore = async () => {
    if (!archiveToRestore) return;
    setIsRestoring(true);
    try {
      await archiveService.restore(archiveToRestore.id_archive);
      toast.success(`Archive "${archiveToRestore.titre}" restaurée avec succès`);
      const restoredId = archiveToRestore.id_archive;
      setArchiveToRestore(null);

      // Si le détail de cette archive était ouvert, fermer
      if (selectedArchiveId === restoredId) {
        handleCloseDetail();
      }

      fetchArchives(pagination.page, pagination.limit);
    } catch (err) {
      if (isNotFound(err)) {
        toast("Cette archive était déjà restaurée. La liste a été actualisée.", { icon: 'ℹ️' });
        setArchiveToRestore(null);
        fetchArchives(pagination.page, pagination.limit);
        return;
      }
      const msg = await getErrorMessage(err);
      toast.error(msg);
    } finally {
      setIsRestoring(false);
    }
  };

  // Callback lorsqu'un fichier numérique est définitivement supprimé dans la vue détaillée (RG23)
  const handleFileDeleted = (idFichier) => {
    if (selectedArchive) {
      setSelectedArchive((prev) => ({
        ...prev,
        fichiers: (prev.fichiers || []).filter((f) => f.id_fichier !== idFichier),
      }));
    }
  };

  return (
    <div className="space-y-6">
      {/* En-tête de la page */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
              Archives supprimées
            </h1>
            {!loading && (
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-red-100 dark:bg-red-950 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-900">
                {formatPlural(pagination.total, 'document')}
              </span>
            )}
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Corbeille des archives supprimées. Restauration et suppression définitive des fichiers réservées à l'administrateur.
          </p>
        </div>
      </div>

      {/* État de chargement */}
      {loading && (
        <div className="animate-fade-in">
          <TableSkeleton rows={5} cols={5} />
        </div>
      )}

      {/* Message d'erreur */}
      {!loading && error && (
        <div className="bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 rounded-2xl p-6 text-center space-y-3">
          <div className="w-10 h-10 rounded-full bg-red-100 dark:bg-red-900/50 text-red-600 dark:text-red-400 flex items-center justify-center mx-auto">
            <AlertCircle className="w-5 h-5" />
          </div>
          <p className="text-sm font-semibold text-red-900 dark:text-red-300">{error}</p>
          <button
            onClick={() => fetchArchives()}
            className="px-4 py-2 text-xs font-medium text-white bg-red-600 hover:bg-red-500 rounded-xl cursor-pointer"
          >
            Réessayer
          </button>
        </div>
      )}

      {/* État vide */}
      {!loading && !error && archives.length === 0 && (
        <EmptyState
          icon={FolderOpen}
          title="Aucune archive supprimée"
          description="La corbeille ne contient actuellement aucune archive supprimée logiquement."
        />
      )}

      {/* Tableau des archives supprimées */}
      {!loading && !error && archives.length > 0 && (
        <div className="space-y-4">
          <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs transition-colors">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/75 dark:bg-slate-800/50 text-slate-600 dark:text-slate-400 text-xs font-semibold uppercase tracking-wider">
                  <th className="py-3.5 px-4">Titre & Objet</th>
                  <th className="py-3.5 px-4">Catégorie</th>
                  <th className="py-3.5 px-4">Date de suppression</th>
                  <th className="py-3.5 px-4">Supprimée par</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {archives.map((archive) => {
                  const supprimePar = archive.supprimePar;

                  return (
                    <tr
                      key={archive.id_archive}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors group"
                    >
                      {/* Titre */}
                      <td className="py-3.5 px-4 max-w-xs sm:max-w-md">
                        <button
                          type="button"
                          onClick={() => handleOpenDetail(archive.id_archive)}
                          className="font-semibold text-slate-900 dark:text-slate-100 hover:text-blue-600 dark:hover:text-blue-400 text-left line-clamp-1 cursor-pointer group-hover:underline"
                        >
                          {archive.titre}
                        </button>
                        <span
                          title={ARCHIVE_NUMBER_TOOLTIP}
                          className="text-[11px] text-slate-400 font-medium cursor-help"
                        >
                          {formatArchiveNumber(archive.id_archive)}
                        </span>
                      </td>

                      {/* Catégorie */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5 text-xs text-slate-700 dark:text-slate-300">
                          <Tag className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>{archive.categorie?.nom || 'Sans catégorie'}</span>
                        </div>
                      </td>

                      {/* Date de suppression */}
                      <td className="py-3.5 px-4 whitespace-nowrap text-xs text-red-600 dark:text-red-400 font-medium">
                        {formatDate(archive.deleted_at, true)}
                      </td>

                      {/* Supprimée par */}
                      <td className="py-3.5 px-4 whitespace-nowrap text-xs text-slate-600 dark:text-slate-400">
                        {supprimePar ? (
                          <div className="flex items-center gap-1.5">
                            <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span>
                              {[supprimePar.prenom, supprimePar.nom].filter(Boolean).join(' ') || supprimePar.login}
                            </span>
                          </div>
                        ) : (
                          <span className="text-slate-400 italic">Non renseigné</span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 whitespace-nowrap text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleOpenDetail(archive.id_archive)}
                            title="Consulter le détail"
                            className="p-1.5 text-slate-500 hover:text-blue-600 dark:text-slate-400 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/50 rounded-lg transition-colors cursor-pointer"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setArchiveToRestore(archive)}
                            title="Restaurer l'archive"
                            className="p-1.5 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 rounded-lg transition-colors cursor-pointer"
                          >
                            <RotateCcw className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <Pagination
            currentPage={pagination.page}
            totalPages={pagination.totalPages}
            totalItems={pagination.total}
            pageSize={pagination.limit}
            onPageChange={(newPage) =>
              setPagination((prev) => ({ ...prev, page: newPage }))
            }
            onPageSizeChange={(newLimit) =>
              setPagination((prev) => ({ ...prev, limit: newLimit, page: 1 }))
            }
          />
        </div>
      )}

      {/* Modal / Vue Détaillée d'une archive supprimée */}
      {selectedArchiveId && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden my-auto animate-fade-in">
            {/* Header du modal */}
            <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 bg-slate-50/70 dark:bg-slate-800/40">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-red-100 dark:bg-red-950/80 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-900 uppercase tracking-wider">
                  Archive supprimée
                </span>
                <span
                  title={ARCHIVE_NUMBER_TOOLTIP}
                  className="text-xs text-slate-400 font-medium cursor-help"
                >
                  {formatArchiveNumber(selectedArchiveId)}
                </span>
              </div>
              <button
                type="button"
                onClick={handleCloseDetail}
                className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                title="Fermer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Corps du modal */}
            <div className="p-6 overflow-y-auto flex-1 space-y-6">
              {detailLoading && (
                <div className="space-y-4">
                  <Skeleton className="h-6 w-3/4" />
                  <Skeleton className="h-16 w-full" />
                  <div className="grid grid-cols-2 gap-4">
                    <Skeleton className="h-20 w-full" />
                    <Skeleton className="h-20 w-full" />
                  </div>
                </div>
              )}

              {detailError && (
                <div className="p-4 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 rounded-xl text-red-600 dark:text-red-400 text-sm">
                  {detailError}
                </div>
              )}

              {!detailLoading && !detailError && selectedArchive && (
                <div className="space-y-6">
                  {/* Bannière de suppression */}
                  <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-red-100 dark:bg-red-900/60 text-red-600 dark:text-red-300 flex items-center justify-center shrink-0">
                        <Trash2 className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-red-900 dark:text-red-200">
                          Supprimée le {formatDate(selectedArchive.deleted_at, true)}
                        </p>
                        <p className="text-xs text-red-700 dark:text-red-400">
                          Par{' '}
                          {selectedArchive.supprimePar
                            ? [selectedArchive.supprimePar.prenom, selectedArchive.supprimePar.nom].filter(Boolean).join(' ') || selectedArchive.supprimePar.login
                            : 'Utilisateur inconnu'}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setArchiveToRestore(selectedArchive)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-xl transition-colors cursor-pointer w-fit"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Restaurer l'archive</span>
                    </button>
                  </div>

                  {/* Fiche de l'archive */}
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge type={selectedArchive.type_contenu} size="md" />
                      <span className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                        <Tag className="w-3 h-3 text-slate-400" />
                        <span>{selectedArchive.categorie?.nom || 'Sans catégorie'}</span>
                      </span>
                    </div>

                    <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                      {selectedArchive.titre}
                    </h2>

                    {selectedArchive.description ? (
                      <p className="text-xs text-slate-600 dark:text-slate-300 whitespace-pre-line leading-relaxed">
                        {selectedArchive.description}
                      </p>
                    ) : (
                      <p className="text-xs text-slate-400 italic">
                        Aucune description pour cette archive.
                      </p>
                    )}
                  </div>

                  {/* Mots-clés */}
                  {selectedArchive.motsCles && selectedArchive.motsCles.length > 0 && (
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-slate-500">
                        <Hash className="w-3 h-3 text-blue-500" />
                        <span>Mots-clés associés</span>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {selectedArchive.motsCles.map((mc) => (
                          <span
                            key={mc.id_mot_cle}
                            className="px-2 py-0.5 text-xs bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-900 rounded-md"
                          >
                            #{mc.libelle}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Métadonnées */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 text-xs">
                      <div className="flex items-center gap-1.5 text-slate-500 mb-1">
                        <Calendar className="w-3.5 h-3.5 text-blue-500" />
                        <span>Date de production</span>
                      </div>
                      <p className="font-semibold text-slate-800 dark:text-slate-200">
                        {formatDate(selectedArchive.date_production)}
                      </p>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 text-xs">
                      <div className="flex items-center gap-1.5 text-slate-500 mb-1">
                        <Clock className="w-3.5 h-3.5 text-purple-500" />
                        <span>Date de création</span>
                      </div>
                      <p className="font-semibold text-slate-800 dark:text-slate-200">
                        {formatDate(selectedArchive.date_creation || selectedArchive.created_at, true)}
                      </p>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 text-xs">
                      <div className="flex items-center gap-1.5 text-slate-500 mb-1">
                        <User className="w-3.5 h-3.5 text-emerald-500" />
                        <span>Enregistrée par</span>
                      </div>
                      <p className="font-semibold text-slate-800 dark:text-slate-200">
                        {selectedArchive.enregistreePar
                          ? [selectedArchive.enregistreePar.prenom, selectedArchive.enregistreePar.nom].filter(Boolean).join(' ') || selectedArchive.enregistreePar.login
                          : 'Système'}
                      </p>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 text-xs">
                      <div className="flex items-center gap-1.5 text-slate-500 mb-1">
                        <Tag className="w-3.5 h-3.5 text-amber-500" />
                        <span>Catégorie</span>
                      </div>
                      <p className="font-semibold text-slate-800 dark:text-slate-200">
                        {selectedArchive.categorie?.nom || 'Général'}
                      </p>
                    </div>
                  </div>

                  {/* Section Supports physiques */}
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
                      <HardDrive className="w-4 h-4 text-amber-500" />
                      <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider">
                        Supports physiques ({selectedArchive.supports?.length || 0})
                      </h3>
                    </div>

                    {!selectedArchive.supports || selectedArchive.supports.length === 0 ? (
                      <p className="text-xs text-slate-400 italic">
                        Aucun support physique rattaché.
                      </p>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {selectedArchive.supports.map((supp) => (
                          <div
                            key={supp.id_support}
                            className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 space-y-1.5 text-xs"
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-slate-900 dark:text-slate-100">
                                {supp.type_support}
                              </span>
                              <span className="font-mono bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-1.5 py-0.5 rounded text-[10px]">
                                {supp.reference_support}
                              </span>
                            </div>
                            <div className="flex items-center gap-1 text-slate-500">
                              <MapPin className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                              <span className="truncate">{supp.emplacement}</span>
                            </div>
                            {supp.capacite && (
                              <div className="flex items-center gap-1 text-slate-400 text-[11px]">
                                <Database className="w-3.5 h-3.5 shrink-0" />
                                <span>{supp.capacite}</span>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Section Fichiers numériques (avec suppression définitive autorisée pour l'ADMIN) */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
                      <div className="flex items-center gap-2">
                        <FileText className="w-4 h-4 text-purple-500" />
                        <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider">
                          Fichiers numériques ({selectedArchive.fichiers?.length || 0})
                        </h3>
                      </div>
                      <span className="text-[11px] text-amber-600 dark:text-amber-400 font-medium">
                        Suppression définitive réservée à l'administrateur
                      </span>
                    </div>

                    <FileList
                      files={selectedArchive.fichiers || []}
                      allowDelete={true}
                      onFileDeleted={handleFileDeleted}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Footer du modal */}
            <div className="p-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2 bg-slate-50/50 dark:bg-slate-800/30">
              <button
                type="button"
                onClick={handleCloseDetail}
                className="px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition-colors cursor-pointer"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de confirmation de restauration (RG22) */}
      {archiveToRestore && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                <RotateCcw className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Restaurer l'archive
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Rétablissement dans le fonds documentaire
                </p>
              </div>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Êtes-vous sûr de vouloir restaurer l'archive{' '}
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                "{archiveToRestore.titre}"
              </span>{' '}
              ? Elle redeviendra immédiatement accessible dans le fonds actif des archives.
            </p>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setArchiveToRestore(null)}
                disabled={isRestoring}
                className="px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition-colors cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={handleConfirmRestore}
                disabled={isRestoring}
                className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-xl transition-colors cursor-pointer flex items-center gap-1.5 shadow-xs disabled:opacity-50"
              >
                {isRestoring ? (
                  <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <RotateCcw className="w-3.5 h-3.5" />
                )}
                <span>Restaurer l'archive</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ArchivesSupprimeesPage;
