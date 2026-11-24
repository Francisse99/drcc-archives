import { useState, useEffect } from 'react';
import {
  FileText,
  Download,
  Trash2,
  AlertTriangle,
  CheckCircle,
  Clock,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useFileDownload } from '../../hooks/useFileDownload';
import { fichierService } from '../../services/fichierService';
import { getErrorMessage } from '../../utils/errorMessage';
import { formatBytes } from '../../utils/formatBytes';
import { formatDate } from '../../utils/formatDate';
import toast from 'react-hot-toast';

export const FileList = ({ files = [], onFileDeleted, allowDelete = false }) => {
  const { isAdmin } = useAuth();
  const { download, isDownloading } = useFileDownload();

  const [deletingId, setDeletingId] = useState(null);
  const [fileToConfirmDelete, setFileToConfirmDelete] = useState(null);
  const [dispoMap, setDispoMap] = useState({});

  // Vérifier l'indicateur de disponibilité physique sur le serveur (V2)
  useEffect(() => {
    if (!files || files.length === 0) return;
    let isMounted = true;

    files.forEach(async (f) => {
      if (f.disponible !== undefined) {
        if (isMounted) {
          setDispoMap((prev) => ({ ...prev, [f.id_fichier]: f.disponible }));
        }
      } else if (f.id_fichier) {
        try {
          const meta = await fichierService.getById(f.id_fichier);
          if (isMounted && meta && meta.disponible !== undefined) {
            setDispoMap((prev) => ({ ...prev, [f.id_fichier]: meta.disponible }));
          }
        } catch {
          if (isMounted) {
            setDispoMap((prev) => ({ ...prev, [f.id_fichier]: false }));
          }
        }
      }
    });

    return () => {
      isMounted = false;
    };
  }, [files]);

  const confirmDelete = async () => {
    if (!fileToConfirmDelete) return;

    const { id_fichier, nom_fichier } = fileToConfirmDelete;
    setDeletingId(id_fichier);

    try {
      await fichierService.delete(id_fichier);
      toast.success(`Fichier "${nom_fichier}" supprimé avec succès`);
      onFileDeleted?.(id_fichier);
    } catch (err) {
      const message = await getErrorMessage(err);
      toast.error(message);
    } finally {
      setDeletingId(null);
      setFileToConfirmDelete(null);
    }
  };

  if (!files || files.length === 0) {
    return (
      <div className="p-6 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 text-center text-xs text-slate-400">
        Aucun fichier numérique n'est associé pour l'instant.
      </div>
    );
  }

  return (
    <>
      <div className="space-y-2">
        <ul className="divide-y divide-slate-100 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
          {files.map((file) => {
            const downloading = isDownloading(file.id_fichier);
            const isDeleting = deletingId === file.id_fichier;
            const isDispo =
              file.disponible !== undefined
                ? file.disponible
                : (dispoMap[file.id_fichier] ?? true);

            return (
              <li
                key={file.id_fichier}
                className="p-3.5 flex items-center justify-between gap-3 text-xs hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-950/80 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                    <FileText className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {file.nom_fichier}
                      </p>
                      {isDispo ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
                          <CheckCircle className="w-3 h-3 text-emerald-500" />
                          <span>Disponible</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-800">
                          <AlertTriangle className="w-3 h-3 text-amber-500" />
                          <span>Fichier introuvable sur le serveur</span>
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-[11px] text-slate-400 mt-0.5">
                      <span>{formatBytes(file.taille)}</span>
                      <span>•</span>
                      <span className="uppercase font-mono">
                        {file.extension || 'FICHIER'}
                      </span>
                      {file.date_importation && (
                        <>
                          <span>•</span>
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {formatDate(file.date_importation)}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  {/* Bouton Télécharger (Accessible ADMIN & AGENT - désactivé si fichier indisponible) */}
                  <button
                    type="button"
                    onClick={() => download(file.id_fichier, file.nom_fichier)}
                    disabled={downloading || !isDispo}
                    title={
                      !isDispo
                        ? 'Fichier introuvable sur le serveur'
                        : 'Télécharger'
                    }
                    className={`p-2 rounded-lg transition-colors ${
                      !isDispo
                        ? 'text-slate-300 dark:text-slate-600 cursor-not-allowed opacity-50'
                        : 'text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/60 cursor-pointer disabled:opacity-50'
                    }`}
                  >
                    {downloading ? (
                      <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <Download className="w-4 h-4" />
                    )}
                  </button>

                  {/* Bouton Supprimer définitivement (Strictement réservé au rôle ADMIN dans la vue d'une archive supprimée) */}
                  {allowDelete && isAdmin && (
                    <button
                      type="button"
                      onClick={() => setFileToConfirmDelete(file)}
                      disabled={isDeleting}
                      title="Supprimer définitivement ce fichier"
                      className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/60 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {isDeleting ? (
                        <div className="w-4 h-4 border-2 border-red-600 border-t-transparent rounded-full animate-spin" />
                      ) : (
                        <Trash2 className="w-4 h-4" />
                      )}
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Modal de confirmation de suppression définitive (ADMIN uniquement sur archive supprimée) */}
      {fileToConfirmDelete && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-100 dark:bg-red-950/60 text-red-600 dark:text-red-400 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Suppression définitive du fichier
                </h3>
                <p className="text-xs text-red-600 dark:text-red-400 font-medium">
                  Action irréversible
                </p>
              </div>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Êtes-vous sûr de vouloir supprimer définitivement le fichier{' '}
              <span className="font-semibold font-mono text-slate-900 dark:text-slate-100">
                "{fileToConfirmDelete.nom_fichier}"
              </span>{' '}
              ? Le fichier sera définitivement purgé du disque et de la base de données. L'archive est conservée.
            </p>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setFileToConfirmDelete(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition-colors cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                className="px-4 py-2 text-xs font-semibold text-white bg-red-600 hover:bg-red-500 rounded-xl transition-colors cursor-pointer flex items-center gap-1.5 shadow-xs"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Supprimer le fichier</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default FileList;
