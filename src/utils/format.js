/**
 * Formatação dos diferentes tipos de dados vindos da API.
 * Tudo o que falta ou é inválido aparece como "—".
 */
export const FALLBACK = '—';

const LOCALE = 'pt-PT';

const numberFmt = new Intl.NumberFormat(LOCALE);
const dateFmt = new Intl.DateTimeFormat(LOCALE, { dateStyle: 'long' });
const dateTimeFmt = new Intl.DateTimeFormat(LOCALE, { dateStyle: 'short', timeStyle: 'short' });
const timeFmt = new Intl.DateTimeFormat(LOCALE, { hour: '2-digit', minute: '2-digit', second: '2-digit' });

/** String: devolve o texto limpo ou "—". */
export function formatText(value) {
  return typeof value === 'string' && value.trim() !== '' ? value.trim() : FALLBACK;
}

/** Número: separadores de milhar à portuguesa (ex.: 987 654). */
export function formatNumber(value) {
  return Number.isFinite(value) ? value.toLocaleString(LOCALE) : FALLBACK;
}

/** Duração em segundos → "m:ss" (ex.: 200 → "3:20"). */
export function formatDuration(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return FALLBACK;
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

/** Duração legível por leitores de ecrã (ex.: "3 minutos e 20 segundos"). */
export function describeDuration(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return 'duração desconhecida';
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m} ${m === 1 ? 'minuto' : 'minutos'} e ${s} ${s === 1 ? 'segundo' : 'segundos'}`;
}

/**
 * Converte "AAAA-MM-DD" ou um ISO completo em Date.
 * As datas sem hora são criadas na hora local para não "recuarem" um dia por causa do fuso.
 */
export function parseDate(value) {
  if (!value || typeof value !== 'string' || value.startsWith('0000')) return null;
  const onlyDate = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  const date = onlyDate
    ? new Date(Number(onlyDate[1]), Number(onlyDate[2]) - 1, Number(onlyDate[3]))
    : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Data: "29 de novembro de 2019". */
export function formatDate(value) {
  const date = parseDate(value);
  return date ? dateFmt.format(date) : FALLBACK;
}

/** Data e hora: "08/12/2026, 20:15". */
export function formatDateTime(value) {
  const date = parseDate(value);
  return date ? dateTimeFmt.format(date) : FALLBACK;
}

/** Só a hora: "20:15:03". */
export function formatTime(value) {
  const date = parseDate(value);
  return date ? timeFmt.format(date) : FALLBACK;
}
