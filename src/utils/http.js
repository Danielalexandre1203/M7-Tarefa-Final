import { REQUEST_TIMEOUT_MS } from '../config';

/** Erro HTTP (resposta recebida mas com status fora de 200–299). */
export class HttpError extends Error {
  constructor(status, statusText = '', url = '') {
    super(`HTTP ${status} ${statusText}`.trim());
    this.name = 'HttpError';
    this.status = status;
    this.url = url;
  }
}

/** O pedido excedeu o tempo máximo definido. */
export class TimeoutError extends Error {
  constructor(timeoutMs) {
    super(`O pedido excedeu ${timeoutMs} ms`);
    this.name = 'TimeoutError';
    this.timeoutMs = timeoutMs;
  }
}

/** A API respondeu 200 mas com um objeto de erro no corpo (a Deezer faz isto). */
export class ApiError extends Error {
  constructor(code, type, message) {
    super(message || 'Erro devolvido pela API');
    this.name = 'ApiError';
    this.code = code;
    this.type = type;
  }
}

export const isAbortError = (err) => err?.name === 'AbortError';

/**
 * GET robusto que devolve JSON.
 *
 *  - `signal`: AbortSignal externo (para cancelar o pedido anterior quando chega um novo);
 *  - timeout próprio (AbortController interno + setTimeout);
 *  - verifica `!response.ok` ANTES de chamar `response.json()`;
 *  - 404 não é tratado como erro: devolve `{ notFound: true }` para a UI mostrar "empty".
 *
 * @returns {Promise<{ notFound: boolean, data: any }>}
 */
export async function fetchJson(url, { signal, timeoutMs = REQUEST_TIMEOUT_MS, headers = {} } = {}) {
  const controller = new AbortController();
  let timedOut = false;

  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  // Se o chamador cancelar (signal externo), cancelamos também o pedido interno.
  const forwardAbort = () => controller.abort();
  if (signal) {
    if (signal.aborted) controller.abort();
    else signal.addEventListener('abort', forwardAbort, { once: true });
  }

  try {
    const response = await fetch(url, {
      method: 'GET',
      headers: { Accept: 'application/json', ...headers },
      signal: controller.signal,
    });

    if (response.status === 404) {
      return { notFound: true, data: null };
    }

    if (!response.ok) {
      throw new HttpError(response.status, response.statusText, url);
    }

    const data = await response.json();
    return { notFound: false, data };
  } catch (err) {
    if (timedOut) throw new TimeoutError(timeoutMs);
    throw err;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', forwardAbort);
  }
}

/** Converte qualquer erro numa mensagem compreensível para o utilizador. */
export function humanizeError(err) {
  if (err instanceof TimeoutError) {
    return `A Deezer demorou mais de ${Math.round(err.timeoutMs / 1000)} segundos a responder. Verifica a ligação e tenta de novo.`;
  }
  if (err instanceof HttpError) {
    if (err.status === 429) return 'Foram feitos demasiados pedidos num curto espaço de tempo. Espera uns segundos e tenta de novo.';
    if (err.status >= 500) return `O serviço da Deezer está com problemas neste momento (erro ${err.status}). Tenta de novo daqui a pouco.`;
    return `O pedido foi recusado pelo servidor (erro ${err.status}).`;
  }
  if (err instanceof ApiError) {
    if (err.code === 4) return 'A Deezer limitou temporariamente os pedidos (quota excedida). Espera uns segundos e tenta de novo.';
    return `A Deezer devolveu um erro: ${err.message}.`;
  }
  if (err instanceof SyntaxError) {
    return 'A resposta do servidor não veio no formato esperado (JSON). Tenta de novo.';
  }
  if (err instanceof TypeError) {
    return 'Não foi possível contactar o servidor. Confirma que estás online e que a app foi iniciada com "npm run dev" (proxy do Vite).';
  }
  return 'Ocorreu um erro inesperado. Tenta de novo.';
}
