import { useEffect, useState } from 'react';

/**
 * Devolve `value` só depois de este ficar `delay` ms sem mudar.
 * Cada nova tecla limpa o temporizador anterior (cleanup do useEffect).
 */
export function useDebounce(value, delay) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debounced;
}
