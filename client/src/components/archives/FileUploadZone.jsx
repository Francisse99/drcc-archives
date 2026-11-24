import { useState, useRef } from 'react';
import { UploadCloud, FileText, X, AlertCircle } from 'lucide-react';
import { formatBytes } from '../../utils/formatBytes';
import { FILE_UPLOAD_LIMITS } from '../../utils/constants';

export const FileUploadZone = ({
  files = [],
  onFilesChange,
  uploading = false,
  progress = 0,
  maxFiles = FILE_UPLOAD_LIMITS.maxCount,
  maxSize = FILE_UPLOAD_LIMITS.maxSize,
}) => {
  const [isDragOver, setIsDragOver] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const fileInputRef = useRef(null);

  const validateAndAddFiles = (newFilesList) => {
    setErrorMsg('');
    const newFiles = Array.from(newFilesList);

    // Vérifier le nombre total de fichiers
    if (files.length + newFiles.length > maxFiles) {
      setErrorMsg(`Limite atteinte : vous ne pouvez pas téléverser plus de ${maxFiles} fichiers au total.`);
      return;
    }

    // Valider chaque fichier (taille)
    const validFiles = [];
    for (const file of newFiles) {
      if (file.size > maxSize) {
        setErrorMsg(`Le fichier "${file.name}" dépasse la limite maximale de ${formatBytes(maxSize)}.`);
        return;
      }
      // Éviter les doublons de nom et de taille
      const isDuplicate = files.some(
        (f) => f.name === file.name && f.size === file.size
      );
      if (!isDuplicate) {
        validFiles.push(file);
      }
    }

    if (validFiles.length > 0) {
      onFilesChange([...files, ...validFiles]);
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      validateAndAddFiles(e.dataTransfer.files);
    }
  };

  const handleFileInputChange = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      validateAndAddFiles(e.target.files);
    }
    // Réinitialiser pour permettre de réimporter le même fichier si supprimé
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const removeFile = (indexToRemove) => {
    onFilesChange(files.filter((_, idx) => idx !== indexToRemove));
  };

  return (
    <div className="space-y-3">
      {/* Zone de drop */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => !uploading && fileInputRef.current?.click()}
        className={`border-2 border-dashed rounded-2xl p-6 sm:p-8 text-center transition-all cursor-pointer ${
          isDragOver
            ? 'border-blue-500 bg-blue-50/60 dark:bg-blue-950/40'
            : 'border-slate-300 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/40 hover:border-blue-400 dark:hover:border-blue-500 hover:bg-blue-50/30'
        } ${uploading ? 'opacity-60 pointer-events-none' : ''}`}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          onChange={handleFileInputChange}
          className="hidden"
          disabled={uploading}
        />

        <div className="w-12 h-12 rounded-2xl bg-blue-100 dark:bg-blue-950/80 text-blue-600 dark:text-blue-400 flex items-center justify-center mx-auto mb-3 shadow-xs">
          <UploadCloud className="w-6 h-6" />
        </div>

        <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
          Glissez-déposez vos fichiers ici, ou{' '}
          <span className="text-blue-600 dark:text-blue-400 underline underline-offset-2">
            parcourez votre ordinateur
          </span>
        </p>

        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5">
          Jusqu'à {maxFiles} fichiers • {formatBytes(maxSize)} maximum par fichier
        </p>
      </div>

      {/* Message d'erreur de validation locale */}
      {errorMsg && (
        <div className="flex items-center gap-2 p-3 rounded-xl bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Barre de progression pendant l'upload */}
      {uploading && (
        <div className="p-4 rounded-xl border border-blue-200 dark:border-blue-900 bg-blue-50/60 dark:bg-blue-950/40 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-blue-700 dark:text-blue-300">
            <span>Téléversement en cours...</span>
            <span>{progress}%</span>
          </div>
          <div className="w-full bg-blue-200 dark:bg-blue-900 rounded-full h-2 overflow-hidden">
            <div
              className="bg-blue-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}

      {/* Liste des fichiers en attente d'importation */}
      {files.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300 px-1">
            <span>Fichiers sélectionnés ({files.length}/{maxFiles})</span>
            <span className="text-slate-400">
              Total : {formatBytes(files.reduce((acc, f) => acc + f.size, 0))}
            </span>
          </div>

          <ul className="divide-y divide-slate-100 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
            {files.map((file, idx) => (
              <li
                key={`${file.name}-${file.size}-${idx}`}
                className="p-3 flex items-center justify-between gap-3 text-xs"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500 flex items-center justify-center shrink-0">
                    <FileText className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                      {file.name}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      {formatBytes(file.size)}
                    </p>
                  </div>
                </div>

                {!uploading && (
                  <button
                    type="button"
                    onClick={() => removeFile(idx)}
                    className="p-1 text-slate-400 hover:text-red-600 dark:hover:text-red-400 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
                    title="Retirer ce fichier"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

export default FileUploadZone;
