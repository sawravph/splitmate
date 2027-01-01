/** Reads the data and turns it into the words and numbers the screens show. */
import { MONTHS, fromDay, monthName, shortDay, toDay } from '../domain/dates';
import { counts, debts, effectOn, memberIds, net, peopleIn, waitingFrom } from '../domain/ledger';
import { ink, inr, signed } from '../domain/money';
import { BASIC, OTHER } from '../domain/pictures';
import type { Debt, Expense, Group, LogEvent, Paise, Payment, Person, PersonId } from '../domain/types';
import { METHOD, countWord, list, upper } from '../domain/words';
import { now } from './clock';
import type { World } from './seed';

export const total = (a: Paise[]) => a.reduce((x, y) => x + y, 0);
/** "You", or the friend's name. */
export const who = (w: World, p: PersonId) => (p === w.me ? 'You' : w.people[p]?.name ?? 'Someone');
export const low = (w: World, p: PersonId) => (p === w.me ? 'you' : who(w, p));
export const person = (w: World, p: PersonId): Person => w.people[p] ?? { id: p, name: 'Someone', pronoun: 'they', face: 'c00', upi: null };

export const myGroups = (w: World) => w.groups.filter((g) => memberIds(g).includes(w.me));
export const findGroup = (w: World, id: string | undefined) => w.groups.find((g) => g.id === id);
/** Groups the person has ever been in. Old ones still matter for open balances and history. */
export const seenGroups = (w: World) => w.groups.filter((g) => peopleIn(g).includes(w.me));
/** The person using the app first, then everyone else. */
export const inOrder = (w: World, g: Group) => { const m = memberIds(g); return m.includes(w.me) ? [w.me, ...m.filter((p) => p !== w.me)] : m; };
export const names = (w: World, g: Group) => inOrder(w, g).map((p) => who(w, p)).join(', ');

export interface Stand { x: Paise; wait: Paise; word: string; ink: string; amount: string }
export function stand(w: World, g: string): Stand {
  const x = net(w, g, w.me)[w.me] ?? 0, wait = total(waitingFrom(w, g, w.me).map((p) => p.amount));
  return {
    x, wait, word: x > 0 ? 'You are owed' : x < 0 ? 'You owe' : wait ? 'Waiting' : 'Settled',
    ink: x === 0 && wait ? 'var(--pending)' : ink(x), amount: x === 0 && wait ? inr(wait) : signed(x),
  };
}
export const myDebts = (w: World, g?: string): Debt[] => (g ? [g] : seenGroups(w).map((x) => x.id)).flatMap((id) => debts(w, id, w.me)).filter((d) => d.from === w.me || d.to === w.me);
/** One or two names, then a count. */
export const crowd = (w: World, people: PersonId[]) => { const n = [...new Set(people)].map((p) => who(w, p)); return n.length > 2 ? n.length + ' friends' : list(n); };

export const mark = (w: World, x: Pick<Expense, 'group' | 'category'>) => findGroup(w, x.group)?.categories.find((c) => c.name === x.category)?.mark ?? BASIC.find((c) => c.name === x.category)?.mark ?? OTHER.mark;
export const payer = (w: World, x: Expense) => `${low(w, x.paidBy)} paid ${inr(x.amount)}`;
/** An expense in a group that is completely settled shows as settled. */
export const isSettled = (w: World, g: string) => {
  const ps = w.payments.filter((p) => p.group === g);
  return ps.some((p) => counts(p, w.me)) && Object.values(net(w, g)).every((v) => v === 0);
};
export const byDate = (a: Expense, b: Expense) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.at - a.at);
export const expensesIn = (w: World, g: string) => w.expenses.filter((x) => x.group === g).sort(byDate);
export const myExpenses = (w: World) => { const mine = new Set(myGroups(w).map((g) => g.id)); return w.expenses.filter((x) => mine.has(x.group)).sort(byDate); };
export const effect = (w: World, x: Expense) => { const v = effectOn(x, w.me); return { v, text: signed(v), ink: ink(v) }; };

/** You paid ₹2,000 of ₹3,200. Your share is ₹800. */
export function story(w: World, g: string): string {
  const ex = w.expenses.filter((x) => x.group === g), ps = w.payments.filter((p) => p.group === g && counts(p, w.me));
  const share = total(ex.map((x) => x.shares[w.me] ?? 0)), got = total(ps.filter((p) => p.to === w.me).map((p) => p.amount)), gave = total(ps.filter((p) => p.from === w.me).map((p) => p.amount));
  const one = ex.length === 1 && ex[0].paidBy !== w.me ? ex[0] : null, n = one ? Object.keys(one.shares).length : 0;
  return (one ? `${who(w, one.paidBy)} paid ${inr(one.amount)}${n > 1 ? ' for ' + countWord(n).toLowerCase() : ''}` : `You paid ${inr(total(ex.filter((x) => x.paidBy === w.me).map((x) => x.amount)))} of ${inr(total(ex.map((x) => x.amount)))}`)
    + `. Your share is ${inr(share)}.` + (got ? ` ${inr(got)} has come back to you.` : '') + (gave ? ` You’ve paid back ${inr(gave)}.` : '');
}
export const lastPayment = (w: World, g: string): Payment | undefined => w.payments.filter((p) => p.group === g && p.status === 'settled').sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.at - a.at))[0];

/* ---------- Activity ---------- */

