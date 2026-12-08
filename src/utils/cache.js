import { readJSON, writeJSON, STORAGE_KEYS } from './storage';

/**
 * Cache leve de pesquisas em localStorage.
 * Guarda as últimas MAX_ENTRIES pesquisas durante TTL_MS, para não repetir pedidos
 * à Deezer quando o utilizador volta a um termo recente (e para poupar a quota da API).
 */
const TTL_MS = 10 * 60 * 1000; // 10 minutos
const MAX_ENTRIES = 8;

const keyOf = (query) => query.trim().toLowerCase();

export function getCachedSearch(query) {
  const all = readJSON(STORAGE_KEYS.cache, {});
  const entry = all?.[keyOf(query)];
  if (!entry || typeof entry.savedAt !== 'number') return null;
  if (Date.now() - entry.savedAt > TTL_MS) return null;
  if (!entry.value || !Array.isArray(entry.value.items)) return null;
  return { ...entry.value, savedAt: entry.savedAt };
}

export function setCachedSearch(query, value) {
  const all = readJSON(STORAGE_KEYS.cache, {});
  const safe = all && typeof all === 'object' ? all : {};
  safe[keyOf(query)] = { savedAt: Date.now(), value };

  // Remove as entradas mais antigas quando passamos o limite.
  const trimmed = Object.entries(safe)
    .sort(([, a], [, b]) => b.savedAt - a.savedAt)
    .slice(0, MAX_ENTRIES);

  writeJSON(STORAGE_KEYS.cache, Object.fromEntries(trimmed));
}
