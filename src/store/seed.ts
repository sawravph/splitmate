import type { Expense, Group, LogEvent, Message, Notice, Payment, Person, PersonId, Thread } from '../domain/types';
import { splitEqually } from '../domain/split';
import { toDay } from '../domain/dates';

export interface Settings { expenses: boolean; edits: boolean; payments: boolean; nudges: boolean; invites: boolean }
export interface World {
  me: PersonId;
  people: Record<PersonId, Person>;
  groups: Group[];
  expenses: Expense[];
  payments: Payment[];
  log: LogEvent[];
  notices: Notice[];
  threads: Thread[];
  settings: Settings;
  /** group:person → when the last nudge or request went out. */
  nudged: Record<string, number>;
  /** Groups whose notifications are turned off. */
  quiet: Record<string, boolean>;
  /** People who were asked to add their UPI ID. */
  asked: Record<PersonId, number>;
}

const DAY = 86400000;
const at = (month: number, day: number, h: number, m = 0) => new Date(2026, month - 1, day, h, m).getTime();
const rs = (n: number) => n * 100;

const person = (id: string, name: string, pronoun: Person['pronoun'], more: Partial<Person> = {}): Person => ({ id, name, pronoun, face: id, upi: id + '@examplebank', ...more });

export const FRIENDS: Person[] = [
  person('nikhil', 'Nikhil', 'he'), person('meera', 'Meera', 'she'), person('farhan', 'Farhan', 'he'), person('isha', 'Isha', 'she'),
  person('kabir', 'Kabir', 'he'), person('rohan', 'Rohan', 'he'), person('tara', 'Tara', 'she'), person('dev', 'Dev', 'he'),
];
const everyone = (me: Person) => Object.fromEntries([me, ...FRIENDS].map((p) => [p.id, { ...p }]));
export const ALL_ON: Settings = { expenses: true, edits: true, payments: true, nudges: true, invites: true };
export const threadId = (a: PersonId, b: PersonId) => [a, b].sort().join('+');

function expense(x: Partial<Expense> & Pick<Expense, 'id' | 'group' | 'title' | 'category' | 'amount' | 'paidBy' | 'at'>, who: PersonId[]): Expense {
  return { note: '', split: 'Equally', typed: null, addedBy: x.paidBy, edit: null, date: toDay(x.at), shares: splitEqually(x.amount, who, x.paidBy), ...x };
}

const goa = (now: number, members: Group['members']): Group => ({
  id: 'goa', name: 'Goa trip', about: '', photo: 'beach', kind: 'Trip', owner: 'isha', members, past: [], invited: [], created: at(12, 12, 10), code: 'goa-trip-9p4x', linkEnds: now + 7 * DAY, categories: [],
});

