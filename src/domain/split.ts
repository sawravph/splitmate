import type { Paise, PersonId, Shares } from './types';

/** Spare paise go one at a time, starting with whoever paid (Brand Book, page 34). */
function shareSpare(shares: Shares, spare: number, order: PersonId[], payer?: PersonId): Shares {
  const queue = payer && order.includes(payer) ? [payer, ...order.filter((p) => p !== payer)] : order;
  for (let i = 0; i < spare; i++) shares[queue[i % queue.length]] += 1;
  return shares;
}

export function splitEqually(total: Paise, who: PersonId[], payer?: PersonId): Shares {
  if (!who.length) return {};
  const low = Math.floor(total / who.length);
  return shareSpare(Object.fromEntries(who.map((p) => [p, low])), total - low * who.length, who, payer);
}

/** Splits by weight: percentages, or old shares when the total changes. */
export function splitByWeight(total: Paise, weights: Record<PersonId, number>, payer?: PersonId): Shares {
  const who = Object.keys(weights).filter((p) => weights[p] > 0);
  const all = who.reduce((a, p) => a + weights[p], 0);
  if (!who.length || all <= 0) return {};
  const shares: Shares = Object.fromEntries(who.map((p) => [p, Math.floor((total * weights[p]) / all + 1e-7)]));
  return shareSpare(shares, total - sum(shares), who, payer);
}

export const sum = (s: Shares) => Object.values(s).reduce((a, x) => a + x, 0);

/** Percentages are kept in hundredths, so 33.33 + 33.33 + 33.34 is exactly 100. */
export function toHundredths(text: string): number {
  const m = text.match(/^(\d*)(?:\.(\d{0,2}))?/);
  return m ? Number(m[1] || '0') * 100 + Number(((m[2] ?? '') + '00').slice(0, 2)) : 0;
}
