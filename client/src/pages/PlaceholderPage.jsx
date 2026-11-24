import { Construction } from 'lucide-react';
import { Link } from 'react-router-dom';

export const PlaceholderPage = ({ title = 'Module en préparation', phase = 'Phase suivante' }) => {
  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-12 text-center max-w-xl mx-auto my-8 shadow-xs transition-colors">
      <div className="w-16 h-16 rounded-2xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 flex items-center justify-center mx-auto mb-4 border border-blue-100 dark:border-blue-900/50">
        <Construction className="w-8 h-8" />
      </div>
      <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 mb-2">{title}</h2>
      <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
        Ce module sera développé dans la <strong>{phase}</strong> selon le plan de développement validé.
      </p>
      <Link
        to="/dashboard"
        className="inline-flex items-center px-4 py-2 text-xs font-semibold text-white bg-blue-600 rounded-xl hover:bg-blue-500 transition-colors shadow-xs"
      >
        Retour au Tableau de bord
      </Link>
    </div>
  );
};

export default PlaceholderPage;
