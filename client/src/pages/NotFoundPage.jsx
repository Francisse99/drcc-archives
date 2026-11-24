import { Link } from 'react-router-dom';
import { Home, FolderArchive, FileQuestion } from 'lucide-react';

export const NotFoundPage = () => {
  return (
    <div className="min-h-[500px] flex items-center justify-center p-6 sm:p-12">
      <div className="max-w-md w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-8 sm:p-10 shadow-xl text-center space-y-6 transition-colors">
        <div className="w-16 h-16 rounded-2xl bg-blue-50 dark:bg-blue-950/80 text-blue-600 dark:text-blue-400 flex items-center justify-center mx-auto shadow-xs border border-blue-200/60 dark:border-blue-900/60">
          <FileQuestion className="w-8 h-8" />
        </div>

        <div className="space-y-2">
          <span className="text-4xl font-extrabold text-blue-600 dark:text-blue-400 tracking-tight font-mono">
            404
          </span>
          <h1 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100">
            Page introuvable
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            L'adresse consultée n'existe pas, a été déplacée ou nécessite des privilèges d'accès particuliers.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-2">
          <Link
            to="/dashboard"
            className="w-full sm:w-auto px-4 py-2.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-xl transition-colors flex items-center justify-center gap-2 shadow-xs shadow-blue-500/20"
          >
            <Home className="w-3.5 h-3.5" />
            <span>Tableau de bord</span>
          </Link>
          <Link
            to="/archives"
            className="w-full sm:w-auto px-4 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition-colors flex items-center justify-center gap-2"
          >
            <FolderArchive className="w-3.5 h-3.5" />
            <span>Consulter les archives</span>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default NotFoundPage;
