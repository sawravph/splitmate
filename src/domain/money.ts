import type { Paise } from './types';

const digits = (whole: boolean) => ({ minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: 2 });

/** The number only, without a sign: 1,950 or 333.34 */
export const dig = (p: Paise) => (Math.abs(p) / 100).toLocaleString('en-IN', digits(p % 100 === 0));
/** ₹1,950 */
export const inr = (p: Paise) => '₹' + dig(p);
/** + when you are owed, − when you owe, nothing at zero. */
export const sign = (p: Paise) => (p > 0 ? '+' : p < 0 ? '−' : '');
/** +₹1,200 */
export const signed = (p: Paise) => sign(p) + inr(p);

/** The colour a balance is shown in. The sign and the words always say it too. */
export const ink = (p: Paise) => (p > 0 ? 'var(--owed)' : p < 0 ? 'var(--owe)' : 'var(--settled)');

/** Highest amount the app accepts: ₹1 crore. Keeps sums exact and layouts readable. */
export const MAX_AMOUNT: Paise = 1_00_00_000 * 100;

/** Reads what was typed. "₹2,000.5" is 200050 paise. Anything unreadable is 0. */
export function toPaise(text: string): Paise {
  const m = text.replace(/[^0-9.]/g, '').match(/^(\d*)(?:\.(\d*))?/);
  if (!m) return 0;
  const frac = ((m[2] ?? '') + '00').slice(0, 2);
  const n = Number(m[1] || '0') * 100 + Number(frac);
  return Number.isSafeInteger(n) ? n : 0;
}

/** Keeps only digits, one dot and two decimals while typing. */
export function cleanAmount(text: string): string {
  const only = text.replace(/[^0-9.]/g, '');
  const dot = only.indexOf('.');
  const whole = (dot < 0 ? only : only.slice(0, dot)).replace(/^0+(?=\d)/, '').slice(0, 8);
  return dot < 0 ? whole : whole + '.' + only.slice(dot + 1).replace(/\./g, '').slice(0, 2);
}

/** The same, with a rupee sign and commas: ₹2,000 */
export function typedRupees(text: string): string {
  const d = cleanAmount(text);
  if (!d) return '';
  const [whole, frac] = d.split('.');
  return '₹' + (whole ? Number(whole).toLocaleString('en-IN') : '') + (frac === undefined ? '' : '.' + frac);
}

/** For filling an input: 650 or 333.34, with no commas. */
export const plain = (p: Paise) => (p % 100 === 0 ? String(p / 100) : (p / 100).toFixed(2));
