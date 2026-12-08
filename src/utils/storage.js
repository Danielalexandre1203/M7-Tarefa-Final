/**
 * Acesso seguro ao localStorage.
 * O localStorage pode falhar (modo privado, quota cheia, JSON corrompido),
 * por isso todos os acessos estão protegidos com try/catch.
 */
const PREFIX = 'm7-deezer:';

export const STORAGE_KEYS = {
  favorites: 'favoritos',
  prefs: 'preferencias',
  cache: 'cache',
};

export function readJSON(key, fallback) {
  try {
    const raw = window.localStorage.getItem(PREFIX + key);
    return raw === null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function writeJSON(key, value) {
  try {
    window.localStorage.setItem(PREFIX + key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function removeKey(key) {
  try {
    window.localStorage.removeItem(PREFIX + key);
  } catch {
    /* ignorar */
  }
}
