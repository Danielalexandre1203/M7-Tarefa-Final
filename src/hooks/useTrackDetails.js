import { useCallback, useEffect, useState } from 'react';
import { getTrack } from '../api/deezer';
import { humanizeError, isAbortError } from '../utils/http';

/**
 * Carrega o detalhe de uma música (GET /track/{id}) quando `id` muda.
 * Mudar de música ou fechar o detalhe cancela o pedido em curso.
 */
export function useTrackDetails(id) {
  const [state, setState] = useState({ status: 'idle', track: null, error: null });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (id == null) {
      setState({ status: 'idle', track: null, error: null });
      return undefined;
    }

    const controller = new AbortController();
    setState({ status: 'loading', track: null, error: null });

    getTrack(id, { signal: controller.signal })
      .then((track) => {
        if (controller.signal.aborted) return;
        setState(track ? { status: 'success', track, error: null } : { status: 'empty', track: null, error: null });
      })
      .catch((err) => {
        if (isAbortError(err) || controller.signal.aborted) return;
        setState({ status: 'error', track: null, error: humanizeError(err) });
      });

    return () => controller.abort();
  }, [id, attempt]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);

  return { ...state, retry };
}
