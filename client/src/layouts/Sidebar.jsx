import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  FolderArchive,
  Tag,
  HardDrive,
  KeyRound,
  Users,
  Trash2,
  Shield,
  X,
  Sun,
  Moon,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useTheme } from '../hooks/useTheme';

export const Sidebar = ({ isOpen, onClose }) => {
  const { isAdmin, hasPermission } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const location = useLocation();
  const pathname = location.pathname;

  // Détection d'activation fine :
  // - '/archives' est actif pour /archives, /archives/:id, /archives/nouveau, /archives/:id/modifier
  //   mais INACTIF pour /archives/supprimees
  // - '/archives/supprimees' est le seul actif pour /archives/supprimees
  // - Les autres liens racines (dashboard, catégories, supports, mots-clés, utilisateurs) sont strictement stricts
  const isLinkActive = (to) => {
    if (to === '/archives') {
      return (
        pathname === '/archives' ||
        (pathname.startsWith('/archives/') && !pathname.startsWith('/archives/supprimees'))
      );
    }
    if (to === '/archives/supprimees') {
      return (
        pathname === '/archives/supprimees' ||
        pathname.startsWith('/archives/supprimees/')
      );
    }
    return pathname === to;
  };

  const docNavItems = [
    { to: '/dashboard', label: 'Tableau de bord', icon: LayoutDashboard },
    { to: '/archives', label: 'Archives', icon: FolderArchive, permission: 'archive.read' },
  ].filter((item) => !item.permission || hasPermission(item.permission));

  const referentielNavItems = [
    { to: '/categories', label: 'Catégories', icon: Tag },
    { to: '/supports', label: 'Supports physiques', icon: HardDrive },
    { to: '/mots-cles', label: 'Mots-clés', icon: KeyRound },
  ];

  const adminNavItems = [
    { to: '/admin/utilisateurs', label: 'Utilisateurs', icon: Users },
    { to: '/archives/supprimees', label: 'Archives supprimées', icon: Trash2 },
  ];

  const linkClass = (isActive) =>
    `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
      isActive
        ? 'bg-blue-600 text-white shadow-sm shadow-blue-500/20'
        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-900 hover:text-slate-900 dark:hover:text-white'
    }`;

  return (
    <>
      {/* Overlay pour mobile */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-40 lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 w-64 bg-white dark:bg-slate-950 border-r border-slate-200 dark:border-slate-800/80 flex flex-col transition-all duration-300 lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* En-tête de la sidebar avec logo officiel */}
        <div className="h-16 px-4 flex items-center justify-between border-b border-slate-200 dark:border-slate-800/80">
          <div className="flex items-center gap-3 min-w-0">
            {/* Conteneur blanc dédié au logo officiel pour préserver son intégrité en mode clair et sombre */}
            <div className="w-10 h-10 rounded-xl bg-white p-1 border border-slate-200/90 dark:border-slate-800 shadow-2xs flex items-center justify-center shrink-0">
              <img
                src="/images/logo-drcc.png"
                alt="Logo DRCC"
                className="w-full h-full object-contain"
                onError={(e) => {
                  e.currentTarget.src = '/images/logo-drcc.jpg';
                }}
              />
            </div>
            <div className="min-w-0">
              <span className="text-sm font-bold text-slate-900 dark:text-white tracking-tight block leading-tight truncate">
                DRCC Archives
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium block leading-tight truncate">
                Haute Matsiatra
              </span>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg lg:hidden transition-colors cursor-pointer"
            aria-label="Fermer le menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation principale */}
        <div className="flex-1 overflow-y-auto px-3.5 py-4 space-y-6">
          {/* Section Gestion documentaire */}
          <div>
            <div className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Gestion documentaire
            </div>
            <nav className="space-y-1">
              {docNavItems.map((item) => {
                const Icon = item.icon;
                const active = isLinkActive(item.to);
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to !== '/archives'}
                    onClick={() => onClose?.()}
                    className={() => linkClass(active)}
                    aria-current={active ? 'page' : undefined}
                  >
                    <Icon className="w-5 h-5 shrink-0" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>
          </div>

          {/* Section Référentiels */}
          <div>
            <div className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Référentiels
            </div>
            <nav className="space-y-1">
              {referentielNavItems.map((item) => {
                const Icon = item.icon;
                const active = isLinkActive(item.to);
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end
                    onClick={() => onClose?.()}
                    className={() => linkClass(active)}
                    aria-current={active ? 'page' : undefined}
                  >
                    <Icon className="w-5 h-5 shrink-0" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>
          </div>

          {/* Section réservée à l'ADMINISTRATION */}
          {isAdmin && (
            <div>
              <div className="px-3 mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400/90">
                <Shield className="w-3.5 h-3.5" />
                <span>Administration</span>
              </div>
              <nav className="space-y-1">
                {adminNavItems.map((item) => {
                  const Icon = item.icon;
                  const active = isLinkActive(item.to);
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end
                      onClick={() => onClose?.()}
                      className={() => linkClass(active)}
                      aria-current={active ? 'page' : undefined}
                    >
                      <Icon className="w-5 h-5 shrink-0" />
                      <span>{item.label}</span>
                    </NavLink>
                  );
                })}
              </nav>
            </div>
          )}
        </div>

        {/* Pied de la sidebar avec bascule de thème et mention institutionnelle */}
        <div className="p-3.5 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
          {/* Bascule de thème clair/sombre directement dans la Sidebar */}
          <button
            onClick={toggleTheme}
            type="button"
            className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-900 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-slate-800 transition-colors cursor-pointer"
            title={isDark ? 'Passer en mode clair' : 'Passer en mode sombre'}
          >
            <span className="flex items-center gap-2">
              {isDark ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-slate-600" />
              )}
              <span>{isDark ? 'Mode clair' : 'Mode sombre'}</span>
            </span>
            <span className="text-[10px] uppercase font-semibold text-slate-400 dark:text-slate-500">
              {isDark ? 'Nuit' : 'Jour'}
            </span>
          </button>

          <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800/80">
            <p className="text-[11px] font-medium text-slate-600 dark:text-slate-400 leading-snug">
              Direction Régionale de la Communication et de la Culture
            </p>
            <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-1">
              Fianarantsoa — Madagascar
            </p>
          </div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
