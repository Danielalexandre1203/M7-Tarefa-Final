import { useCallback, useMemo } from 'react';
import { useLocalStorage } from './useLocalStorage';
import { STORAGE_KEYS } from '../utils/storage';

/** Só aceita do storage objetos com id numérico (dados guardados podem estar corrompidos). */
function sanitizeFavorites(stored) {
  if (!Array.isArray(stored)) return [];
  return stored.filter((t) => t && typeof t === 'object' && Number.isFinite(t.id));
}

/**
 * Favoritos guardados em localStorage (chave "m7-deezer:favoritos").
 * Guarda a música já normalizada + a data em que foi adicionada (addedAt, ISO 8601).
 */
export function useFavorites() {
  const [favorites, setFavorites] = useLocalStorage(STORAGE_KEYS.favorites, [], sanitizeFavorites);

  const favoriteIds = useMemo(() => new Set(favorites.map((t) => t.id)), [favorites]);

  const isFavorite = useCallback((id) => favoriteIds.has(id), [favoriteIds]);

  const toggleFavorite = useCallback(
    (track) => {
      setFavorites((prev) =>
        prev.some((t) => t.id === track.id)
          ? prev.filter((t) => t.id !== track.id)
          : [{ ...track, addedAt: new Date().toISOString() }, ...prev],
      );
    },
    [setFavorites],
  );

  const clearFavorites = useCallback(() => setFavorites([]), [setFavorites]);

  return { favorites, isFavorite, toggleFavorite, clearFavorites };
}
