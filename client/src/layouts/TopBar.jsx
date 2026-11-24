import { Menu, LogOut, Shield, Sun, Moon } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useTheme } from '../hooks/useTheme';
import toast from 'react-hot-toast';

export const TopBar = ({ onOpenSidebar }) => {
  const { user, isAdmin, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();

  const handleLogout = async () => {
    try {
      await logout();
      toast.success('Déconnexion réussie');
    } catch {
      toast.error('Erreur lors de la déconnexion');
    }
  };

  const getInitials = () => {
    if (!user) return 'U';
    const p = user.prenom ? user.prenom[0].toUpperCase() : '';
    const n = user.nom ? user.nom[0].toUpperCase() : '';
    return `${p}${n}` || 'U';
  };

  return (
    <header className="sticky top-0 z-30 h-16 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 lg:px-8 flex items-center justify-between shadow-xs transition-colors duration-200">
      {/* Bouton Menu mobile, Logo & Titre */}
      <div className="flex items-center gap-2.5 sm:gap-3">
        <button
          onClick={onOpenSidebar}
          className="p-2 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl lg:hidden cursor-pointer transition-colors"
          aria-label="Ouvrir le menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* Logo et identité visibles sur smartphone et tablette (sidebar fermée) */}
        <div className="flex items-center gap-2.5 lg:hidden">
          <div className="w-8 h-8 rounded-lg bg-white p-0.5 border border-slate-200/90 dark:border-slate-800 shadow-2xs flex items-center justify-center shrink-0">
            <img
              src="/images/logo-drcc.png"
              alt="Logo DRCC"
              className="w-full h-full object-contain"
              onError={(e) => {
                e.currentTarget.src = '/images/logo-drcc.jpg';
              }}
            />
          </div>
          <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
            DRCC Archives
          </span>
        </div>

        {/* Titre fonctionnel sur grand écran (évite la redondance avec la Sidebar adjacente) */}
        <div className="hidden sm:block">
          <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
            Système de gestion documentaire
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Préservation et valorisation des archives régionales
          </p>
        </div>
      </div>

      {/* Profil utilisateur, Thème & Déconnexion */}
      <div className="flex items-center gap-2 sm:gap-3">
        {/* Bouton de bascule de thème clair / sombre */}
        <button
          onClick={toggleTheme}
          title={isDark ? 'Passer en mode clair' : 'Passer en mode sombre'}
          aria-label={isDark ? 'Passer en mode clair' : 'Passer en mode sombre'}
          className="p-2 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer flex items-center justify-center"
        >
          {isDark ? (
            <Sun className="w-4 h-4 text-amber-400 transition-transform hover:rotate-45" />
          ) : (
            <Moon className="w-4 h-4 text-slate-600 transition-transform hover:-rotate-12" />
          )}
        </button>

        {/* Badge utilisateur */}
        <div className="flex items-center gap-3 pl-2 sm:pl-3 border-l border-slate-200 dark:border-slate-800">
          <div className="w-9 h-9 rounded-full bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 font-semibold text-xs flex items-center justify-center border border-blue-200 dark:border-blue-900 shrink-0">
            {getInitials()}
          </div>

          <div className="hidden md:block text-left">
            <div className="text-xs font-semibold text-slate-800 dark:text-slate-100 leading-tight">
              {[user?.prenom, user?.nom].filter(Boolean).join(' ')}
            </div>
            <div className="flex items-center gap-1 mt-0.5">
              {isAdmin && <Shield className="w-3 h-3 text-purple-600 dark:text-purple-400 shrink-0" />}
              <span
                className={`text-[10px] font-semibold px-1.5 py-0.2 rounded-md ${
                  isAdmin
                    ? 'bg-purple-100 dark:bg-purple-950/80 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800'
                    : 'bg-blue-100 dark:bg-blue-950/80 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800'
                }`}
              >
                {isAdmin ? 'Administrateur' : 'Agent'}
              </span>
            </div>
          </div>
        </div>

        {/* Bouton de déconnexion */}
        <button
          onClick={handleLogout}
          title="Se déconnecter"
          className="p-2 text-slate-500 dark:text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 rounded-xl transition-colors cursor-pointer flex items-center gap-1.5 text-xs font-medium ml-1"
        >
          <LogOut className="w-4 h-4" />
          <span className="hidden sm:inline">Déconnexion</span>
        </button>
      </div>
    </header>
  );
};

export default TopBar;
