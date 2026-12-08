/**
 * Configuração central da aplicação.
 * Valores "mágicos" ficam aqui para serem fáceis de encontrar e justificar.
 */

// Em dev os pedidos vão para /api (proxy do Vite → https://api.deezer.com).
// Pode ser trocado com a variável de ambiente VITE_API_BASE (ex.: um backend-proxy).
export const API_BASE = import.meta.env.VITE_API_BASE || '/api';

// Timeout de cada pedido (o enunciado pede 6–10 s).
export const REQUEST_TIMEOUT_MS = 8000;

// Atraso do debounce da caixa de pesquisa.
export const DEBOUNCE_MS = 400;

// Quantos resultados pedimos à API de uma só vez (a paginação é feita no cliente).
export const SEARCH_LIMIT = 100;

// Regras de validação da pesquisa.
export const QUERY_MIN = 2;
export const QUERY_MAX = 60;

// Opções da UI (whitelists — valores restaurados do localStorage são validados contra estas listas).
export const PAGE_SIZES = [5, 10, 20, 50];

export const SORT_FIELDS = [
  { value: 'rank', label: 'Popularidade' },
  { value: 'title', label: 'Título' },
  { value: 'artist', label: 'Artista' },
  { value: 'duration', label: 'Duração' },
];

export const SORT_ORDERS = [
  { value: 'desc', label: 'Descendente' },
  { value: 'asc', label: 'Ascendente' },
];

export const EXPLICIT_FILTERS = [
  { value: 'all', label: 'Todas' },
  { value: 'clean', label: 'Sem conteúdo explícito' },
  { value: 'explicit', label: 'Só explícitas' },
];

export const MAX_MINUTES_LIMIT = 30;
