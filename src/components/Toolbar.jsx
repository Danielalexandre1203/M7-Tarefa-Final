import { useEffect, useState } from 'react';
import { EXPLICIT_FILTERS, MAX_MINUTES_LIMIT, SORT_FIELDS, SORT_ORDERS } from '../config';
import { validateMaxMinutes } from '../utils/validation';

/**
 * Filtros (conteúdo explícito, duração máxima) e ordenação (campo + asc/desc).
 * Tudo é aplicado no cliente, sobre os resultados já recebidos.
 */
export default function Toolbar({ prefs, onChange, onReset, disabled }) {
  // Rascunho local da duração: só passa para o App quando é válido.
  const [draftMinutes, setDraftMinutes] = useState(prefs.maxMinutes);
  useEffect(() => setDraftMinutes(prefs.maxMinutes), [prefs.maxMinutes]);

  function handleMinutes(event) {
    const input = event.target;
    const value = input.value;
    setDraftMinutes(value);
    const message = input.validity.badInput ? 'Indica um número válido.' : validateMaxMinutes(value);
    input.setCustomValidity(message);
    if (!message) onChange({ maxMinutes: value });
  }

  const filtersActive = prefs.explicit !== 'all' || prefs.maxMinutes !== '';

  return (
    <fieldset className="toolbar" disabled={disabled}>
      <legend className="visually-hidden">Filtros e ordenação</legend>

      <div className="field">
        <label htmlFor="filter-explicit">Conteúdo</label>
        <select
          id="filter-explicit"
          value={prefs.explicit}
          onChange={(e) => onChange({ explicit: e.target.value })}
        >
          {EXPLICIT_FILTERS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </div>

      <div className="field">
        <label htmlFor="filter-minutes">Duração máx. (min)</label>
        <input
          id="filter-minutes"
          type="number"
          inputMode="decimal"
          min={1}
          max={MAX_MINUTES_LIMIT}
          step={0.5}
          placeholder="sem limite"
          value={draftMinutes}
          onChange={handleMinutes}
          onBlur={(e) => e.target.reportValidity()}
        />
      </div>

      <div className="field">
        <label htmlFor="sort-field">Ordenar por</label>
        <select id="sort-field" value={prefs.sortField} onChange={(e) => onChange({ sortField: e.target.value })}>
          {SORT_FIELDS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </div>

      <div className="field">
        <label htmlFor="sort-order">Ordem</label>
        <select id="sort-order" value={prefs.sortOrder} onChange={(e) => onChange({ sortOrder: e.target.value })}>
          {SORT_ORDERS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </div>

      <button type="button" className="btn btn--ghost toolbar__reset" onClick={onReset} disabled={!filtersActive}>
        Limpar filtros
      </button>
    </fieldset>
  );
}
