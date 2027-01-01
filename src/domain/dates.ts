import type { Day, Time } from './types';

export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const two = (n: number) => String(n).padStart(2, '0');
const NBSP = '\u00a0';

export const toDay = (t: Time | Date): Day => { const d = new Date(t); return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`; };
export const fromDay = (d: Day) => { const [y, m, n] = d.split('-').map(Number); return new Date(y, m - 1, n); };
export const addDays = (d: Day, n: number): Day => { const x = fromDay(d); x.setDate(x.getDate() + n); return toDay(x); };

/** 22 Dec, on one line. */
export const shortDay = (d: Day | Time) => { const x = typeof d === 'number' ? new Date(d) : fromDay(d); return x.getDate() + NBSP + MONTHS[x.getMonth()].slice(0, 3); };
/** 22 Dec 2026 */
export const longDay = (d: Day) => { const x = fromDay(d); return `${x.getDate()} ${MONTHS[x.getMonth()].slice(0, 3)} ${x.getFullYear()}`; };
/** 6:40 pm */
export const clockTime = (t: Time) => { const d = new Date(t), h = d.getHours(); return `${h % 12 || 12}:${two(d.getMinutes())} ${h < 12 ? 'am' : 'pm'}`; };

/** 10 min, 2 h, Yesterday or 18 Dec */
export function ago(t: Time, now: Time): string {
  const min = Math.floor((now - t) / 60000);
  if (min < 1) return 'Just now';
  if (min < 60) return min + ' min';
  if (toDay(t) === toDay(now)) return Math.floor(min / 60) + ' h';
  if (addDays(toDay(t), 1) === toDay(now)) return 'Yesterday';
  return shortDay(t);
}

/** Just now, 6:40 pm, or 18 Dec */
export const stamp = (t: Time, now: Time) => (now - t < 60000 && now >= t ? 'Just now' : toDay(t) === toDay(now) ? clockTime(t) : shortDay(t));

export const greeting = (now: Time) => { const h = new Date(now).getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; };

/** December, or December 2025 when it was another year. */
export const monthName = (d: Day, now: Time) => { const x = fromDay(d); return MONTHS[x.getMonth()] + (x.getFullYear() === new Date(now).getFullYear() ? '' : ' ' + x.getFullYear()); };
