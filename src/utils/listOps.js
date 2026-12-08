/**
 * Operações sobre a lista no CLIENTE: filtrar → ordenar → paginar.
 * Funções puras (não alteram o array original), usadas dentro de useMemo.
 */

const collator = new Intl.Collator('pt-PT', { sensitivity: 'base', numeric: true });

/** Filtro por conteúdo explícito e duração máxima (em minutos). */
export function filterTracks(items, { explicit = 'all', maxMinutes = '' } = {}) {
  const maxSeconds = maxMinutes === '' ? null : Number(maxMinutes) * 60;

  return items.filter((track) => {
    if (explicit === 'clean' && track.explicit) return false;
    if (explicit === 'explicit' && !track.explicit) return false;
    if (maxSeconds !== null && Number.isFinite(track.duration) && track.duration > maxSeconds) return false;
    return true;
  });
}

const getters = {
  rank: (t) => t.rank,
  duration: (t) => t.duration,
  title: (t) => t.title,
  artist: (t) => t.artist,
};

/** Ordena por um campo (asc/desc). Valores em falta ficam sempre no fim. */
export function sortTracks(items, field = 'rank', order = 'desc') {
  const get = getters[field] ?? getters.rank;
  const dir = order === 'asc' ? 1 : -1;

  return [...items].sort((a, b) => {
    const va = get(a);
    const vb = get(b);
    const aMissing = va === null || va === undefined || va === '';
    const bMissing = vb === null || vb === undefined || vb === '';
    if (aMissing && bMissing) return 0;
    if (aMissing) return 1;
    if (bMissing) return -1;

    const cmp = typeof va === 'number' && typeof vb === 'number' ? va - vb : collator.compare(String(va), String(vb));
    return cmp * dir;
  });
}

/** Paginação: devolve só os itens da página pedida (a página é "presa" ao intervalo válido). */
export function paginate(items, page, pageSize) {
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const current = Math.min(Math.max(1, page), totalPages);
  const start = (current - 1) * pageSize;
  const end = Math.min(start + pageSize, total);

  return {
    pageItems: items.slice(start, end),
    page: current,
    totalPages,
    total,
    from: total === 0 ? 0 : start + 1,
    to: end,
  };
}
