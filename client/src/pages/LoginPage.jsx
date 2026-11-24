import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate, useLocation } from 'react-router-dom';
import { Lock, User, Eye, EyeOff, AlertCircle, Sun, Moon } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../hooks/useAuth';
import { useTheme } from '../hooks/useTheme';

export const LoginPage = () => {
  const { login, isAuthenticated } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();

  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      login: '',
      mot_de_passe: '',
    },
  });

  const redirectPath = location.state?.from?.pathname || '/dashboard';

  // Rediriger si déjà connecté
  useEffect(() => {
    if (isAuthenticated) {
      navigate(redirectPath, { replace: true });
    }
  }, [isAuthenticated, navigate, redirectPath]);

  // Détecter si la session a expiré ou si le compte est désactivé
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get('expired') === '1') {
      toast.error('Votre session a expiré. Veuillez vous reconnecter.');
    } else if (params.get('deactivated') === '1') {
      toast.error('Ce compte a été désactivé. Veuillez contacter un administrateur.');
    }
  }, [location.search]);

  const onSubmit = async (data) => {
    setErrorMessage('');
    try {
      const res = await login({
        login: data.login.trim(),
        mot_de_passe: data.mot_de_passe,
      });

      const nomComplet = [res.data.utilisateur.prenom, res.data.utilisateur.nom].filter(Boolean).join(' ') || res.data.utilisateur.login;
      toast.success(`Bienvenue, ${nomComplet} !`);
      navigate(redirectPath, { replace: true });
    } catch (err) {
      const message =
        err.response?.data?.message ||
        'Impossible de se connecter au serveur. Vérifiez votre connexion.';
      setErrorMessage(message);
      toast.error(message);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 px-4 py-12 relative overflow-hidden transition-colors duration-200">
      {/* Bouton de bascule de thème clair/sombre avant connexion */}
      <div className="absolute top-4 right-4 sm:top-6 sm:right-6 z-20">
        <button
          onClick={toggleTheme}
          type="button"
          title={isDark ? 'Passer en mode clair' : 'Passer en mode sombre'}
          aria-label={isDark ? 'Passer en mode clair' : 'Passer en mode sombre'}
          className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white shadow-xs transition-colors cursor-pointer flex items-center gap-2 text-xs font-medium"
        >
          {isDark ? (
            <>
              <Sun className="w-4 h-4 text-amber-400" />
              <span className="hidden sm:inline">Mode clair</span>
            </>
          ) : (
            <>
              <Moon className="w-4 h-4 text-slate-600" />
              <span className="hidden sm:inline">Mode sombre</span>
            </>
          )}
        </button>
      </div>

      {/* Motifs de fond décoratifs */}
      <div className="absolute -top-40 -right-40 w-96 h-96 bg-blue-500/10 dark:bg-blue-600/20 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-indigo-500/10 dark:bg-indigo-600/20 rounded-full blur-3xl pointer-events-none"></div>

      <div className="w-full max-w-md z-10">
        {/* En-tête institutionnel avec logo officiel */}
        <div className="text-center mb-8">
          {/* Conteneur blanc dédié au logo officiel (JPG/PNG) pour un rendu fidèle sur tous les fonds */}
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-white p-2 border border-slate-200/90 dark:border-slate-800 shadow-md shadow-slate-200/50 dark:shadow-black/40 mb-4">
            <img
              src="/images/logo-drcc.png"
              alt="Logo officiel DRCC Haute Matsiatra"
              className="w-full h-full object-contain"
              onError={(e) => {
                e.currentTarget.src = '/images/logo-drcc.jpg';
              }}
            />
          </div>

          <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            Archives DRCC
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1">
            Direction Régionale de la Communication et de la Culture • Haute Matsiatra
          </p>
        </div>

        {/* Carte du formulaire */}
        <div className="bg-white dark:bg-slate-900/90 backdrop-blur-md border border-slate-200 dark:border-slate-800 rounded-2xl p-8 shadow-xl dark:shadow-2xl transition-colors duration-200">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white mb-6 flex items-center gap-2">
            <Lock className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            <span>Connexion</span>
          </h2>

          {errorMessage && (
            <div className="mb-6 p-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 flex items-start gap-3 text-red-700 dark:text-red-300 text-sm animate-fade-in">
              <AlertCircle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
            {/* Champ Identifiant */}
            <div>
              <label
                htmlFor="login"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-2"
              >
                Identifiant
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <User className="w-5 h-5" />
                </div>
                <input
                  id="login"
                  type="text"
                  autoComplete="username"
                  className={`w-full pl-11 pr-4 py-3 bg-white dark:bg-slate-950/80 border ${
                    errors.login
                      ? 'border-red-500 focus:ring-red-500/20'
                      : 'border-slate-300 dark:border-slate-700 focus:ring-blue-500/20 focus:border-blue-500'
                  } rounded-xl text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 text-sm focus:outline-hidden focus:ring-2 transition-all`}
                  placeholder="Votre identifiant"
                  {...register('login', {
                    required: "L'identifiant est requis",
                  })}
                />
              </div>
              {errors.login && (
                <p className="mt-1.5 text-xs text-red-500">{errors.login.message}</p>
              )}
            </div>

            {/* Champ Mot de passe */}
            <div>
              <label
                htmlFor="mot_de_passe"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-2"
              >
                Mot de passe
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Lock className="w-5 h-5" />
                </div>
                <input
                  id="mot_de_passe"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  className={`w-full pl-11 pr-11 py-3 bg-white dark:bg-slate-950/80 border ${
                    errors.mot_de_passe
                      ? 'border-red-500 focus:ring-red-500/20'
                      : 'border-slate-300 dark:border-slate-700 focus:ring-blue-500/20 focus:border-blue-500'
                  } rounded-xl text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 text-sm focus:outline-hidden focus:ring-2 transition-all`}
                  placeholder="••••••••"
                  {...register('mot_de_passe', {
                    required: 'Le mot de passe est requis',
                  })}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors cursor-pointer"
                  aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
              {errors.mot_de_passe && (
                <p className="mt-1.5 text-xs text-red-500">{errors.mot_de_passe.message}</p>
              )}
            </div>

            {/* Bouton de soumission */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full mt-2 py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 active:bg-blue-700 text-white font-semibold text-sm shadow-md shadow-blue-500/20 transition-all flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span>Connexion en cours...</span>
                </>
              ) : (
                <span>Se connecter</span>
              )}
            </button>
          </form>
        </div>

        {/* Pied de page institutionnel */}
        <p className="text-center text-xs text-slate-500 dark:text-slate-400 mt-6">
          © {new Date().getFullYear()} DRCC Haute Matsiatra — République de Madagascar
        </p>
      </div>
    </div>
  );
};

export default LoginPage;
