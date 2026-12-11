import { useCallback, useEffect, useMemo, useState } from 'react';
import SearchForm from './components/SearchForm';
import ArtistChips from './components/ArtistChips';
import Toolbar from './components/Toolbar';
import StatusMessage from './components/StatusMessage';
import TrackList, { TrackListSkeleton } from './components/TrackList';
import Pagination from './components/Pagination';
import TrackDetailsDialog from './components/TrackDetailsDialog';
import { useDebounce } from './hooks/useDebounce';
import { useLocalStorage } from './hooks/useLocalStorage';
import { useTrackSearch } from './hooks/useTrackSearch';
import { useFavorites } from './hooks/useFavorites';
import { filterTracks, paginate, sortTracks } from './utils/listOps';
import { formatNumber, formatTime } from './utils/format';
import { STORAGE_KEYS } from './utils/storage';
import { isValidQuery, oneOf, validateMaxMinutes } from './utils/validation';
import { DEBOUNCE_MS, EXPLICIT_FILTERS, PAGE_SIZES, QUERY_MAX, SORT_FIELDS, SORT_ORDERS } from './config';

// Na primeira visita a app abre logo com músicas de The Weeknd.
const DEFAULT_PREFS = {
  query: 'The Weeknd',
  explicit: 'all',
  maxMinutes: '',
  sortField: 'rank',
  sortOrder: 'desc',
  pageSize: 10,
  view: 'results',
};

/** Valida as preferências restauradas do localStorage contra as whitelists. */
function sanitizePrefs(stored) {
  const p = stored && typeof stored === 'object' ? stored : {};
  const maxMinutes = p.maxMinutes === '' || p.maxMinutes == null ? '' : String(p.maxMinutes);
  return {
    query: typeof p.query === 'string' ? p.query.slice(0, QUERY_MAX) : '',
    explicit: oneOf(p.explicit, EXPLICIT_FILTERS.map((o) => o.value), DEFAULT_PREFS.explicit),
    maxMinutes: validateMaxMinutes(maxMinutes) === '' ? maxMinutes : '',
    sortField: oneOf(p.sortField, SORT_FIELDS.map((o) => o.value), DEFAULT_PREFS.sortField),
    sortOrder: oneOf(p.sortOrder, SORT_ORDERS.map((o) => o.value), DEFAULT_PREFS.sortOrder),
    pageSize: oneOf(Number(p.pageSize), PAGE_SIZES, DEFAULT_PREFS.pageSize),
    view: oneOf(p.view, ['results', 'favorites'], DEFAULT_PREFS.view),
  };
}