export interface EventView { id: string; face: PersonId; title: string; sub: string; from?: Paise; to?: Paise; link?: string; kind: 'exp' | 'edit' | 'pay' | 'group'; at: number; search: string }
export function eventView(w: World, e: LogEvent, inGroup: boolean): EventView {
  const g = findGroup(w, e.group), name = g?.name ?? 'the group', by = who(w, e.by), other = e.other ? low(w, e.other) : '';
  const x = e.expense ? w.expenses.find((q) => q.id === e.expense) : undefined;
  const link = x ? '/expense/' + x.id : undefined;
  const place = inGroup ? '' : ' in ' + name;
  const v = (kind: EventView['kind'], title: string, sub: string, more: Partial<EventView> = {}): EventView => ({ id: e.id, face: e.by, title, sub, kind, at: e.at, link, search: [title, sub, name, w.people[e.by]?.name].join(' ').toLowerCase(), ...more });
  const pay = e.payment ? w.payments.find((p) => p.id === e.payment) : undefined;
  const money = inr(e.amount ?? 0), how = METHOD[e.method ?? 'UPI'];
  switch (e.kind) {
    case 'added': return v('exp', `${by} added ${e.title}`, inGroup && x ? `${money}, split ${Object.keys(x.shares).length} ways` : `${money} in ${name}`);
    case 'edited': {
      const moved = e.from !== e.to, share = e.shareNow?.[w.me];
      return v('edit', `${by} edited ${e.title}`, e.by !== w.me && share !== undefined && share !== e.shareWas?.[w.me] ? `Your share is now ${inr(share)}` : e.detail ?? 'The details changed', moved ? { from: e.from, to: e.to } : {});
    }
    case 'deleted': return v('edit', `${by} deleted ${e.title}`, `${money}${place}${e.detail ? ', ' + e.detail : ''}`);
    case 'paid': {
      const title = `${by} paid ${other} ${money}`;
      if (pay && e.by === w.me && pay.status === 'waiting') return v('pay', title, `Waiting for ${other} to check it arrived`);
      if (pay && e.other === w.me && pay.status === 'waiting') return v('pay', title, `${upper(how.by)}. Check that it arrived`, { link: '/arrived/' + pay.id });
      if (e.detail === 'settled') return v('pay', title, inGroup ? `${upper(how.by)}, and everyone’s settled` : `${name} is settled`, { link: inGroup ? undefined : '/g/' + e.group });
      return v('pay', title, upper(how.by) + (e.left && e.left > 0 ? `, ${inr(e.left)} still open` : '') + place);
    }
    case 'arrived': return e.by === w.me ? v('pay', `${who(w, e.other!)} paid you ${money}`, `${upper(how.by)}, and you said it arrived`, { face: e.other }) : v('pay', `${by} got the ${money} from ${other}`, `${upper(how.by)}${place}`);
    case 'notArrived': return e.by === w.me ? v('pay', `You haven’t received ${who(w, e.other!)}’s ${money}`, 'It’s still open') : v('pay', `${by} hasn’t received ${e.other === w.me ? 'your' : who(w, e.other!) + '’s'} ${money}`, 'It’s still open');
    case 'created': return v('group', `${by} created ${name}`, e.detail || 'A new group');
    case 'joined': {
      const p = e.people ?? [e.by], order = p.includes(w.me) ? [w.me, ...p.filter((q) => q !== w.me)] : p, owner = g?.owner;
      return v('group', `${list(order.map((q) => who(w, q)))} joined`, e.count ? `All ${countWord(e.count).toLowerCase()} of you are in` : owner === w.me ? 'With your invite link' : p.includes(w.me) ? `${who(w, owner!)} invited you` : `With ${who(w, owner!)}’s invite link`);
    }
    case 'left': return v('group', `${by} left`, 'Past expenses stay as they are');
    case 'removed': return v('group', `${by} removed ${other}`, 'Past expenses stay as they are');
    case 'owner': return v('group', `${by} made ${other} the owner`, `${who(w, e.other!)} can now edit ${name} and remove members`);
    case 'groupEdited': return v('group', `${by} edited the group`, e.detail ?? '');
  }
}
/** Today, Earlier in December, November, or December 2025. */
export function timeHeading(t: number): string {
  const n = now(), d = toDay(t), today = toDay(n);
  if (d === today) return 'Today';
  return d.slice(0, 7) === today.slice(0, 7) ? 'Earlier in ' + MONTHS[fromDay(d).getMonth()] : monthName(d, n);
}
export function grouped<T>(items: T[], key: (x: T) => string): [string, T[]][] {
  const m = new Map<string, T[]>();
  for (const x of items) { const k = key(x); m.set(k, [...(m.get(k) ?? []), x]); }
  return [...m];
}
export const dayAndPayer = (w: World, x: Expense) => `${shortDay(x.date)}, ${payer(w, x)}`;

/** Friends: everyone who shares, or shared, a group with you. */
export const friends = (w: World): PersonId[] => [...new Set(seenGroups(w).flatMap(peopleIn))].filter((p) => p !== w.me);
/** The line under a friend's name in a chat. */
export function tie(w: World, p: PersonId, full = false): string {
  const shared = seenGroups(w).filter((g) => peopleIn(g).includes(p)), owned = full && shared.find((g) => g.owner === p);
  return owned ? 'Owns ' + owned.name : shared[0]?.name ?? '';
}
