import { API_BASE, REQUEST_TIMEOUT_MS, SEARCH_LIMIT } from '../config';
import { ApiError, HttpError, TimeoutError, fetchJson } from '../utils/http';
import { hasPendingSimulation, takeSimulation } from '../utils/devSimulation';

/**
 * Camada de acesso à API da Deezer (contrato API ↔ UI).
 * Documentação: https://developers.deezer.com/api
 *
 * Endpoints usados:
 *   GET /search?q={termo}&index=0&limit=100   → coleção { data: Track[], total, next? }
 *   GET /chart/0/tracks?limit=100             → coleção { data: Track[], total } (top atual da Deezer)
 *   GET /track/{id}                           → item Track (com release_date, bpm, …)
 *
 * Erros: a Deezer pode responder 200 com { error: { type, message, code } }.
 *   code 800 ("no data")  → tratado como vazio (equivalente a 404)
 *   outros códigos        → ApiError
 */

const DEEZER_NO_DATA = 800;

// ---------- Normalização ----------

const asText = (v) => (typeof v === 'string' ? v.trim() : '');
const asNumber = (v) => {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};
const asUrl = (v) => (typeof v === 'string' && /^https?:\/\//i.test(v) ? v : null);

/** Aceita `[]`, `{ data: [] }` ou qualquer outra coisa (→ []). */
export function normalizeCollection(payload) {
  if (Array.isArray(payload)) return payload;
  if (payload && Array.isArray(payload.data)) return payload.data;
  return [];
}

/** Converte um objeto "track" da Deezer no formato usado pela UI. */
export function normalizeTrack(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const id = asNumber(raw.id);
  if (id === null) return null;

  return {
    id,
    title: asText(raw.title_short) || asText(raw.title),           // string
    titleFull: asText(raw.title),
    artist: asText(raw.artist?.name),                                // string
    album: asText(raw.album?.title),                                 // string
    cover: asUrl(raw.album?.cover_big) || asUrl(raw.album?.cover_medium) || asUrl(raw.album?.cover), // imagem/URL (500×500, nítida em ecrãs retina)
    coverBig: asUrl(raw.album?.cover_xl) || asUrl(raw.album?.cover_big) || asUrl(raw.album?.cover_medium),
    duration: asNumber(raw.duration),                                // número (segundos)
    rank: asNumber(raw.rank),                                        // número (popularidade)
    explicit: raw.explicit_lyrics === true,                          // booleano
    preview: asUrl(raw.preview),                                     // URL de áudio (30 s)
    link: asUrl(raw.link),                                           // URL da página na Deezer
    releaseDate: asText(raw.release_date) || null,                   // data (só no endpoint /track/{id})
    bpm: asNumber(raw.bpm) || null,                                  // número (0 = desconhecido)
    trackPosition: asNumber(raw.track_position),
  };
}

/** Lança ApiError se o corpo trouxer { error }. Devolve true se for o "no data" (vazio). */
function checkApiError(payload) {
  const error = payload && typeof payload === 'object' ? payload.error : null;
  if (!error) return false;
  if (Number(error.code) === DEEZER_NO_DATA) return true;
  throw new ApiError(Number(error.code), error.type, error.message);
}

/**
 * Falha simulada (só em dev, ver utils/devSimulation.js).
 * Espera um pouco para se ver o estado "loading" e só consome a simulação se o pedido
 * não tiver sido cancelado entretanto (o StrictMode monta os componentes duas vezes em dev).
 */
async function applyDevSimulation(url, signal) {
  if (!hasPendingSimulation()) return;
  await new Promise((resolve) => setTimeout(resolve, 800));
  if (signal?.aborted) throw new DOMException('Pedido cancelado', 'AbortError');
  const mode = takeSimulation();
  if (mode === 'erro') throw new HttpError(503, 'Service Unavailable (simulado)', url);
  if (mode === 'timeout') throw new TimeoutError(REQUEST_TIMEOUT_MS);
}

// ---------- Endpoints ----------

/**
 * Pesquisa músicas.
 * @returns {Promise<{ items: object[], total: number }>}
 */
export async function searchTracks(query, { signal } = {}) {
  const params = new URLSearchParams({ q: query, index: '0', limit: String(SEARCH_LIMIT) });
  const url = `${API_BASE}/search?${params}`;

  await applyDevSimulation(url, signal);

  return fetchTrackCollection(url, signal);
}

/**
 * Top de músicas do momento na Deezer (mostrado quando a pesquisa está vazia).
 * @returns {Promise<{ items: object[], total: number }>}
 */
export async function getTopTracks({ signal } = {}) {
  const url = `${API_BASE}/chart/0/tracks?limit=${SEARCH_LIMIT}`;
  await applyDevSimulation(url, signal);
  return fetchTrackCollection(url, signal);
}

/** GET de uma coleção de músicas: trata 404/erros, normaliza e remove duplicados. */
async function fetchTrackCollection(url, signal) {
  const { notFound, data } = await fetchJson(url, { signal });
  if (notFound || checkApiError(data)) return { items: [], total: 0 };

  // Normaliza e remove duplicados (a Deezer às vezes repete o mesmo id).
  const seen = new Set();
  const items = [];
  for (const raw of normalizeCollection(data)) {
    const track = normalizeTrack(raw);
    if (track && !seen.has(track.id)) {
      seen.add(track.id);
      items.push(track);
    }
  }

  const total = asNumber(data?.total);
  return { items, total: total ?? items.length };
}

/**
 * Detalhe de uma música.
 * @returns {Promise<object|null>} null quando não existe (404 / code 800)
 */
export async function getTrack(id, { signal } = {}) {
  const url = `${API_BASE}/track/${encodeURIComponent(id)}`;
  const { notFound, data } = await fetchJson(url, { signal });
  if (notFound || checkApiError(data)) return null;
  return normalizeTrack(data);
}
