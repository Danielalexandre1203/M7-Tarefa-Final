import { useRef, useState } from 'react';
import { DEBOUNCE_MS, QUERY_MAX, QUERY_MIN } from '../config';
import { validateQuery } from '../utils/validation';

/**
 * Caixa de pesquisa.
 * - Escrever → o App pesquisa com debounce (~400 ms).
 * - Enter (submit) → valida com reportValidity() e pesquisa imediatamente.
 * Validação: HTML5 (required, minLength, maxLength) + setCustomValidity com mensagens em pt-PT.
 */
export default function SearchForm({ value, onChange, onSubmit, busy }) {
  const inputRef = useRef(null);
  const [touched, setTouched] = useState(false);
  const message = validateQuery(value);
  const showError = touched && value.trim() !== '' && message !== '';

  function handleChange(event) {
    const next = event.target.value;
    event.target.setCustomValidity(validateQuery(next));
    setTouched(true);
    onChange(next);
  }

  function handleSubmit(event) {
    event.preventDefault();
    const input = inputRef.current;
    input.setCustomValidity(validateQuery(input.value));
    setTouched(true);
    if (!event.currentTarget.reportValidity()) return;
    onSubmit(input.value);
  }

  function handleClear() {
    inputRef.current.setCustomValidity('');
    setTouched(false);
    onChange('');
    inputRef.current.focus();
  }

  return (
    <form className="search" role="search" onSubmit={handleSubmit} noValidate>
      <label htmlFor="search-input" className="search__label">
        Pesquisar música, artista ou álbum
      </label>
      <div className="search__row">
        <input
          ref={inputRef}
          id="search-input"
          name="q"
          type="text"
          enterKeyHint="search"
          className="search__input"
          placeholder="ex.: Amália, Daft Punk, Billie Eilish…"
          value={value}
          onChange={handleChange}
          required
          minLength={QUERY_MIN}
          maxLength={QUERY_MAX}
          autoComplete="off"
          spellCheck="false"
          aria-invalid={showError}
          aria-describedby="search-hint"
        />
        {value && (
          <button type="button" className="btn btn--ghost" onClick={handleClear} aria-label="Limpar pesquisa">
            ✕
          </button>
        )}
        <button type="submit" className="btn btn--primary" aria-busy={busy}>
          Pesquisar
        </button>
      </div>
      <p id="search-hint" className={showError ? 'search__hint search__hint--error' : 'search__hint'}>
        {showError
          ? message
          : `Pesquisa automática ${DEBOUNCE_MS} ms depois de parares de escrever · Enter pesquisa de imediato · Vazio mostra o top da Deezer.`}
      </p>
    </form>
  );
}
