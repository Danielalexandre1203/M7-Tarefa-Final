import { useCallback, useEffect, useRef, useState } from 'react';
import { getTopTracks, searchTracks } from '../api/deezer';
import { getCachedSearch, setCachedSearch } from '../utils/cache';
import { humanizeError, isAbortError } from '../utils/http';
import { hasPendingSimulation } from '../utils/devSimulation';

const TOP_KEY = '__top__';

const IDLE = { status: 'idle', items: [], total: 0, query: '', error: null, fetchedAt: null, fromCache: false };

/**
 * Máquina de estados da pesquisa: idle → loading → success | empty | error.
 *
 * - Cada nova pesquisa CANCELA a anterior (AbortController guardado num useRef),
 *   por isso uma resposta antiga nunca substitui uma mais recente.
 * - Se o termo for igual ao último pesquisado, não repete o pedido
 *   (evita o pedido duplicado quando se carrega Enter e o debounce dispara a seguir).
 * - Termo vazio carrega o top da Deezer (GET /chart/0/tracks).
 * - `retry()` força o pedido sem passar pela cache.
 */
export function useTrackSearch() {
  const [state, setState] = useState(IDLE);
  const controllerRef = useRef(null);
  const lastQueryRef = useRef(null); // null = ainda nada pedido

  const search = useCallback(async (rawQuery, { force = false } = {}) => {
    const query = rawQuery.trim();
    if (!force && lastQueryRef.current !== null && query.toLowerCase() === lastQueryRef.current.toLowerCase()) return;

    lastQueryRef.current = query;
    controllerRef.current?.abort();
    controllerRef.current = null;

    if (!force && !hasPendingSimulation()) {
      const cached = getCachedSearch(query || TOP_KEY);
      if (cached) {
        setState({
          status: cached.items.length ? 'success' : 'empty',
          items: cached.items,
          total: cached.total,
          query,
          error: null,
          fetchedAt: new Date(cached.savedAt).toISOString(),
          fromCache: true,
        });
        return;
      }
    }

    const controller = new AbortController();
    controllerRef.current = controller;
    setState((prev) => ({ ...prev, status: 'loading', query, error: null }));

    try {
      // Termo vazio → top atual da Deezer; caso contrário → pesquisa.
      const result = query
        ? await searchTracks(query, { signal: controller.signal })
        : await getTopTracks({ signal: controller.signal });
      if (controller.signal.aborted) return;

      setCachedSearch(query || TOP_KEY, result);
      setState({
        status: result.items.length ? 'success' : 'empty',
        items: result.items,
        total: result.total,
        query,
        error: null,
        fetchedAt: new Date().toISOString(),
        fromCache: false,
      });
    } catch (err) {
      // Pedido cancelado por uma pesquisa mais recente: ignorar em silêncio.
      if (isAbortError(err) || controller.signal.aborted) return;
      setState({ ...IDLE, status: 'error', query, error: humanizeError(err) });
    } finally {
      if (controllerRef.current === controller) controllerRef.current = null;
    }
  }, []);

  const retry = useCallback(() => search(lastQueryRef.current ?? '', { force: true }), [search]);

  const reset = useCallback(() => {
    controllerRef.current?.abort();
    controllerRef.current = null;
    lastQueryRef.current = null;
    setState(IDLE);
  }, []);

  // Ao desmontar: cancela o pedido pendente.
  // (Limpar lastQueryRef permite que o StrictMode, que monta duas vezes em dev, refaça a pesquisa.)
  useEffect(
    () => () => {
      controllerRef.current?.abort();
      lastQueryRef.current = null;
    },
    [],
  );

  return { ...state, search, retry, reset };
}
