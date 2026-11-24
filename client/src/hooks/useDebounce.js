import { useState, useEffect } from 'react';

/**
 * Hook pour temporiser la mise à jour d'une valeur (debounce)
 * @param {any} value - La valeur à temporiser
 * @param {number} delay - Le délai en millisecondes (défaut: 300)
 * @returns {any} La valeur temporisée
 */
export function useDebounce(value, delay = 300) {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
}

export default useDebounce;
