import { useState } from 'react';
import { Search, Filter, RotateCcw, ChevronDown, ChevronUp } from 'lucide-react';
import { TYPE_CONTENU } from '../../utils/constants';

export const ArchiveFilters = ({
  filters,
  categories = [],
  onFilterChange,
  onReset,
}) => {
  const [showAdvanced, setShowAdvanced] = useState(false);

  // Validation locale pour affichage des messages d'aide sous les filtres
  const anneeRaw = filters.annee !== undefined && filters.annee !== null ? String(filters.annee).trim() : '';
  const isAnneeEntered = anneeRaw.length > 0;
  const isAnnee4Digits = /^\d{4}$/.test(anneeRaw);
  const anneeNum = parseInt(anneeRaw, 10);
  const isAnneeValid = isAnnee4Digits && anneeNum >= 1800 && anneeNum <= 2100;
  const showAnneeHelp = isAnneeEntered && !isAnneeValid;

  const showDateHelp = Boolean(
    filters.date_debut &&
      filters.date_fin &&
      filters.date_debut > filters.date_fin
  );

  const handleChange = (key, value) => {
    onFilterChange({ [key]: value, page: 1 }); // Revenir page 1 à chaque changement de filtre
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
  };

  const hasActiveFilters = Boolean(
    filters.search ||
      filters.id_categorie ||
      filters.type_contenu ||
      filters.annee ||
      filters.date_debut ||
      filters.date_fin ||
      filters.mot_cle ||
      (filters.tri_par && filters.tri_par !== 'date_creation') ||
      filters.ordre !== 'DESC'
  );

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs space-y-4 transition-colors">
      {/* Barre de recherche principale et filtres rapides */}
      <form onSubmit={handleSearchSubmit} className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
        {/* Recherche plein texte */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={filters.search || ''}
            onChange={(e) => handleChange('search', e.target.value)}
            placeholder="Rechercher par titre ou description..."
            className="w-full pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder-slate-400 rounded-xl text-sm focus:outline-hidden focus:ring-2 focus:ring-blue-500/50 transition-all"
          />
        </div>

        {/* Filtre Type de contenu */}
        <div className="w-full md:w-44">
          <select
            value={filters.type_contenu || ''}
            onChange={(e) => handleChange('type_contenu', e.target.value)}
            className="w-full py-2.5 px-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-xl text-sm focus:outline-hidden focus:ring-2 focus:ring-blue-500/50 cursor-pointer"
          >
            <option value="">Tous les types</option>
            {TYPE_CONTENU.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </div>

        {/* Filtre Catégorie */}
        <div className="w-full md:w-52">
          <select
            value={filters.id_categorie || ''}
            onChange={(e) => handleChange('id_categorie', e.target.value)}
            className="w-full py-2.5 px-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-xl text-sm focus:outline-hidden focus:ring-2 focus:ring-blue-500/50 cursor-pointer"
          >
            <option value="">Toutes les catégories</option>
            {categories.map((c) => (
              <option key={c.id_categorie} value={c.id_categorie}>
                {c.nom}{!c.actif ? ' (désactivée)' : ''}
              </option>
            ))}
          </select>
        </div>

        {/* Bouton pour afficher/masquer les filtres avancés */}
        <button
          type="button"
          onClick={() => setShowAdvanced(!showAdvanced)}
          className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl border text-xs font-medium transition-colors cursor-pointer shrink-0 ${
            showAdvanced || hasActiveFilters
              ? 'bg-blue-50 dark:bg-blue-950/60 border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300'
              : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700'
          }`}
        >
          <Filter className="w-3.5 h-3.5" />
          <span>Filtres avancés</span>
          {showAdvanced ? (
            <ChevronUp className="w-3.5 h-3.5" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5" />
          )}
        </button>

        {/* Bouton de réinitialisation */}
        {hasActiveFilters && (
          <button
            type="button"
            onClick={onReset}
            title="Réinitialiser tous les filtres"
            className="p-2.5 text-slate-500 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-xl transition-colors cursor-pointer shrink-0"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        )}
      </form>

      {/* Panneau des filtres avancés (déroulant) */}
      {showAdvanced && (
        <div className="pt-4 border-t border-slate-100 dark:border-slate-800/80 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 animate-fadeIn">
          {/* Mot-clé */}
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
              Mot-clé (tag)
            </label>
            <input
              type="text"
              value={filters.mot_cle || ''}
              onChange={(e) => handleChange('mot_cle', e.target.value)}
              placeholder="Ex : bilan, cérémonie..."
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-xl text-xs focus:ring-1 focus:ring-blue-500 focus:outline-hidden"
            />
          </div>

          {/* Année de production */}
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
              Année de production
            </label>
            <input
              type="text"
              inputMode="numeric"
              maxLength={4}
              value={filters.annee || ''}
              onChange={(e) => {
                const val = e.target.value.replace(/\D/g, '').slice(0, 4);
                handleChange('annee', val);
              }}
              placeholder="Ex : 2024"
              className={`w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border ${
                showAnneeHelp
                  ? 'border-amber-400 dark:border-amber-500 focus:ring-amber-500'
                  : 'border-slate-200 dark:border-slate-700 focus:ring-blue-500'
              } text-slate-900 dark:text-slate-100 rounded-xl text-xs focus:ring-1 focus:outline-hidden transition-colors`}
            />
            {showAnneeHelp && (
              <p className="mt-1 text-[11px] text-amber-600 dark:text-amber-400 font-medium leading-tight">
                Saisissez une année à 4 chiffres, par exemple 2024.
              </p>
            )}
          </div>

          {/* Date début (plage) */}
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
              Date production (début)
            </label>
            <input
              type="date"
              value={filters.date_debut || ''}
              onChange={(e) => handleChange('date_debut', e.target.value)}
              className={`w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border ${
                showDateHelp
                  ? 'border-amber-400 dark:border-amber-500 focus:ring-amber-500'
                  : 'border-slate-200 dark:border-slate-700 focus:ring-blue-500'
              } text-slate-900 dark:text-slate-100 rounded-xl text-xs focus:ring-1 focus:outline-hidden transition-colors`}
            />
            {showDateHelp && (
              <p className="mt-1 text-[11px] text-amber-600 dark:text-amber-400 font-medium leading-tight">
                La date de début doit précéder la date de fin.
              </p>
            )}
          </div>

          {/* Date fin (plage) */}
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
              Date production (fin)
            </label>
            <input
              type="date"
              value={filters.date_fin || ''}
              onChange={(e) => handleChange('date_fin', e.target.value)}
              className={`w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border ${
                showDateHelp
                  ? 'border-amber-400 dark:border-amber-500 focus:ring-amber-500'
                  : 'border-slate-200 dark:border-slate-700 focus:ring-blue-500'
              } text-slate-900 dark:text-slate-100 rounded-xl text-xs focus:ring-1 focus:outline-hidden transition-colors`}
            />
            {showDateHelp && (
              <p className="mt-1 text-[11px] text-amber-600 dark:text-amber-400 font-medium leading-tight">
                La date de début doit précéder la date de fin.
              </p>
            )}
          </div>

          {/* Tri par (V2 : colonnes renommées) */}
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
              Trier par
            </label>
            <select
              value={filters.tri_par || 'date_creation'}
              onChange={(e) => handleChange('tri_par', e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-xl text-xs focus:ring-1 focus:ring-blue-500 focus:outline-hidden cursor-pointer"
            >
              <option value="date_creation">Date de création</option>
              <option value="date_production">Date de production</option>
              <option value="titre">Titre alphabétique</option>
            </select>
          </div>

          {/* Ordre de tri */}
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
              Ordre
            </label>
            <select
              value={filters.ordre || 'DESC'}
              onChange={(e) => handleChange('ordre', e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-xl text-xs focus:ring-1 focus:ring-blue-500 focus:outline-hidden cursor-pointer"
            >
              <option value="DESC">Décroissant (plus récent d'abord)</option>
              <option value="ASC">Croissant (plus ancien d'abord)</option>
            </select>
          </div>
        </div>
      )}
    </div>
  );
};

export default ArchiveFilters;
