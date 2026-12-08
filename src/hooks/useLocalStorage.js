import { useEffect, useState } from 'react';
import { readJSON, writeJSON } from '../utils/storage';

/**
 * useState sincronizado com o localStorage.
 * - lê o valor guardado UMA vez, no arranque (inicialização lazy);
 * - `sanitize` valida/limpa o que vem do storage (nunca confiar em dados guardados);
 * - grava automaticamente sempre que o valor muda.
 */
export function useLocalStorage(key, initialValue, sanitize = (v) => v) {
  const [value, setValue] = useState(() => {
    const stored = readJSON(key, undefined);
    return stored === undefined ? initialValue : sanitize(stored);
  });

  useEffect(() => {
    writeJSON(key, value);
  }, [key, value]);

  return [value, setValue];
}
