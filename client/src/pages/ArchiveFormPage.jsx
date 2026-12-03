import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import toast from 'react-hot-toast';
import {
  ArrowLeft,
  Save,
  FolderPlus,
  Edit,
  FileText,
  HardDrive,
  KeyRound,
  UploadCloud,
  AlertCircle,
} from 'lucide-react';
import { archiveService } from '../services/archiveService';
import { categorieService } from '../services/categorieService';
import { useAuth } from '../hooks/useAuth';
import { getErrorMessage } from '../utils/errorMessage';
import { isNotFound } from '../utils/isNotFound';
import { TYPE_CONTENU, FILE_UPLOAD_LIMITS } from '../utils/constants';
import SupportSelector from '../components/archives/SupportSelector';
import KeywordInput from '../components/archives/KeywordInput';
import FileUploadZone from '../components/archives/FileUploadZone';
import { formatPlural } from '../utils/formatPlural';
import FileList from '../components/archives/FileList';
import Spinner from '../components/common/Spinner';

// Schéma de validation Yup
const archiveSchema = yup.object({
  titre: yup
    .string()
    .trim()
    .required('Le titre de l\'archive est obligatoire')
    .max(255, 'Le titre ne peut pas dépasser 255 caractères'),
  id_categorie: yup
    .number()
    .typeError('La catégorie est obligatoire')
    .positive('Identifiant de catégorie invalide')
    .required('La catégorie est obligatoire'),
  type_contenu: yup
    .string()
    .oneOf(
      ['photo', 'vidéo', 'audio', 'document', 'autre'],
      'Type de contenu invalide'
    )
    .required('Le type de contenu est obligatoire'),
  date_production: yup
    .string()
    .nullable()
    .optional(),
  description: yup
    .string()
    .nullable()
    .optional(),
});

