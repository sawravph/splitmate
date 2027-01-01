import { SHELVES, type Picture } from './pictures.data';

export { SHELVES };
export type { Picture };
export const BASIC = [
  { name: 'Food', mark: '🍛' }, { name: 'Rent', mark: '🏠' }, { name: 'Utilities', mark: '💡' }, { name: 'Travel', mark: '🚕' }, { name: 'Fun', mark: '🎬' },
];
export const OTHER = { name: 'Other', mark: '🧾' };
const QUICK = ['🛒', '💊', '🎁', '🧹', '🧺', '🐶', '☕', '🏋️', '📚', '🌱', '🔧'];
const every = SHELVES.flatMap((s) => s.pics);

/** Eleven to start with. A picture chosen from the full list takes the last place, so it is always in view. */
export function quickPictures(chosen: string): Picture[] {
  const marks = chosen && !QUICK.includes(chosen) ? [...QUICK.slice(0, 10), chosen] : QUICK;
  return marks.map((m) => every.find((q) => q.mark === m)!);
}

export function findPictures(text: string): Picture[] {
  const words = text.trim().toLowerCase().split(/\s+/);
  return every.filter((q) => words.every((w) => q.words.some((x) => x.startsWith(w))));
}
