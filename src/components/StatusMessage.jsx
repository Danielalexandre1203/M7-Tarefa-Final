/**
 * Mensagens de estado acessíveis.
 * As duas regiões estão SEMPRE no DOM (os leitores de ecrã só anunciam alterações
 * dentro de regiões aria-live que já existiam):
 *   - role="status" (aria-live="polite")   → loading / empty / success / idle
 *   - role="alert"  (aria-live="assertive") → erro + botão "Tentar de novo"
 */
export default function StatusMessage({ text, error, onRetry }) {
  return (
    <>
      <p className="status" role="status" aria-live="polite" aria-atomic="true">
        {error ? '' : text}
      </p>
      <div className={error ? 'status status--error' : 'visually-hidden'} role="alert" aria-live="assertive">
        {error && (
          <>
            <p>
              <strong>Não foi possível carregar os resultados.</strong> {error}
            </p>
            {onRetry && (
              <button type="button" className="btn btn--primary" onClick={onRetry}>
                Tentar de novo
              </button>
            )}
          </>
        )}
      </div>
    </>
  );
}
