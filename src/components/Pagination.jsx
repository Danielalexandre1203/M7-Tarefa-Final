import { PAGE_SIZES } from '../config';
import { formatNumber } from '../utils/format';

/** Navegação entre páginas + escolha do número de itens por página. */
export default function Pagination({ page, totalPages, from, to, total, pageSize, onPageChange, onPageSizeChange }) {
  const isFirst = page <= 1;
  const isLast = page >= totalPages;

  return (
    <nav className="pagination" aria-label="Paginação dos resultados">
      <div className="field field--inline">
        <label htmlFor="page-size">Por página</label>
        <select id="page-size" value={pageSize} onChange={(e) => onPageSizeChange(Number(e.target.value))}>
          {PAGE_SIZES.map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
      </div>

      <p className="pagination__range">
        {formatNumber(from)}–{formatNumber(to)} de {formatNumber(total)}
      </p>

      <div className="pagination__buttons">
        <button type="button" className="btn btn--ghost" onClick={() => onPageChange(1)} disabled={isFirst} aria-label="Primeira página">
          «
        </button>
        <button type="button" className="btn btn--ghost" onClick={() => onPageChange(page - 1)} disabled={isFirst} aria-label="Página anterior">
          ‹ Anterior
        </button>
        <span className="pagination__current" aria-current="page">
          Página {page} de {totalPages}
        </span>
        <button type="button" className="btn btn--ghost" onClick={() => onPageChange(page + 1)} disabled={isLast} aria-label="Página seguinte">
          Seguinte ›
        </button>
        <button type="button" className="btn btn--ghost" onClick={() => onPageChange(totalPages)} disabled={isLast} aria-label="Última página">
          »
        </button>
      </div>
    </nav>
  );
}
