import { useState, useEffect, useMemo, useRef } from 'react';
import { Tag, X, Plus, Search } from 'lucide-react';
import { motCleService } from '../../services/motCleService';

/**
 * Composant de sélection multiple de mots-clés existants (V2).
 * Les mots-clés sont sélectionnés exclusivement depuis le référentiel backend (GET /mots-cles).
 * Aucune création libre n'est permise (la création est réservée à l'ADMIN).
 *
 * @param {{ value: number[], onChange: (ids: number[]) => void }} props
 */
export const KeywordInput = ({ value = [], onChange }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [allKeywords, setAllKeywords] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const containerRef = useRef(null);

  // Charger tous les mots-clés existants
  useEffect(() => {
    let isMounted = true;
    const loadKeywords = async () => {
      try {
        const data = await motCleService.getAll();
        if (isMounted) {
          setAllKeywords(data || []);
        }
      } catch {
        // Erreur réseau gérée silencieusement
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    loadKeywords();
    return () => {
      isMounted = false;
    };
  }, []);

  // Fermer la liste déroulante au clic externe
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Map des mots-clés par identifiant
  const keywordsMap = useMemo(() => {
    const map = new Map();
    allKeywords.forEach((k) => {
      map.set(Number(k.id_mot_cle), k);
    });
    return map;
  }, [allKeywords]);

  // Normalisation des identifiants sélectionnés (tableau d'entiers positifs)
  const selectedIds = useMemo(() => {
    return (value || [])
      .map((item) => (typeof item === 'object' && item !== null ? item.id_mot_cle : Number(item)))
      .filter((id) => !isNaN(id) && id > 0);
  }, [value]);

  // Mots-clés filtrés par la recherche locale (exclut ceux déjà sélectionnés)
  const availableFilteredKeywords = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return allKeywords.filter((k) => {
      const isSelected = selectedIds.includes(Number(k.id_mot_cle));
      if (isSelected) return false;
      if (!term) return true;
      return (k.libelle || '').toLowerCase().includes(term);
    });
  }, [allKeywords, selectedIds, searchTerm]);

  const addKeyword = (id) => {
    const numericId = Number(id);
    if (!selectedIds.includes(numericId)) {
      onChange([...selectedIds, numericId]);
    }
    setSearchTerm('');
  };

  const removeKeyword = (idToRemove) => {
    onChange(selectedIds.filter((id) => id !== idToRemove));
  };

  return (
    <div className="space-y-2" ref={containerRef}>
      {/* Zone des tags sélectionnés et champ de filtrage */}
      <div className="min-h-12 flex flex-wrap items-center gap-1.5 p-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-transparent transition-all">
        {selectedIds.map((id) => {
          const kw = keywordsMap.get(id);
          const label = kw?.libelle || `#${id}`;

          return (
            <span
              key={id}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-900"
            >
              <Tag className="w-3 h-3 text-blue-500" />
              <span>{label}</span>
              <button
                type="button"
                onClick={() => removeKeyword(id)}
                className="p-0.5 hover:bg-blue-100 dark:hover:bg-blue-900 rounded-full transition-colors cursor-pointer"
                title="Retirer ce mot-clé"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          );
        })}

        <div className="relative flex-1 min-w-[160px]">
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setIsOpen(true);
            }}
            onFocus={() => setIsOpen(true)}
            placeholder={
              selectedIds.length === 0
                ? 'Rechercher et associer des mots-clés existants...'
                : 'Ajouter un autre mot-clé...'
            }
            className="w-full text-xs text-slate-800 dark:text-slate-200 bg-transparent placeholder-slate-400 focus:outline-hidden py-1 px-1.5"
          />
        </div>
      </div>

      {/* Menu déroulant des suggestions filtrées localement */}
      {isOpen && (
        <div className="relative">
          <div className="absolute top-0 left-0 right-0 max-h-56 overflow-y-auto bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-lg z-30 py-1">
            <div className="px-3 py-1.5 text-[10px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider border-b border-slate-100 dark:border-slate-700/60 flex items-center justify-between">
              <span>Mots-clés disponibles ({availableFilteredKeywords.length})</span>
              {loading && <span>Chargement...</span>}
            </div>

            {loading ? (
              <div className="p-3 text-center text-xs text-slate-400">
                Chargement des mots-clés...
              </div>
            ) : availableFilteredKeywords.length === 0 ? (
              <div className="p-3 text-center text-xs text-slate-400">
                {searchTerm
                  ? `Aucun mot-clé existant ne correspond à "${searchTerm}".`
                  : 'Tous les mots-clés disponibles sont déjà associés.'}
              </div>
            ) : (
              availableFilteredKeywords.slice(0, 25).map((kw) => (
                <button
                  key={kw.id_mot_cle}
                  type="button"
                  onClick={() => addKeyword(kw.id_mot_cle)}
                  className="w-full text-left px-3 py-2 text-xs text-slate-700 dark:text-slate-200 hover:bg-blue-50 dark:hover:bg-blue-950/60 hover:text-blue-600 dark:hover:text-blue-400 flex items-center justify-between transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <Tag className="w-3.5 h-3.5 text-slate-400" />
                    <span className="font-medium">{kw.libelle}</span>
                  </span>
                  <Plus className="w-3.5 h-3.5 text-slate-400 hover:text-blue-500" />
                </button>
              ))
            )}
          </div>
        </div>
      )}

      <p className="text-[11px] text-slate-500 dark:text-slate-400">
        Sélectionnez parmi les mots-clés prédéfinis du référentiel. La création de nouveaux mots-clés est réservée à l'administrateur.
      </p>
    </div>
  );
};

export default KeywordInput;