/** Arun's account, exactly as the design tells the story on 22 December 2026. */
export function sampleWorld(now: number): World {
  const flat = ['arun', 'nikhil', 'meera', 'farhan'], movie = ['arun', 'meera', 'rohan', 'tara', 'dev'], trip = ['arun', 'isha', 'kabir'];
  const paid = (from: string, day: number, method: Payment['method']): Payment => ({ id: 'pay-' + from, group: 'movie', from, to: 'arun', amount: rs(300), method, date: toDay(at(11, day, 18)), at: at(11, day, 18), status: 'settled', owed: rs(300) });
  const paidLog = (from: string, day: number, method: Payment['method'], detail?: string): LogEvent => ({ id: 'log-pay-' + from, group: 'movie', kind: 'paid', by: from, other: 'arun', at: at(11, day, 18), amount: rs(300), method, payment: 'pay-' + from, detail });
  const thread = (id: PersonId, messages: [PersonId, number, string][], unread = 0): Thread => ({
    id: threadId('arun', id), people: ['arun', id],
    messages: messages.map(([from, time, text], i): Message => ({ id: id + i, from, at: time, text })),
    seen: { arun: unread ? messages[messages.length - 1][1] - 1 : now, [id]: now },
  });
  return {
    me: 'arun',
    people: everyone(person('arun', 'Arun', 'he', { email: 'arun@example.com', phone: '98765 43210' })),
    groups: [
      { id: 'flat', name: 'Flat 4B', about: 'Rent, food and bills', photo: 'room', kind: 'Home', owner: 'arun', members: [{ id: 'arun', joined: at(12, 8, 9) }, { id: 'nikhil', joined: at(12, 8, 10) }, { id: 'meera', joined: at(12, 8, 11) }, { id: 'farhan', joined: at(12, 9, 9) }], past: [], invited: [], created: at(12, 8, 9), code: 'flat-4b-7k2m', linkEnds: now + 7 * DAY, categories: [] },
      goa(now, [{ id: 'arun', joined: at(12, 12, 12) }, { id: 'isha', joined: at(12, 12, 10) }, { id: 'kabir', joined: at(12, 12, 12) }]),
      { id: 'movie', name: 'Movie nights', about: 'Tickets and snacks', photo: 'cinema', owner: 'dev', members: [{ id: 'arun', joined: at(11, 20, 11) }, { id: 'meera', joined: at(11, 20, 11) }, { id: 'rohan', joined: at(11, 20, 11) }, { id: 'tara', joined: at(11, 21, 11) }, { id: 'dev', joined: at(11, 20, 9) }], past: [], invited: [], created: at(11, 20, 9), code: 'movie-nights-3h8t', linkEnds: now + 7 * DAY, categories: [] },
    ],
    expenses: [
      expense({ id: 'groceries', group: 'flat', title: 'Groceries', category: 'Food', amount: rs(2000), paidBy: 'arun', at: at(12, 22, 18, 40) }, flat),
      expense({ id: 'electricity', group: 'flat', title: 'Electricity', category: 'Utilities', amount: rs(1200), paidBy: 'meera', at: at(12, 18, 19, 50) }, flat),
      expense({ id: 'cab', group: 'goa', title: 'Airport cab', category: 'Travel', amount: rs(1950), paidBy: 'isha', at: at(12, 14, 21), edit: { by: 'isha', at: at(12, 22, 16, 15), was: rs(1800), wasShares: splitEqually(rs(1800), trip, 'isha') } }, trip),
      expense({ id: 'film', group: 'movie', title: 'Film tickets', category: 'Fun', amount: rs(1500), paidBy: 'arun', at: at(11, 24, 20) }, movie),
    ],
    payments: [
      { id: 'farhan-400', group: 'flat', from: 'farhan', to: 'arun', amount: rs(400), method: 'UPI', date: toDay(at(12, 22, 18, 50)), at: at(12, 22, 18, 50), status: 'waiting', owed: rs(400), reminded: true },
      paid('meera', 28, 'UPI'), paid('rohan', 27, 'Cash'), { ...paid('tara', 27, 'UPI'), at: at(11, 27, 17) }, paid('dev', 26, 'UPI'),
    ],
    log: [
      { id: 'l1', group: 'flat', kind: 'added', by: 'arun', at: at(12, 22, 18, 40), title: 'Groceries', expense: 'groceries', amount: rs(2000) },
      { id: 'l2', group: 'goa', kind: 'edited', by: 'isha', at: at(12, 22, 16, 15), title: 'Airport cab', expense: 'cab', from: rs(1800), to: rs(1950), shareWas: splitEqually(rs(1800), trip, 'isha'), shareNow: splitEqually(rs(1950), trip, 'isha') },
      { id: 'l3', group: 'flat', kind: 'added', by: 'meera', at: at(12, 18, 19, 50), title: 'Electricity', expense: 'electricity', amount: rs(1200) },
      { id: 'l4', group: 'goa', kind: 'added', by: 'isha', at: at(12, 14, 21), title: 'Airport cab', expense: 'cab', amount: rs(1800) },
      { id: 'l5', group: 'goa', kind: 'deleted', by: 'arun', at: at(12, 14, 20), title: 'Snacks', amount: rs(240), detail: 'added twice' },
      { id: 'l6', group: 'goa', kind: 'joined', by: 'arun', people: ['arun', 'kabir'], at: at(12, 12, 12) },
      { id: 'l7', group: 'flat', kind: 'joined', by: 'farhan', people: ['farhan'], at: at(12, 9, 9), count: 4 },
      { id: 'l8', group: 'flat', kind: 'joined', by: 'nikhil', people: ['nikhil', 'meera'], at: at(12, 8, 11) },
      { id: 'l9', group: 'flat', kind: 'created', by: 'arun', at: at(12, 8, 9), detail: 'Rent, food and bills' },
      paidLog('meera', 28, 'UPI', 'settled'), paidLog('rohan', 27, 'Cash'), { ...paidLog('tara', 27, 'UPI'), at: at(11, 27, 17) }, paidLog('dev', 26, 'UPI'),
      { id: 'l10', group: 'movie', kind: 'added', by: 'arun', at: at(11, 24, 20), title: 'Film tickets', expense: 'film', amount: rs(1500) },
      { id: 'l11', group: 'movie', kind: 'joined', by: 'tara', people: ['tara'], at: at(11, 21, 11), count: 5 },
      { id: 'l12', group: 'movie', kind: 'joined', by: 'meera', people: ['arun', 'meera', 'rohan'], at: at(11, 20, 11) },
      { id: 'l13', group: 'movie', kind: 'created', by: 'dev', at: at(11, 20, 9), detail: 'Tickets and snacks' },
    ],
    notices: [
      { id: 'n1', for: 'arun', kind: 'claim', by: 'farhan', group: 'flat', at: at(12, 22, 18, 50), read: false, payment: 'farhan-400', amount: rs(400), method: 'UPI' },
      { id: 'n2', for: 'arun', kind: 'edited', by: 'isha', group: 'goa', at: at(12, 22, 16, 15), read: false, expense: 'cab', title: 'Airport cab', from: rs(1800), amount: rs(1950), share: rs(650) },
      { id: 'n3', for: 'arun', kind: 'nudge', by: 'isha', group: 'goa', at: at(12, 22, 13, 40), read: false, amount: rs(650) },
      { id: 'n4', for: 'arun', kind: 'added', by: 'meera', group: 'flat', at: at(12, 18, 19, 50), read: true, expense: 'electricity', title: 'Electricity', amount: rs(1200), share: rs(300) },
      { id: 'n5', for: 'arun', kind: 'invite', by: 'isha', group: 'goa', at: at(12, 12, 10), read: true, joinedAt: at(12, 12, 12) },
      { id: 'n6', for: 'arun', kind: 'joined', by: 'farhan', group: 'flat', at: at(12, 9, 9), read: true, count: 4 },
    ],
    threads: [
      thread('farhan', [['arun', at(12, 18, 20, 5), 'Meera has added electricity. ₹300 each.'], ['farhan', at(12, 18, 20, 12), 'Thanks, I saw it.'], ['farhan', at(12, 22, 18, 50), 'I’ve paid you ₹400 by UPI. Can you check it arrived?']], 1),
      thread('isha', [['isha', at(12, 14, 21, 10), 'I’ve added the airport cab. ₹1,800 for three, so ₹600 each.'], ['arun', at(12, 14, 21, 14), 'Got it. Thanks for paying.'], ['arun', at(12, 22, 18, 42), 'Can you remove Kabir from Goa trip? He isn’t using it any more.'], ['isha', at(12, 22, 18, 44), 'Sure. He still owes me ₹650, so I’ll remove him once that’s settled.']]),
      thread('nikhil', [['nikhil', at(12, 22, 18, 41), 'Can I give you ₹500 now and the rest next week?'], ['arun', at(12, 22, 18, 43), 'Of course. ₹500 now is fine.']]),
      thread('meera', [['meera', at(12, 18, 19, 58), 'The electricity bill is in. ₹1,200 this time.']]),
      thread('kabir', [['kabir', at(12, 13, 17, 20), 'Are we meeting at the flat or the airport?'], ['arun', at(12, 13, 17, 26), 'See you at the airport!']]),
    ],
    settings: { ...ALL_ON }, nudged: {}, quiet: {}, asked: {},
  };
}

/** A brand new account. Isha's Goa trip exists too, so there is a real group to join with a link. */
export function newWorld(now: number, me: Omit<Person, 'id'>): World {
  const cab = expense({ id: 'cab', group: 'goa', title: 'Airport cab', category: 'Travel', amount: rs(1300), paidBy: 'isha', at: now - 2 * DAY }, ['isha', 'kabir']);
  return {
    me: 'me', people: everyone({ ...me, id: 'me' }),
    groups: [{ ...goa(now, [{ id: 'isha', joined: now - 3 * DAY }, { id: 'kabir', joined: now - 3 * DAY }]), created: now - 3 * DAY }],
    expenses: [cab], payments: [],
    log: [{ id: 'g2', group: 'goa', kind: 'added', by: 'isha', at: cab.at, title: 'Airport cab', expense: 'cab', amount: cab.amount }, { id: 'g1', group: 'goa', kind: 'created', by: 'isha', at: now - 3 * DAY }],
    notices: [], threads: [], settings: { ...ALL_ON }, nudged: {}, quiet: {}, asked: {},
  };
}
