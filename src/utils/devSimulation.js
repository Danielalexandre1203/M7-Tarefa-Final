/**
 * Simulação de falhas, só em desenvolvimento, para demonstrar o estado de erro e o
 * botão "Tentar de novo" no vídeo de demonstração.
 *
 *   http://localhost:5173/?simular=erro     → a 1.ª pesquisa falha com HTTP 503
 *   http://localhost:5173/?simular=timeout  → a 1.ª pesquisa falha por timeout
 *
 * A falha acontece UMA vez; o "Tentar de novo" seguinte já faz o pedido real.
 * Em produção (npm run build) isto nunca é ativado.
 */
let pending = null;

if (import.meta.env.DEV && typeof window !== 'undefined') {
  const mode = new URLSearchParams(window.location.search).get('simular');
  if (mode === 'erro' || mode === 'timeout') pending = mode;
}

export function takeSimulation() {
  const mode = pending;
  pending = null;
  return mode;
}

/** Há uma falha simulada pendente? (nesse caso a cache é ignorada para a falha acontecer mesmo) */
export const hasPendingSimulation = () => pending !== null;
