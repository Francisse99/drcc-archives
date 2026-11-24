import { useState, useEffect } from 'react';
import {
  X,
  User,
  Shield,
  KeyRound,
  Mail,
  Save,
  Info,
  Check,
} from 'lucide-react';
import { roleService } from '../../services/roleService';
import { utilisateurService } from '../../services/utilisateurService';
import { permissionService } from '../../services/permissionService';
import { useAuth } from '../../hooks/useAuth';
import { getErrorMessage } from '../../utils/errorMessage';
import { formatPlural } from '../../utils/formatPlural';
import toast from 'react-hot-toast';

const DEFAULT_PERMISSIONS = [
  {
    code: 'archive.read',
    nom: 'Consulter les archives',
    description: 'Permet de consulter, rechercher et télécharger les archives et leurs fichiers numériques.',
  },
  {
    code: 'archive.create',
    nom: 'Enregistrer des archives',
    description: "Permet d'enregistrer une nouvelle archive et d'importer des fichiers numériques.",
  },
  {
    code: 'archive.update',
    nom: 'Modifier les archives',
    description: 'Permet de modifier une archive existante et de gérer ses supports physiques.',
  },
  {
    code: 'archive.delete',
    nom: 'Supprimer les archives',
    description: "Permet de supprimer une archive. Elle reste récupérable par l'administrateur.",
  },
];

