import type { Debt, Expense, Group, Paise, Payment, PersonId } from './types';

export interface Book { groups: Group[]; expenses: Expense[]; payments: Payment[] }

export const memberIds = (g: Group) => g.members.map((m) => m.id);

/** Everyone the sums need: members first, then people who left. */
export function peopleIn(g: Group): PersonId[] {
  const now = memberIds(g);
  return [...now, ...g.past.filter((p) => !now.includes(p))];
}

/**
 * Does this payment count yet, for the person looking?
 * A payment you say you made counts for you at once, and shows as waiting.
 * For everyone else it only counts when the receiver says it arrived.
 */
export const counts = (p: Payment, viewer?: PersonId) => p.status === 'settled' || (p.status === 'waiting' && p.from === viewer);

/** Paid minus share, plus and minus payments. Above zero is owed money. Always adds up to zero. */
export function net(book: Book, group: string, viewer?: PersonId): Record<PersonId, Paise> {
  const g = book.groups.find((x) => x.id === group);
  const n: Record<PersonId, Paise> = {};
  if (g) peopleIn(g).forEach((p) => { n[p] = 0; });
  const add = (p: PersonId, x: Paise) => { n[p] = (n[p] ?? 0) + x; };
  for (const x of book.expenses) {
    if (x.group !== group) continue;
    add(x.paidBy, x.amount);
    for (const p of Object.keys(x.shares)) add(p, -x.shares[p]);
  }
  for (const p of book.payments) {
    if (p.group !== group || !counts(p, viewer)) continue;
    add(p.from, p.amount);
    add(p.to, -p.amount);
  }
  return n;
}

/** Who pays whom, with few payments, going through people in group order. */
export function debts(book: Book, group: string, viewer?: PersonId): Debt[] {
  const n = net(book, group, viewer);
  const g = book.groups.find((x) => x.id === group);
  const order = g ? [...peopleIn(g), ...Object.keys(n).filter((p) => !peopleIn(g).includes(p))] : Object.keys(n);
  const up = order.filter((p) => n[p] > 0).map((p) => ({ p, x: n[p] }));
  const down = order.filter((p) => n[p] < 0).map((p) => ({ p, x: -n[p] }));
  const out: Debt[] = [];
  let i = 0, j = 0;
  while (i < down.length && j < up.length) {
    const amount = Math.min(down[i].x, up[j].x);
    if (amount > 0) out.push({ from: down[i].p, to: up[j].p, amount, group });
    down[i].x -= amount;
    up[j].x -= amount;
    if (down[i].x === 0) i++;
    if (up[j].x === 0) j++;
  }
  return out;
}

export const owedBetween = (book: Book, group: string, from: PersonId, to: PersonId, viewer?: PersonId): Paise =>
  debts(book, group, viewer).find((d) => d.from === from && d.to === to)?.amount ?? 0;

/** Payments this person says they made that nobody has checked yet. */
export const waitingFrom = (book: Book, group: string, person: PersonId) =>
  book.payments.filter((p) => p.group === group && p.status === 'waiting' && p.from === person);

/** Payments other people say they made to this person. */
export const claimsTo = (book: Book, person: PersonId, group?: string) =>
  book.payments.filter((p) => p.status === 'waiting' && p.to === person && (!group || p.group === group));

/** What an expense does to one person's balance. */
export const effectOn = (x: Expense, person: PersonId): Paise => (x.paidBy === person ? x.amount : 0) - (x.shares[person] ?? 0);

/**
 * Once everybody in a group is back at zero through payments, the expenses before that point are closed.
 * Changing one would undo money that has really been paid.
 */
export function lockedExpenses(book: Book, group: string): Set<string> {
  const steps = [
    ...book.expenses.filter((x) => x.group === group).map((x) => ({ at: x.at, x, p: null })),
    ...book.payments.filter((p) => p.group === group && p.status === 'settled').map((p) => ({ at: p.at, x: null, p })),
  ].sort((a, b) => a.at - b.at || (a.x ? -1 : 1));
  const n: Record<PersonId, Paise> = {};
  const add = (p: PersonId, v: Paise) => { n[p] = (n[p] ?? 0) + v; };
  const locked = new Set<string>();
  let open: string[] = [];
  for (const s of steps) {
    if (s.x) {
      add(s.x.paidBy, s.x.amount);
      Object.keys(s.x.shares).forEach((p) => add(p, -s.x!.shares[p]));
      open.push(s.x.id);
    } else if (s.p) {
      add(s.p.from, s.p.amount);
      add(s.p.to, -s.p.amount);
      if (Object.values(n).every((v) => v === 0)) { open.forEach((id) => locked.add(id)); open = []; }
    }
  }
  return locked;
}
