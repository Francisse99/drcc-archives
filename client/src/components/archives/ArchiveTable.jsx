import { useState } from 'react';
import { Eye, Edit, Trash2, AlertTriangle, FileText, HardDrive, Tag } from 'lucide-react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../../hooks/useAuth';
import { archiveService } from '../../services/archiveService';
import { getErrorMessage } from '../../utils/errorMessage';
import { isNotFound } from '../../utils/isNotFound';
import Badge from '../common/Badge';
import { formatDate } from '../../utils/formatDate';
import { formatArchiveNumber, ARCHIVE_NUMBER_TOOLTIP } from '../../utils/formatArchive';

export const ArchiveTable = ({ archives = [], onArchiveDeleted }) => {
  const { hasPermission } = useAuth();
  const canUpdate = hasPermission('archive.update');
  const canDelete = hasPermission('archive.delete');

  const [archiveToDelete, setArchiveToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleConfirmDelete = async () => {
    if (!archiveToDelete) return;
    setIsDeleting(true);
    try {
      await archiveService.delete(archiveToDelete.id_archive);
      toast.success("L'archive a été déplacée vers les archives supprimées");
      onArchiveDeleted?.(archiveToDelete.id_archive);
      setArchiveToDelete(null);
    } catch (err) {
      if (isNotFound(err)) {
        toast("Cette archive était déjà supprimée.", { icon: 'ℹ️' });
        onArchiveDeleted?.(archiveToDelete.id_archive);
        setArchiveToDelete(null);
        return;
      }
      const msg = await getErrorMessage(err);
      toast.error(msg);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs transition-colors">
      <table className="w-full text-left border-collapse text-sm">
        <thead>
          <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/75 dark:bg-slate-800/50 text-slate-600 dark:text-slate-400 text-xs font-semibold uppercase tracking-wider">
            <th className="py-3.5 px-4">Titre & Objet</th>
            <th className="py-3.5 px-4">Type</th>
            <th className="py-3.5 px-4">Catégorie</th>
            <th className="py-3.5 px-4">Date de production</th>
            <th className="py-3.5 px-4 text-center">Fichiers</th>
            <th className="py-3.5 px-4 text-center">Supports</th>
            <th className="py-3.5 px-4 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
          {archives.map((archive) => {
            const filesCount = archive.fichiers?.length || 0;
            const supportsCount = archive.supports?.length || 0;
            const motsClesCount = archive.motsCles?.length || 0;

            return (
              <tr
                key={archive.id_archive}
                className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors group"
              >
                {/* Titre & Description */}
                <td className="py-3.5 px-4 max-w-xs sm:max-w-md">
                  <div className="flex items-center gap-2">
                    <Link
                      to={`/archives/${archive.id_archive}`}
                      className="font-semibold text-slate-900 dark:text-slate-100 hover:text-blue-600 dark:hover:text-blue-400 line-clamp-1 group-hover:underline"
                    >
                      {archive.titre}
                    </Link>
                    <span
                      title={ARCHIVE_NUMBER_TOOLTIP}
                      className="text-[11px] text-slate-400 font-medium shrink-0 cursor-help"
                    >
                      {formatArchiveNumber(archive.id_archive)}
                    </span>
                  </div>
                  {archive.description && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1 mt-0.5">
                      {archive.description}
                    </p>
                  )}
                  {motsClesCount > 0 && (
                    <div className="flex flex-wrap gap-1 mt-1.5">
                      {archive.motsCles.slice(0, 3).map((mc) => (
                        <span
                          key={mc.id_mot_cle}
                          className="text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 px-1.5 py-0.2 rounded-md"
                        >
                          #{mc.libelle}
                        </span>
                      ))}
                      {motsClesCount > 3 && (
                        <span className="text-[10px] text-slate-400">
                          +{motsClesCount - 3}
                        </span>
                      )}
                    </div>
                  )}
                </td>

                {/* Type de contenu */}
                <td className="py-3.5 px-4 whitespace-nowrap">
                  <Badge type={archive.type_contenu} />
                </td>

                {/* Catégorie */}
                <td className="py-3.5 px-4 whitespace-nowrap">
                  <div className="inline-flex items-center gap-1.5 text-xs text-slate-700 dark:text-slate-300">
                    <Tag className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>{archive.categorie?.nom || 'Sans catégorie'}</span>
                  </div>
                </td>

                {/* Date de production */}
                <td className="py-3.5 px-4 whitespace-nowrap text-xs text-slate-600 dark:text-slate-400">
                  {formatDate(archive.date_production)}
                </td>

                {/* Fichiers numériques */}
                <td className="py-3.5 px-4 whitespace-nowrap text-center">
                  <span
                    className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-md font-medium ${
                      filesCount > 0
                        ? 'bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300'
                        : 'text-slate-400'
                    }`}
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>{filesCount}</span>
                  </span>
                </td>

                {/* Supports physiques */}
                <td className="py-3.5 px-4 whitespace-nowrap text-center">
                  <span
                    className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-md font-medium ${
                      supportsCount > 0
                        ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300'
                        : 'text-slate-400'
                    }`}
                  >
                    <HardDrive className="w-3.5 h-3.5" />
                    <span>{supportsCount}</span>
                  </span>
                </td>

                {/* Actions */}
                <td className="py-3.5 px-4 whitespace-nowrap text-right">
                  <div className="inline-flex items-center gap-1">
                    <Link
                      to={`/archives/${archive.id_archive}`}
                      title="Consulter l'archive"
                      className="p-1.5 text-slate-500 hover:text-blue-600 dark:text-slate-400 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/50 rounded-lg transition-colors"
                    >
                      <Eye className="w-4 h-4" />
                    </Link>
                    {canUpdate && (
                      <Link
                        to={`/archives/${archive.id_archive}/modifier`}
                        title="Modifier l'archive"
                        className="p-1.5 text-slate-500 hover:text-amber-600 dark:text-slate-400 dark:hover:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/50 rounded-lg transition-colors"
                      >
                        <Edit className="w-4 h-4" />
                      </Link>
                    )}
                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => setArchiveToDelete(archive)}
                        title="Supprimer l'archive"
                        className="p-1.5 text-slate-500 hover:text-red-600 dark:text-slate-400 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 rounded-lg transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      {/* Modal de confirmation de suppression logique (RG21) */}
      {archiveToDelete && (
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
                onClick={() => setArchiveToDelete(null)}
                disabled={isDeleting}
                className="px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition-colors cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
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

export default ArchiveTable;