export const UserFormModal = ({ isOpen, onClose, userToEdit, onSuccess }) => {
  const { user: currentLoggedAdmin } = useAuth();
  const isEditMode = Boolean(userToEdit);

  const [roles, setRoles] = useState([]);
  const [loadingRoles, setLoadingRoles] = useState(true);
  const [permissionsCatalog, setPermissionsCatalog] = useState(DEFAULT_PERMISSIONS);
  const [selectedPermissions, setSelectedPermissions] = useState([]);

  const [formData, setFormData] = useState(() => ({
    nom: userToEdit?.nom || '',
    prenom: userToEdit?.prenom || '',
    login: userToEdit?.login || '',
    email: userToEdit?.email || '',
    mot_de_passe: '',
    id_role: userToEdit?.id_role || userToEdit?.role?.id_role || (isEditMode ? '' : '2'),
    actif: userToEdit?.actif ?? true,
  }));

  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);

  // Charger les rôles et le référentiel des permissions
  useEffect(() => {
    let isCancelled = false;
    const fetchInitialData = async () => {
      try {
        const [rolesList, permsList] = await Promise.all([
          roleService.getAll().catch(() => []),
          permissionService.getAll().catch(() => DEFAULT_PERMISSIONS),
        ]);
        if (!isCancelled) {
          setRoles(rolesList);
          if (Array.isArray(permsList) && permsList.length > 0) {
            setPermissionsCatalog(permsList);
          }
        }
      } catch {
        // En cas d'erreur
      } finally {
        if (!isCancelled) setLoadingRoles(false);
      }
    };

    fetchInitialData();

    return () => {
      isCancelled = true;
    };
  }, []);

  if (!isOpen) return null;

  // Rôle sélectionné
  const selectedRoleObj = roles.find(
    (r) => String(r.id_role) === String(formData.id_role)
  );
  const isAgent =
    selectedRoleObj?.nom === 'AGENT' ||
    (!selectedRoleObj && String(formData.id_role) === '2');

  /**
   * Gestion des permissions à la création d'un AGENT :
   * - Cocher create, update ou delete coche automatiquement archive.read (RG19)
   * - Décocher archive.read décoche automatiquement les 3 autres (RG28)
   */
  const handleTogglePermission = (code) => {
    setSelectedPermissions((prev) => {
      const next = new Set(prev);
      if (next.has(code)) {
        next.delete(code);
        if (code === 'archive.read') {
          next.delete('archive.create');
          next.delete('archive.update');
          next.delete('archive.delete');
        }
      } else {
        next.add(code);
        if (['archive.create', 'archive.update', 'archive.delete'].includes(code)) {
          next.add('archive.read');
        }
      }
      return Array.from(next);
    });
  };

  // L'administrateur connecté ne peut pas modifier son propre rôle
  const isEditingSelf =
    isEditMode &&
    currentLoggedAdmin &&
    parseInt(userToEdit.id_utilisateur, 10) === parseInt(currentLoggedAdmin.id_utilisateur, 10);

  const validate = () => {
    const errors = {};
    if (!formData.nom.trim()) {
      errors.nom = 'Le nom de famille est obligatoire';
    }
    if (!formData.login.trim()) {
      errors.login = 'L\'identifiant de connexion (login) est obligatoire';
    } else if (formData.login.trim().length < 3 || formData.login.trim().length > 100) {
      errors.login = 'Le login doit comporter entre 3 et 100 caractères';
    }

    if (formData.email.trim()) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(formData.email.trim())) {
        errors.email = 'Format d\'adresse email invalide';
      }
    }

    if (!isEditMode) {
      if (!formData.mot_de_passe) {
        errors.mot_de_passe = 'Le mot de passe initial est obligatoire';
      } else if (formData.mot_de_passe.length < 8) {
        errors.mot_de_passe = 'Le mot de passe doit comporter au moins 8 caractères';
      }
    } else if (formData.mot_de_passe && formData.mot_de_passe.length < 8) {
      errors.mot_de_passe = 'Le nouveau mot de passe doit comporter au moins 8 caractères';
    }

    if (!formData.id_role) {
      errors.id_role = 'Veuillez attribuer un rôle au compte';
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setSaving(true);
    try {
      if (isEditMode) {
        const payload = {
          nom: formData.nom.trim(),
          prenom: formData.prenom.trim() || null,
          login: formData.login.trim(),
          email: formData.email.trim() || null,
          id_role: Number(formData.id_role),
        };
        if (formData.mot_de_passe.trim()) {
          payload.mot_de_passe = formData.mot_de_passe;
        }

        await utilisateurService.update(userToEdit.id_utilisateur, payload);
        toast.success(`Compte "${payload.login}" modifié avec succès`);
      } else {
        const payload = {
          nom: formData.nom.trim(),
          prenom: formData.prenom.trim() || null,
          login: formData.login.trim(),
          email: formData.email.trim() || null,
          mot_de_passe: formData.mot_de_passe,
          id_role: Number(formData.id_role),
          actif: Boolean(formData.actif),
        };

        const createdUser = await utilisateurService.create(payload);

        // Si c'est un agent et que des permissions ont été cochées, enchaîner le PUT /permissions
        if (isAgent && selectedPermissions.length > 0) {
          try {
            await permissionService.setUserPermissions(
              createdUser.id_utilisateur,
              selectedPermissions
            );
            toast.success(`Compte agent "${payload.login}" créé avec succès avec ses permissions`);
          } catch (permErr) {
            toast.error(
              `Compte créé, mais échec de l'attribution des permissions. Veuillez réessayer depuis le bouton « Permissions » de l'utilisateur.`,
              { duration: 7000 }
            );
          }
        } else {
          toast.success(`Compte utilisateur "${payload.login}" créé avec succès`);
        }
      }

      onSuccess?.();
      onClose();
    } catch (err) {
      const message = await getErrorMessage(
        err,
        'Erreur lors de l\'enregistrement du compte utilisateur'
      );
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl max-w-lg w-full p-6 space-y-5 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <User className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {isEditMode
                  ? `Modifier l'utilisateur : ${userToEdit.login}`
                  : 'Créer un compte utilisateur'}
              </h3>
              <p className="text-[11px] text-slate-400">
                {isEditMode
                  ? 'Mise à jour des coordonnées et privilèges'
                  : 'Renseignez les informations du nouvel utilisateur'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Identité : Nom et Prénom */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">
                Nom de famille <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.nom}
                onChange={(e) =>
                  setFormData({ ...formData, nom: e.target.value })
                }
                placeholder="Ex : Rakoto"
                className={`w-full px-3.5 py-2 text-xs rounded-xl border bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-hidden focus:ring-2 transition-all ${
                  formErrors.nom
                    ? 'border-red-500 focus:ring-red-500/20'
                    : 'border-slate-300 dark:border-slate-700 focus:ring-blue-500/20 focus:border-blue-500'
                }`}
              />
              {formErrors.nom && (
                <p className="text-[11px] text-red-500 mt-1">
                  {formErrors.nom}
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">
                Prénom{' '}
                <span className="text-[11px] font-normal text-slate-400">
                  (facultatif)
                </span>
              </label>
              <input
                type="text"
                value={formData.prenom}
                onChange={(e) =>
                  setFormData({ ...formData, prenom: e.target.value })
                }
                placeholder="Ex : Jean"
                className={`w-full px-3.5 py-2 text-xs rounded-xl border bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-hidden focus:ring-2 transition-all ${
                  formErrors.prenom
                    ? 'border-red-500 focus:ring-red-500/20'
                    : 'border-slate-300 dark:border-slate-700 focus:ring-blue-500/20 focus:border-blue-500'
                }`}
              />
              {formErrors.prenom && (
                <p className="text-[11px] text-red-500 mt-1">
                  {formErrors.prenom}
                </p>
              )}
            </div>
          </div>

          {/* Connexion : Login et Email */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">
                Identifiant de connexion <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={formData.login}
                  onChange={(e) =>
                    setFormData({ ...formData, login: e.target.value })
                  }
                  placeholder="Ex : r.jean"
                  className={`w-full px-3.5 py-2 text-xs rounded-xl border bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder-slate-400 font-mono focus:outline-hidden focus:ring-2 transition-all ${
                    formErrors.login
                      ? 'border-red-500 focus:ring-red-500/20'
                      : 'border-slate-300 dark:border-slate-700 focus:ring-blue-500/20 focus:border-blue-500'
                  }`}
                />
              </div>
              {formErrors.login && (
                <p className="text-[11px] text-red-500 mt-1">
                  {formErrors.login}
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">
                Adresse email{' '}
                <span className="text-[11px] font-normal text-slate-400">
                  (facultative)
                </span>
              </label>
              <div className="relative">
                <Mail className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) =>
                    setFormData({ ...formData, email: e.target.value })
                  }
                  placeholder="jean.rakoto@drcc.gov.mg"
                  className={`w-full pl-9 pr-3.5 py-2 text-xs rounded-xl border bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-hidden focus:ring-2 transition-all ${
                    formErrors.email
                      ? 'border-red-500 focus:ring-red-500/20'
                      : 'border-slate-300 dark:border-slate-700 focus:ring-blue-500/20 focus:border-blue-500'
                  }`}
                />
              </div>
              {formErrors.email && (
                <p className="text-[11px] text-red-500 mt-1">
                  {formErrors.email}
                </p>
              )}
            </div>
          </div>

          {/* Rôle et Sécurité */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">
                Rôle attribué <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <Shield className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <select
                  value={formData.id_role}
                  onChange={(e) =>
                    setFormData({ ...formData, id_role: e.target.value })
                  }
                  disabled={isEditingSelf || loadingRoles}
                  className={`w-full pl-9 pr-3.5 py-2 text-xs rounded-xl border bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 transition-all appearance-none cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${
                    formErrors.id_role
                      ? 'border-red-500 focus:ring-red-500/20'
                      : 'border-slate-300 dark:border-slate-700 focus:ring-blue-500/20 focus:border-blue-500'
                  }`}
                >
                  <option value="">Sélectionnez un rôle...</option>
                  {roles.map((r) => (
                    <option key={r.id_role} value={r.id_role}>
                      {r.nom === 'ADMIN' ? 'Administrateur' : 'Agent'}
                    </option>
                  ))}
                </select>
              </div>
              {isEditingSelf && (
                <p className="text-[11px] text-amber-600 dark:text-amber-400 mt-1 flex items-center gap-1">
                  <Info className="w-3 h-3 shrink-0" />
                  <span>Vous ne pouvez pas modifier votre propre rôle.</span>
                </p>
              )}
              {formErrors.id_role && (
                <p className="text-[11px] text-red-500 mt-1">
                  {formErrors.id_role}
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">
                {isEditMode ? 'Nouveau mot de passe' : 'Mot de passe initial'}{' '}
                {isEditMode ? (
                  <span className="text-[11px] font-normal text-slate-400">
                    (laisser vide pour ne pas changer)
                  </span>
                ) : (
                  <span className="text-red-500">*</span>
                )}
              </label>
              <div className="relative">
                <KeyRound className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="password"
                  value={formData.mot_de_passe}
                  onChange={(e) =>
                    setFormData({ ...formData, mot_de_passe: e.target.value })
                  }
                  placeholder={
                    isEditMode
                      ? '•••••••• (inchangé)'
                      : 'Minimum 8 caractères'
                  }
                  className={`w-full pl-9 pr-3.5 py-2 text-xs rounded-xl border bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-hidden focus:ring-2 transition-all ${
                    formErrors.mot_de_passe
                      ? 'border-red-500 focus:ring-red-500/20'
                      : 'border-slate-300 dark:border-slate-700 focus:ring-blue-500/20 focus:border-blue-500'
                  }`}
                />
              </div>
              {formErrors.mot_de_passe && (
                <p className="text-[11px] text-red-500 mt-1">
                  {formErrors.mot_de_passe}
                </p>
              )}
            </div>
          </div>

          {/* Section Permissions (à la création d'un AGENT uniquement) */}
          {!isEditMode && isAgent && (
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <KeyRound className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  <span className="text-xs font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider">
                    Permissions de l'agent
                  </span>
                </div>
                <span className="text-[11px] text-slate-400">
                  {formatPlural(selectedPermissions.length, 'sélectionnée')}
                </span>
              </div>

              {/* Message d'aide officiel */}
              <div className="p-2.5 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/50 rounded-xl flex items-start gap-2 text-xs text-amber-800 dark:text-amber-300">
                <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                <p className="text-[11px] leading-snug">
                  Sans la permission de consultation, l'agent ne peut rien faire sur les archives.
                </p>
              </div>

              {/* 4 Cases à cocher */}
              <div className="space-y-2">
                {permissionsCatalog.map((perm) => {
                  const isChecked = selectedPermissions.includes(perm.code);
                  const isRead = perm.code === 'archive.read';

                  return (
                    <label
                      key={perm.code}
                      title={perm.code}
                      onClick={() => handleTogglePermission(perm.code)}
                      className={`flex items-start gap-2.5 p-2.5 rounded-xl border transition-all cursor-pointer select-none ${
                        isChecked
                          ? 'border-blue-500 bg-blue-50/50 dark:bg-blue-950/30'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50/30 dark:bg-slate-900/40 hover:bg-slate-50 dark:hover:bg-slate-800/40'
                      }`}
                    >
                      <div className="pt-0.5">
                        <div
                          className={`w-3.5 h-3.5 rounded border flex items-center justify-center transition-colors ${
                            isChecked
                              ? 'bg-blue-600 border-blue-600 text-white'
                              : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800'
                          }`}
                        >
                          {isChecked && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                        </div>
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                            {perm.nom}
                          </span>
                          {isRead && (
                            <span
                              title="Nécessaire pour toutes les autres permissions"
                              className="text-[9px] font-semibold text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 px-1.5 py-0.5 rounded cursor-help"
                            >
                              Obligatoire
                            </span>
                          )}
                        </div>
                        {perm.description && (
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-tight">
                            {perm.description}
                          </p>
                        )}
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          {/* Statut actif initial en création */}
          {!isEditMode && (
            <div className="pt-1">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={formData.actif}
                  onChange={(e) =>
                    setFormData({ ...formData, actif: e.target.checked })
                  }
                  className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 w-4 h-4"
                />
                <span className="text-xs text-slate-700 dark:text-slate-300 font-medium">
                  Activer immédiatement ce compte après sa création
                </span>
              </label>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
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
                {isEditMode ? 'Enregistrer les modifications' : 'Créer l\'utilisateur'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default UserFormModal;
