import { QUERY_MAX, QUERY_MIN, MAX_MINUTES_LIMIT } from '../config';

const FORBIDDEN_CHARS = /[<>{}\\]/;

/**
 * Valida o termo de pesquisa.
 * Devolve '' quando é válido ou a mensagem a passar a `setCustomValidity`.
 */
export function validateQuery(raw) {
  const q = (raw ?? '').trim();
  if (q.length === 0) return ''; // vazio é válido: mostra o top da Deezer
  if (q.length < QUERY_MIN) return `Escreve pelo menos ${QUERY_MIN} caracteres.`;
  if (q.length > QUERY_MAX) return `Usa no máximo ${QUERY_MAX} caracteres.`;
  if (FORBIDDEN_CHARS.test(q)) return 'A pesquisa não pode conter os caracteres < > { } \\';
  return '';
}

export const isValidQuery = (raw) => validateQuery(raw) === '';

/**
 * Valida a duração máxima (minutos). Vazio = sem limite.
 * Devolve '' quando é válido ou a mensagem de erro.
 */
export function validateMaxMinutes(raw) {
  if (raw === '' || raw == null) return '';
  const n = Number(raw);
  if (!Number.isFinite(n)) return 'Indica um número.';
  if (n < 1) return 'A duração máxima tem de ser pelo menos 1 minuto.';
  if (n > MAX_MINUTES_LIMIT) return `A duração máxima não pode passar de ${MAX_MINUTES_LIMIT} minutos.`;
  return '';
}

/** Devolve `value` se pertencer à whitelist; caso contrário `fallback`. */
export function oneOf(value, allowed, fallback) {
  return allowed.includes(value) ? value : fallback;
}
