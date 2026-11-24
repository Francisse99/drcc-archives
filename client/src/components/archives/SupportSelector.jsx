import { useState, useEffect } from 'react';
import { HardDrive, MapPin, Database, Check, Search } from 'lucide-react';
import { supportService } from '../../services/supportService';
import { formatPlural } from '../../utils/formatPlural';

export const SupportSelector = ({ value = [], onChange, disabled = false }) => {
  const [supports, setSupports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    let isMounted = true;
    const fetchSupports = async () => {
      try {
        const data = await supportService.getAll();
        if (isMounted) setSupports(data);
      } catch {
        // En cas d'erreur
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    fetchSupports();
    return () => {
      isMounted = false;
    };
  }, []);

  const toggleSupport = (idSupport) => {
    if (disabled) return;
    const numericId = parseInt(idSupport, 10);
    if (value.includes(numericId)) {
      onChange(value.filter((id) => id !== numericId));
    } else {
      onChange([...value, numericId]);
    }
  };

  const filteredSupports = supports.filter((s) => {
    const term = search.toLowerCase();
    return (
      s.reference_support.toLowerCase().includes(term) ||
      s.type_support.toLowerCase().includes(term) ||
      s.emplacement.toLowerCase().includes(term)
    );
  });

  if (loading) {
    return (
      <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 text-xs text-slate-500 text-center">
        Chargement des supports physiques...
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Barre de recherche rapide de support */}
      {supports.length > 4 && (
        <div className="relative">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filtrer par référence, type ou emplacement..."
            className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-blue-500"
          />
        </div>
      )}

      {supports.length === 0 ? (
        <div className="p-4 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 text-center text-xs text-slate-400">
          Aucun support physique disponible.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-56 overflow-y-auto p-1">
          {filteredSupports.map((support) => {
            const isSelected = value.includes(support.id_support);

            return (
              <div
                key={support.id_support}
                onClick={() => toggleSupport(support.id_support)}
                className={`p-3 rounded-xl border text-left transition-all select-none ${
                  disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'
                } ${
                  isSelected
                    ? 'border-blue-500 bg-blue-50/70 dark:bg-blue-950/40 dark:border-blue-600 ring-1 ring-blue-500'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <div
                      className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                        isSelected
                          ? 'bg-blue-600 text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      <HardDrive className="w-3.5 h-3.5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                        {support.type_support}
                      </p>
                      <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                        {support.reference_support}
                      </span>
                    </div>
                  </div>

                  <div
                    className={`w-4 h-4 rounded-md flex items-center justify-center shrink-0 transition-colors ${
                      isSelected
                        ? 'bg-blue-600 text-white'
                        : 'border border-slate-300 dark:border-slate-600'
                    }`}
                  >
                    {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                  </div>
                </div>

                <div className="mt-2 text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-2">
                  <span className="flex items-center gap-1 truncate" title={support.emplacement}>
                    <MapPin className="w-3 h-3 text-amber-500 shrink-0" />
                    <span className="truncate">{support.emplacement}</span>
                  </span>
                  {support.capacite && (
                    <span className="flex items-center gap-1 shrink-0">
                      <Database className="w-3 h-3 text-slate-400 shrink-0" />
                      <span>{support.capacite}</span>
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {value.length > 0 && (
        <div className="text-[11px] text-blue-600 dark:text-blue-400 font-medium">
          {formatPlural(value.length, 'support physique sélectionné', 'supports physiques sélectionnés')}
        </div>
      )}
    </div>
  );
};

export default SupportSelector;