export const ArchiveFormPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEditMode = Boolean(id);
  const { hasPermission } = useAuth();
  const canCreateFiles = hasPermission('archive.create');
  const canUpdateSupports = hasPermission('archive.update');

  // États pour les référentiels et données
  const [categories, setCategories] = useState([]);
  const [loadingInitial, setLoadingInitial] = useState(true);
  const [errorInitial, setErrorInitial] = useState('');

  // États du formulaire pour les associations complexes
  const [selectedSupports, setSelectedSupports] = useState([]);
  const [selectedKeywords, setSelectedKeywords] = useState([]);
  const [selectedFiles, setSelectedFiles] = useState([]);

  // États en mode édition
  const [existingFiles, setExistingFiles] = useState([]);

  // État du téléversement
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: yupResolver(archiveSchema),
    defaultValues: {
      titre: '',
      id_categorie: '',
      type_contenu: 'document',
      date_production: '',
      description: '',
    },
  });

  // Chargement des données initiales (catégories et archive si édition)
  useEffect(() => {
    let isCancelled = false;

    const loadData = async () => {
      setLoadingInitial(true);
      setErrorInitial('');

      try {
        // 1. Charger les catégories actives seulement
        const activeCats = await categorieService.getAll({ actif: 'true' });

        // 2. Si mode édition, charger l'archive existante
        if (isEditMode) {
          const archive = await archiveService.getById(id);
          if (!isCancelled) {
            // Vérifier si la catégorie courante est active
            let cats = activeCats;
            const currentCatInActive = activeCats.find(
              (c) => c.id_categorie === archive.id_categorie
            );
            if (!currentCatInActive && archive.id_categorie) {
              // La catégorie courante est désactivée : l'ajouter quand même pour affichage
              try {
                const currentCat = await categorieService.getById(archive.id_categorie);
                if (currentCat) cats = [...activeCats, currentCat];
              } catch {
                // Catégorie introuvable : on continue sans elle
              }
            }
            setCategories(cats);

            setExistingFiles(archive.fichiers || []);
            setSelectedSupports((archive.supports || []).map((s) => s.id_support));
            setSelectedKeywords((archive.motsCles || []).map((m) => m.id_mot_cle));

            // Formater la date en AAAA-MM-JJ pour l'input type="date"
            let formattedDate = '';
            if (archive.date_production) {
              formattedDate = String(archive.date_production).split('T')[0];
            }

            reset({
              titre: archive.titre || '',
              id_categorie: archive.id_categorie || '',
              type_contenu: archive.type_contenu || 'document',
              date_production: formattedDate,
              description: archive.description || '',
            });
          }
        } else {
          if (!isCancelled) {
            setCategories(activeCats);
          }
        }
      } catch (err) {
        if (!isCancelled) {
          if (isEditMode && isNotFound(err)) {
            toast.error("Cette archive a été supprimée ou n'existe plus. La liste a été actualisée.");
            navigate('/archives', { replace: true });
            return;
          }
          const msg = await getErrorMessage(
            err,
            'Impossible de charger les données nécessaires au formulaire.'
          );
          setErrorInitial(msg);
        }
      } finally {
        if (!isCancelled) {
          setLoadingInitial(false);
        }
      }
    };

    loadData();

    return () => {
      isCancelled = true;
    };
  }, [id, isEditMode, reset]);

  // Callback de suppression d'un fichier existant en mode édition
  const handleFileDeleted = (idFichier) => {
    setExistingFiles((prev) => prev.filter((f) => f.id_fichier !== idFichier));
  };

  // Soumission du formulaire
  const onSubmit = async (formData) => {
    try {
      // RG10 : Une archive doit comporter au moins un support physique ou un fichier numérique
      const hasSupports = selectedSupports.length > 0;
      const hasFiles = selectedFiles.length > 0 || (isEditMode && existingFiles.length > 0);

      if (!hasSupports && !hasFiles) {
        toast.error(
          'Une archive doit être associée à au moins un support physique ou un fichier numérique.'
        );
        return;
      }

      const payload = {
        titre: formData.titre.trim(),
        id_categorie: Number(formData.id_categorie),
        type_contenu: formData.type_contenu,
        date_production: formData.date_production ? formData.date_production : null,
        description: formData.description ? formData.description.trim() : null,
        supports: selectedSupports.map((s) => Number(s)).filter((s) => !isNaN(s) && s > 0),
        mots_cles: selectedKeywords.map((k) => Number(k)).filter((k) => !isNaN(k) && k > 0),
      };

      let targetArchiveId = id;

      if (isEditMode) {
        // Mise à jour de l'archive
        await archiveService.update(id, payload);
        toast.success('Archive modifiée avec succès');
      } else {
        // Création d'une nouvelle archive
        const created = await archiveService.create(payload);
        targetArchiveId = created.id_archive;
        toast.success('Archive enregistrée avec succès');
      }

      // Téléversement des fichiers sélectionnés s'il y en a
      if (selectedFiles.length > 0 && targetArchiveId) {
        setIsUploading(true);
        setUploadProgress(0);

        try {
          const filesData = new FormData();
          selectedFiles.forEach((file) => {
            filesData.append('fichiers', file);
          });

          await archiveService.uploadFiles(
            targetArchiveId,
            filesData,
            (progressEvent) => {
              if (progressEvent.total) {
                const percent = Math.round(
                  (progressEvent.loaded * 100) / progressEvent.total
                );
                setUploadProgress(percent);
              }
            }
          );

          toast.success(
            `${formatPlural(selectedFiles.length, 'fichier téléversé et rattaché', 'fichiers téléversés et rattachés')} à l'archive`
          );
        } catch (uploadErr) {
          const msg = await getErrorMessage(
            uploadErr,
            'Une erreur est survenue lors du téléversement des fichiers'
          );
          toast.error(msg);
        } finally {
          setIsUploading(false);
        }
      }

      // Redirection vers la fiche détaillée de l'archive
      navigate(`/archives/${targetArchiveId}`);
    } catch (err) {
      const message = await getErrorMessage(
        err,
        'Erreur lors de l\'enregistrement de l\'archive'
      );
      // 404 : l'archive a été supprimée par un autre utilisateur entre-temps
      if (isEditMode && isNotFound(err)) {
        toast.error("Cette archive a été supprimée ou n'existe plus. La liste a été actualisée.");
        navigate('/archives', { replace: true });
        return;
      }
      // Si l'erreur concerne la catégorie désactivée, l'afficher sous le champ
      if (message.toLowerCase().includes('désactivée')) {
        setError('id_categorie', { type: 'server', message });
      } else {
        toast.error(message);
      }
    }
  };

  if (loadingInitial) {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-16">
        <Spinner size="lg" text="Chargement du formulaire..." />
      </div>
    );
  }

  if (errorInitial) {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-10 text-center space-y-4 max-w-lg mx-auto shadow-xs">
        <div className="w-12 h-12 rounded-full bg-red-100 dark:bg-red-950/60 text-red-600 dark:text-red-400 flex items-center justify-center mx-auto">
          <AlertCircle className="w-6 h-6" />
        </div>
        <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
          Erreur de chargement
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {errorInitial}
        </p>
        <Link
          to="/archives"
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-xl transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Retour aux archives</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12">
      {/* En-tête de page */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <Link
            to={isEditMode ? `/archives/${id}` : '/archives'}
            className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors w-fit mb-2"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>
              {isEditMode ? "Retour aux détails de l'archive" : "Retour à la liste"}
            </span>
          </Link>

          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/80 text-blue-600 dark:text-blue-400 flex items-center justify-center shadow-xs">
              {isEditMode ? <Edit className="w-5 h-5" /> : <FolderPlus className="w-5 h-5" />}
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">
                {isEditMode
                  ? `Modifier l'archive #${id}`
                  : "Enregistrer une nouvelle archive"}
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isEditMode
                  ? "Modifiez les informations, les supports et les fichiers de l'archive"
                  : "Renseignez les informations et joignez les documents de l'archive"}
              </p>
            </div>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Section 1 : Informations principales */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-5 transition-colors">
          <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <FileText className="w-4 h-4 text-blue-600" />
              <span>Informations générales</span>
            </h2>
          </div>

          <div className="space-y-4">
            {/* Titre */}
            <div>
              <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">
                Titre de l'archive <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                {...register('titre')}
                placeholder="Ex : Discours officiel de célébration du mois de la langue malgache 2024"
                className={`w-full px-3.5 py-2.5 text-xs rounded-xl border bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-hidden focus:ring-2 transition-all ${
                  errors.titre
                    ? 'border-red-500 focus:ring-red-500/20'
                    : 'border-slate-300 dark:border-slate-700 focus:ring-blue-500/20 focus:border-blue-500'
                }`}
              />
              {errors.titre && (
                <p className="text-[11px] text-red-500 mt-1 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" />
                  <span>{errors.titre.message}</span>
                </p>
              )}
            </div>

            {/* Grille : Catégorie & Type de contenu & Date */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {/* Catégorie */}
              <div>
                <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">
                  Catégorie <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <select
                    {...register('id_categorie')}
                    className={`w-full px-3.5 py-2.5 text-xs rounded-xl border bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 transition-all appearance-none cursor-pointer ${
                      errors.id_categorie
                        ? 'border-red-500 focus:ring-red-500/20'
                        : 'border-slate-300 dark:border-slate-700 focus:ring-blue-500/20 focus:border-blue-500'
                    }`}
                  >
                    <option value="">Sélectionnez une catégorie...</option>
                    {categories.map((cat) => (
                      <option key={cat.id_categorie} value={cat.id_categorie}>
                        {cat.nom}{!cat.actif ? ' (désactivée)' : ''}
                      </option>
                    ))}
                  </select>
                </div>
                {errors.id_categorie && (
                  <p className="text-[11px] text-red-500 mt-1">
                    {errors.id_categorie.message}
                  </p>
                )}
                {!isEditMode && categories.length === 0 && !loadingInitial && (
                  <p className="text-[11px] text-amber-600 dark:text-amber-400 mt-1">
                    Aucune catégorie active disponible. Contactez un administrateur.
                  </p>
                )}
              </div>

              {/* Type de contenu */}
              <div>
                <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">
                  Type de document <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <select
                    {...register('type_contenu')}
                    className={`w-full px-3.5 py-2.5 text-xs rounded-xl border bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 transition-all appearance-none cursor-pointer ${
                      errors.type_contenu
                        ? 'border-red-500 focus:ring-red-500/20'
                        : 'border-slate-300 dark:border-slate-700 focus:ring-blue-500/20 focus:border-blue-500'
                    }`}
                  >
                    {TYPE_CONTENU.map((type) => (
                      <option key={type.value} value={type.value}>
                        {type.label}
                      </option>
                    ))}
                  </select>
                </div>
                {errors.type_contenu && (
                  <p className="text-[11px] text-red-500 mt-1">
                    {errors.type_contenu.message}
                  </p>
                )}
              </div>

              {/* Date de production */}
              <div>
                <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">
                  Date de production{' '}
                  <span className="text-[11px] font-normal text-slate-400">
                    (facultative)
                  </span>
                </label>
                <div className="relative">
                  <input
                    type="date"
                    {...register('date_production')}
                    className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                  />
                </div>
                {errors.date_production && (
                  <p className="text-[11px] text-red-500 mt-1">
                    {errors.date_production.message}
                  </p>
                )}
              </div>
            </div>

            {/* Description */}
            <div>
              <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">
                Description
              </label>
              <textarea
                rows={4}
                {...register('description')}
                placeholder="Précisez le contexte, l'auteur ou toute information utile..."
                className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all resize-y"
              />
            </div>
          </div>
        </div>

        {/* Section 2 : Mots-clés */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-4 transition-colors">
          <div className="border-b border-slate-100 dark:border-slate-800 pb-3 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-purple-600" />
                <span>Mots-clés</span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Ajoutez des mots-clés pour retrouver facilement vos archives.
              </p>
            </div>
          </div>

          <KeywordInput
            value={selectedKeywords}
            onChange={setSelectedKeywords}
          />
        </div>

        {/* Section 3 : Supports physiques */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-4 transition-colors">
          <div className="border-b border-slate-100 dark:border-slate-800 pb-3 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <HardDrive className="w-4 h-4 text-amber-500" />
                <span>Supports physiques</span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Associez un ou plusieurs supports de stockage physique.
              </p>
            </div>
          </div>

          <SupportSelector
            value={selectedSupports}
            onChange={setSelectedSupports}
            disabled={isEditMode && !canUpdateSupports}
          />
        </div>

        {/* Section 4 : Fichiers */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-5 transition-colors">
          <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <UploadCloud className="w-4 h-4 text-emerald-600" />
              <span>Fichiers joints</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Documents, photos, vidéos, audios ou archives (max. 100 Mo par fichier).
            </p>
          </div>

          {/* En mode édition : liste des fichiers déjà existants */}
          {isEditMode && existingFiles.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Fichiers associés ({existingFiles.length})
              </h3>
              <FileList
                files={existingFiles}
                onFileDeleted={handleFileDeleted}
              />
            </div>
          )}

          {/* Zone d'importation de nouveaux fichiers (requiert archive.create) */}
          {(!isEditMode || canCreateFiles) ? (
            <div className="space-y-2">
              {isEditMode && (
                <h3 className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Ajouter des fichiers
                </h3>
              )}
              <FileUploadZone
                files={selectedFiles}
                onFilesChange={setSelectedFiles}
                uploading={isUploading}
                progress={uploadProgress}
                maxFiles={
                  isEditMode
                    ? Math.max(0, FILE_UPLOAD_LIMITS.maxCount - existingFiles.length)
                    : FILE_UPLOAD_LIMITS.maxCount
                }
              />
            </div>
          ) : (
            <div className="p-3.5 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 text-xs text-slate-400 italic">
              L'ajout de fichiers numériques requiert la permission d'importation (archive.create).
            </div>
          )}
        </div>

        {/* Barre d'actions du formulaire */}
        <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-3 pt-2">
          <Link
            to={isEditMode ? `/archives/${id}` : '/archives'}
            className="px-5 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 border border-slate-300 dark:border-slate-700 rounded-xl transition-colors text-center cursor-pointer shadow-2xs"
          >
            Annuler
          </Link>

          <button
            type="submit"
            disabled={isSubmitting || isUploading || (!isEditMode && categories.length === 0)}
            className="px-6 py-2.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 disabled:opacity-50 rounded-xl transition-all flex items-center justify-center gap-2 shadow-xs shadow-blue-500/20 cursor-pointer"
          >
            {isSubmitting || isUploading ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>
                  {isUploading
                    ? 'Téléversement des fichiers...'
                    : 'Enregistrement en cours...'}
                </span>
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                <span>
                  {isEditMode
                    ? "Enregistrer les modifications"
                    : "Enregistrer l'archive"}
                </span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};

export default ArchiveFormPage;
