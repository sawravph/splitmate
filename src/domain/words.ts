import type { Method, Person, Pronoun } from './types';

/** You, Nikhil and Meera */
export const list = (a: string[]) => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]);
export const upper = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const WORDS: Record<Pronoun, { sub: string; obj: string; poss: string; has: string; s: string }> = {
  he: { sub: 'he', obj: 'him', poss: 'his', has: 'has', s: 's' },
  she: { sub: 'she', obj: 'her', poss: 'her', has: 'has', s: 's' },
  they: { sub: 'they', obj: 'them', poss: 'their', has: 'have', s: '' },
};
export const words = (p: Pick<Person, 'pronoun'> | undefined) => WORDS[p?.pronoun ?? 'they'];

export const METHOD: Record<Method, { name: string; low: string; by: string }> = {
  UPI: { name: 'UPI', low: 'UPI', by: 'by UPI' },
  Cash: { name: 'Cash', low: 'cash', by: 'in cash' },
  Bank: { name: 'Bank transfer', low: 'bank transfer', by: 'by bank transfer' },
};
const COUNT = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];
export const countWord = (n: number) => COUNT[n] ?? String(n);
export const plural = (n: number, one: string, many = one + 's') => `${n} ${n === 1 ? one : many}`;