export default function App() {
  // Último termo, filtros, ordenação, page size e separador ficam guardados e são restaurados no load.
  const [prefs, setPrefs] = useLocalStorage(STORAGE_KEYS.prefs, DEFAULT_PREFS, sanitizePrefs);
  const updatePrefs = useCallback((patch) => setPrefs((prev) => ({ ...prev, ...patch })), [setPrefs]);

  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(null);

  const { favorites, isFavorite, toggleFavorite, clearFavorites } = useFavorites();
  const { search, retry, reset, ...result } = useTrackSearch();

  // ---------- Pesquisa com debounce ----------
  const debouncedQuery = useDebounce(prefs.query, DEBOUNCE_MS);

  useEffect(() => {
    const q = debouncedQuery.trim();
    if (q === '') {
      search(''); // pesquisa vazia → top atual da Deezer
      return;
    }
    if (!isValidQuery(q)) {
      reset();
      return;
    }
    search(q);
  }, [debouncedQuery, search, reset]);

  // Enter → pesquisa imediata (o debounce que dispara a seguir é ignorado porque o termo é igual).
  const handleSubmit = useCallback(
    (q) => {
      updatePrefs({ view: 'results' });
      search(q, { force: result.status === 'error' });
    },
    [search, updatePrefs, result.status],
  );

  // Voltar à página 1 sempre que muda o conjunto de dados mostrado.
  useEffect(() => {
    setPage(1);
  }, [result.query, prefs.explicit, prefs.maxMinutes, prefs.sortField, prefs.sortOrder, prefs.pageSize, prefs.view]);

  // ---------- Filtrar → ordenar → paginar (cliente) ----------
  const showingFavorites = prefs.view === 'favorites';
  const source = showingFavorites ? favorites : result.items;

  const filtered = useMemo(
    () => filterTracks(source, { explicit: prefs.explicit, maxMinutes: prefs.maxMinutes }),
    [source, prefs.explicit, prefs.maxMinutes],
  );
  const sorted = useMemo(
    () => sortTracks(filtered, prefs.sortField, prefs.sortOrder),
    [filtered, prefs.sortField, prefs.sortOrder],
  );
  const pageData = useMemo(() => paginate(sorted, page, prefs.pageSize), [sorted, page, prefs.pageSize]);

  // Atalho de artista: pesquisa imediata (sem esperar pelo debounce).
  const pickArtist = useCallback(
    (name) => {
      updatePrefs({ query: name, view: 'results' });
      search(name);
    },
    [search, updatePrefs],
  );

  const resetFilters = useCallback(() => updatePrefs({ explicit: 'all', maxMinutes: '' }), [updatePrefs]);

  const changePage = useCallback((n) => {
    setPage(n);
    document.getElementById('resultados')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  const closeDetails = useCallback(() => setSelected(null), []);

  // ---------- Que mostrar? ----------
  let view; // 'idle' | 'loading' | 'error' | 'empty' | 'filtered-empty' | 'list'
  if (showingFavorites) {
    if (favorites.length === 0) view = 'empty';
    else view = filtered.length === 0 ? 'filtered-empty' : 'list';
  } else if (result.status === 'success') {
    view = filtered.length === 0 ? 'filtered-empty' : 'list';
  } else {
    view = result.status;
  }

  const statusText = buildStatusText({ view, showingFavorites, prefs, result, pageData, filtered, source });

  return (
    <div className="app">
      <header className="header">
        <div className="header__brand">
          <span className="logo" aria-hidden="true">
            ♪
          </span>
          <div>
            <h1>Deezer Explorer</h1>
            <p className="muted">Pesquisa músicas na API pública da Deezer e guarda as tuas favoritas.</p>
          </div>
        </div>
        <SearchForm
          value={prefs.query}
          onChange={(q) => updatePrefs({ query: q })}
          onSubmit={handleSubmit}
          busy={result.status === 'loading'}
        />
        <ArtistChips current={prefs.query} onPick={pickArtist} />
      </header>

      <main className="main" id="resultados">
        <div className="tabs" role="group" aria-label="O que mostrar">
          <button
            type="button"
            className={!showingFavorites ? 'tab is-active' : 'tab'}
            aria-pressed={!showingFavorites}
            onClick={() => updatePrefs({ view: 'results' })}
          >
            {result.query || result.status === 'idle' ? 'Resultados' : 'Top Deezer'}{result.items.length > 0 && ` (${formatNumber(result.items.length)})`}
          </button>
          <button
            type="button"
            className={showingFavorites ? 'tab is-active' : 'tab'}
            aria-pressed={showingFavorites}
            onClick={() => updatePrefs({ view: 'favorites' })}
          >
            <span aria-hidden="true">★</span> Favoritos ({formatNumber(favorites.length)})
          </button>
          {showingFavorites && favorites.length > 0 && (
            <button
              type="button"
              className="btn btn--ghost tabs__clear"
              onClick={() => {
                if (window.confirm('Remover todos os favoritos?')) clearFavorites();
              }}
            >
              Remover todos
            </button>
          )}
        </div>

        <Toolbar prefs={prefs} onChange={updatePrefs} onReset={resetFilters} />

        <StatusMessage
          text={statusText}
          error={!showingFavorites && result.status === 'error' ? result.error : null}
          onRetry={retry}
        />

        {view === 'idle' && (
          <div className="placeholder">
            <p>Escreve pelo menos 2 caracteres para pesquisar, ou apaga a pesquisa para veres o top da Deezer.</p>
          </div>
        )}

        {view === 'loading' && <TrackListSkeleton count={Math.min(prefs.pageSize, 8)} />}

        {view === 'empty' && (
          <div className="placeholder">
            {showingFavorites ? (
              <p>Ainda não tens favoritos. Usa o botão ☆ num resultado para guardar uma música.</p>
            ) : (
              <p>
                Não encontrámos músicas para «{result.query}». Experimenta outro termo ou verifica a ortografia.
              </p>
            )}
          </div>
        )}

        {view === 'filtered-empty' && (
          <div className="placeholder">
            <p>Nenhuma música corresponde aos filtros escolhidos.</p>
            <button type="button" className="btn btn--primary" onClick={resetFilters}>
              Limpar filtros
            </button>
          </div>
        )}

        {view === 'list' && (
          <>
            <TrackList
              tracks={pageData.pageItems}
              isFavorite={isFavorite}
              onToggleFavorite={toggleFavorite}
              onOpenDetails={setSelected}
              label={showingFavorites ? 'Músicas favoritas' : result.query ? `Resultados para ${result.query}` : 'Top Deezer'}
            />
            <Pagination
              page={pageData.page}
              totalPages={pageData.totalPages}
              from={pageData.from}
              to={pageData.to}
              total={pageData.total}
              pageSize={prefs.pageSize}
              onPageChange={changePage}
              onPageSizeChange={(n) => updatePrefs({ pageSize: n })}
            />
          </>
        )}
      </main>

      <footer className="footer muted">
        Dados: <a href="https://developers.deezer.com/api" target="_blank" rel="noopener noreferrer">API pública da Deezer</a>
        {' · '}M7 — Tarefa Final
      </footer>

      <TrackDetailsDialog
        track={selected}
        onClose={closeDetails}
        favorite={selected ? isFavorite(selected.id) : false}
        onToggleFavorite={toggleFavorite}
      />
    </div>
  );
}

/** Texto anunciado na região aria-live (polite). */
function buildStatusText({ view, showingFavorites, prefs, result, pageData, filtered, source }) {
  switch (view) {
    case 'idle':
      return 'À espera de um termo de pesquisa válido.';
    case 'loading':
      return result.query ? `A pesquisar «${result.query}»…` : 'A carregar o top da Deezer…';
    case 'empty':
      if (showingFavorites) return 'Sem favoritos guardados.';
      return result.query ? `Sem resultados para «${result.query}».` : 'O top da Deezer está vazio neste momento.';
    case 'filtered-empty':
      return `0 de ${formatNumber(source.length)} músicas correspondem aos filtros.`;
    case 'list': {
      const range = `A mostrar ${pageData.from}–${pageData.to} de ${formatNumber(filtered.length)}`;
      const filteredNote = filtered.length !== source.length ? ` (filtradas de ${formatNumber(source.length)})` : '';
      if (showingFavorites) return `${range} favoritos${filteredNote}.`;
      const when = result.fetchedAt ? ` · obtido às ${formatTime(result.fetchedAt)}${result.fromCache ? ' (cache)' : ''}` : '';
      if (!result.query) return `${range} músicas${filteredNote} do top da Deezer${when}.`;
      return `${range} músicas${filteredNote} para «${result.query}» · ${formatNumber(result.total)} na Deezer${when}.`;
    }
    default:
      return '';
  }
}
