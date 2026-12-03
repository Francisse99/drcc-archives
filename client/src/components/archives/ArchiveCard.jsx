import { useState } from 'react';
import { Eye, Edit, Trash2, AlertTriangle, FileText, HardDrive, Tag, Calendar, User } from 'lucide-react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../../hooks/useAuth';
import { archiveService } from '../../services/archiveService';
import { getErrorMessage } from '../../utils/errorMessage';
import { isNotFound } from '../../utils/isNotFound';
import Badge from '../common/Badge';
import { formatDate } from '../../utils/formatDate';
import { formatArchiveNumber, ARCHIVE_NUMBER_TOOLTIP } from '../../utils/formatArchive';

export const ArchiveCard = ({ archive, onArchiveDeleted }) => {
  const { hasPermission } = useAuth();
  const canUpdate = hasPermission('archive.update');
  const canDelete = hasPermission('archive.delete');

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleConfirmDelete = async () => {
    setIsDeleting(true);
    try {
      await archiveService.delete(archive.id_archive);
      toast.success("L'archive a été déplacée vers les archives supprimées");
      onArchiveDeleted?.(archive.id_archive);
      setShowDeleteModal(false);
    } catch (err) {
      if (isNotFound(err)) {
        toast("Cette archive était déjà supprimée.", { icon: 'ℹ️' });
        onArchiveDeleted?.(archive.id_archive);
        setShowDeleteModal(false);
        return;
      }
      const msg = await getErrorMessage(err);
      toast.error(msg);
    } finally {
      setIsDeleting(false);
    }
  };

  const filesCount = archive.fichiers?.length || 0;
  const supportsCount = archive.supports?.length || 0;
  const motsClesCount = archive.motsCles?.length || 0;

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs hover:shadow-md transition-all flex flex-col justify-between group">
      <div className="space-y-3">
        {/* En-tête de carte : Type, Catégorie et Numéro */}
        <div className="flex items-center justify-between gap-2">
          <Badge type={archive.type_contenu} />
          <div className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 font-medium">
            <span
              title={ARCHIVE_NUMBER_TOOLTIP}
              className="text-[11px] text-slate-400 font-medium cursor-help"
            >
              {formatArchiveNumber(archive.id_archive)}
            </span>
            <span className="text-slate-300 dark:text-slate-700">•</span>
            <Tag className="w-3 h-3 text-slate-400 shrink-0" />
            <span className="line-clamp-1">{archive.categorie?.nom || 'Sans catégorie'}</span>
          </div>
        </div>

        {/* Titre */}
        <div>
          <Link
            to={`/archives/${archive.id_archive}`}
            className="text-base font-semibold text-slate-900 dark:text-slate-100 hover:text-blue-600 dark:hover:text-blue-400 line-clamp-2 transition-colors"
          >
            {archive.titre}
          </Link>
          {archive.description && (
            <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 mt-1 leading-relaxed">
              {archive.description}
            </p>
          )}
        </div>

        {/* Mots-clés */}
        {motsClesCount > 0 && (
          <div className="flex flex-wrap gap-1 pt-1">
            {archive.motsCles.slice(0, 3).map((mc) => (
              <span
                key={mc.id_mot_cle}
                className="text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 px-2 py-0.5 rounded-md"
              >
                #{mc.libelle}
              </span>
            ))}
            {motsClesCount > 3 && (
              <span className="text-[10px] text-slate-400 self-center">
                +{motsClesCount - 3}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Pied de carte : Métadonnées et Actions */}
      <div className="pt-4 mt-4 border-t border-slate-100 dark:border-slate-800/80 space-y-3">
        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-1.5" title="Date de production">
            <Calendar className="w-3.5 h-3.5 text-slate-400" />
            <span>{formatDate(archive.date_production)}</span>
          </div>

          {archive.enregistreePar && (
            <div className="flex items-center gap-1.5" title="Enregistrée par">
              <User className="w-3.5 h-3.5 text-slate-400" />
              <span>
                {archive.enregistreePar.prenom
                  ? `${archive.enregistreePar.prenom} ${archive.enregistreePar.nom?.[0] ? archive.enregistreePar.nom[0] + '.' : ''}`.trim()
                  : archive.enregistreePar.nom || '—'}
              </span>
            </div>
          )}
        </div>

        {/* Badges de ressources et boutons */}
        <div className="flex items-center justify-between pt-1">
          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-md font-medium ${
                filesCount > 0
                  ? 'bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300'
                  : 'text-slate-400'
              }`}
              title="Fichiers numériques attachés"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>{filesCount}</span>
            </span>

            <span
              className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-md font-medium ${
                supportsCount > 0
                  ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300'
                  : 'text-slate-400'
              }`}
              title="Supports physiques rattachés"
            >
              <HardDrive className="w-3.5 h-3.5" />
              <span>{supportsCount}</span>
            </span>
          </div>

          <div className="flex items-center gap-1">
            <Link
              to={`/archives/${archive.id_archive}`}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-lg transition-colors"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Détails</span>
            </Link>
            {canUpdate && (
              <Link
                to={`/archives/${archive.id_archive}/modifier`}
                className="p-1 text-slate-500 hover:text-amber-600 dark:text-slate-400 dark:hover:text-amber-400 rounded-lg transition-colors"
                title="Modifier"
              >
                <Edit className="w-3.5 h-3.5" />
              </Link>
            )}
            {canDelete && (
              <button
                type="button"
                onClick={() => setShowDeleteModal(true)}
                className="p-1 text-slate-500 hover:text-red-600 dark:text-slate-400 dark:hover:text-red-400 rounded-lg transition-colors cursor-pointer"
                title="Supprimer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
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

export default ArchiveCard;
