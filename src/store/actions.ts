import { claimsTo, debts, lockedExpenses, memberIds, net, owedBetween } from '../domain/ledger';
import { addDays, toDay } from '../domain/dates';
import { inr, toPaise } from '../domain/money';
import { splitByWeight, splitEqually, sum, toHundredths } from '../domain/split';
import type { Day, Expense, Group, LogEvent, Method, Notice, NoticeKind, Paise, PersonId, Shares } from '../domain/types';
import { now } from './clock';
import { threadId, type Settings, type World } from './seed';
import { change, setApp, useApp, world, type ExpenseForm, type Last } from './store';

let count = 0;
export const uid = (p: string) => p + Date.now().toString(36) + (count++).toString(36) + Math.random().toString(36).slice(2, 5);
const group = (w: World, id: string) => { const g = w.groups.find((x) => x.id === id); if (!g) throw new Error('No group ' + id); return g; };
const note = (w: World, e: Omit<LogEvent, 'id' | 'at'>) => w.log.unshift({ id: uid('l'), at: now(), ...e });

const SETTING: Partial<Record<NoticeKind, keyof Settings>> = { added: 'expenses', edited: 'edits', deleted: 'edits', claim: 'payments', arrived: 'payments', notArrived: 'payments', paid: 'payments', nudge: 'nudges', invite: 'invites' };
function tell(w: World, to: PersonId[], n: Omit<Notice, 'id' | 'at' | 'read' | 'for'>) {
  for (const p of new Set(to)) {
    if (p === n.by) continue;
    const key = SETTING[n.kind];
    if (p === w.me && key && !w.settings[key]) continue;
    // A quiet group still tells you about money that needs your answer.
    if (p === w.me && w.quiet[n.group] && ['added', 'edited', 'deleted', 'joined', 'left'].includes(n.kind)) continue;
    w.notices.unshift({ id: uid('n'), at: now(), read: false, ...n, for: p });
  }
}
const others = (w: World, g: string) => memberIds(group(w, g));

/* ---------- Groups ---------- */

const slug = (name: string) => name.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 18) || 'group';
const code = (name: string) => slug(name) + '-' + Array.from({ length: 4 }, () => '23456789abcdefghjkmnpqrstuvwxyz'[Math.floor(Math.random() * 31)]).join('');
export const linkOf = (g: Group) => 'splitmate.app/j/' + g.code;

export function createGroup(f: { name: string; about: string; photo: string | null; kind: string }): string {
  return change((w) => {
    const id = uid('g');
    w.groups.unshift({ id, name: f.name.trim(), about: f.about.trim(), photo: f.photo, owner: w.me, members: [{ id: w.me, joined: now() }], past: [], invited: [], created: now(), code: code(f.name), linkEnds: now() + 7 * 86400000, kind: f.kind, categories: [] });
    note(w, { group: id, kind: 'created', by: w.me, detail: f.about.trim() });
    return id;
  });
}
export function editGroup(id: string, f: { name: string; about: string; photo: string | null; kind: string }) {
  change((w) => {
    const g = group(w, id), was = g.name;
    const said = [was !== f.name.trim() && 'It was ' + was, g.about !== f.about.trim() && 'New description', g.photo !== f.photo && 'New picture'].filter(Boolean).join(', ');
    Object.assign(g, { name: f.name.trim(), about: f.about.trim(), photo: f.photo, kind: f.kind });
    if (said) note(w, { group: id, kind: 'groupEdited', by: w.me, title: g.name, detail: said });
  });
}
export const renewLink = (id: string) => change((w) => { const g = group(w, id); g.code = code(g.name); g.linkEnds = now() + 7 * 86400000; });
/** Remembers who was sent the link, so the invite screen can say who has not opened it yet. */
export const markInvited = (id: string, people: PersonId[]) => change((w) => { const g = group(w, id); g.invited = [...new Set([...g.invited, ...people])].filter((p) => !memberIds(g).includes(p)); });

export type LinkCheck = { status: 'ok' | 'expired' | 'already'; group: Group } | { status: 'unknown' };
export function checkLink(w: World, text: string): LinkCheck {
  const key = text.trim().replace(/[?#].*$/, '').replace(/\/+$/, '').split('/').pop()?.toLowerCase();
  const g = key ? w.groups.find((x) => x.code === key) : undefined;
  if (!g) return { status: 'unknown' };
  if (memberIds(g).includes(w.me)) return { status: 'already', group: g };
  return { status: g.linkEnds < now() ? 'expired' : 'ok', group: g };
}
export function joinGroup(id: string, person?: PersonId) {
  change((w) => {
    const p = person ?? w.me, g = group(w, id);
    if (memberIds(g).includes(p)) return;
    // The person using the app comes first, as "You", in every list.
    if (p === w.me) g.members.unshift({ id: p, joined: now() }); else g.members.push({ id: p, joined: now() });
    g.past = g.past.filter((x) => x !== p);
    const waiting = g.invited.length;
    g.invited = g.invited.filter((x) => x !== p);
    const all = waiting > 0 && g.invited.length === 0 ? g.members.length : undefined;
    const last = w.log.find((e) => e.group === id);
    if (last?.kind === 'joined' && !last.count && !all && toDay(last.at) === toDay(now())) { last.people = [...(last.people ?? []), p]; last.at = now(); }
    else note(w, { group: id, kind: 'joined', by: p, people: [p], count: all });
    tell(w, others(w, id), { kind: 'joined', by: p, group: id, count: all });
  });
}

/** Moves someone to the past members. What they owe, or are owed, stays open. */
function depart(g: Group, p: PersonId) {
  g.members = g.members.filter((m) => m.id !== p);
  if (!g.past.includes(p)) g.past.push(p);
}
export function leaveGroup(id: string, newOwner?: PersonId, paid = false) {
  const before = net(world(), id, world().me)[world().me] ?? 0;
  const last = change((w): Last => {
    const g = group(w, id);
    if (newOwner) { g.owner = newOwner; note(w, { group: id, kind: 'owner', by: w.me, other: newOwner }); tell(w, [newOwner], { kind: 'owner', by: w.me, group: id }); }
    const debt = debts(w, id, w.me).find((d) => d.from === w.me);
    tell(w, others(w, id), { kind: 'left', by: w.me, group: id });
    depart(g, w.me);
    note(w, { group: id, kind: 'left', by: w.me });
    return { kind: 'left', group: id, groupName: g.name, was: before, now: before, owner: newOwner, other: debt?.to, amount: debt?.amount, paid };
  });
  setApp({ last });
}
export function removeMember(id: string, p: PersonId) {
  change((w) => {
    const g = group(w, id);
    depart(g, p);
    note(w, { group: id, kind: 'removed', by: w.me, other: p });
    tell(w, [p], { kind: 'removed', by: w.me, group: id });
  });
}
export function undoRemove(id: string, p: PersonId, index: number, joined: number) {
  change((w) => {
    const g = group(w, id);
    if (memberIds(g).includes(p)) return;
    g.members.splice(index, 0, { id: p, joined });
    g.past = g.past.filter((x) => x !== p);
    const e = w.log.findIndex((x) => x.group === id && x.kind === 'removed' && x.other === p);
    if (e >= 0) w.log.splice(e, 1);
    const n = w.notices.findIndex((x) => x.group === id && x.kind === 'removed' && x.for === p);
    if (n >= 0) w.notices.splice(n, 1);
  });
}
export function addCategory(id: string, name: string, mark: string) {
  change((w) => { group(w, id).categories.push({ name, mark }); });
}

/* ---------- Expenses ---------- */

export const canChange = (w: World, x: Expense, by: PersonId = w.me) => x.addedBy === by && !lockedExpenses(w, x.group).has(x.id);

export function blankForm(w: World, groupId?: string): ExpenseForm | null {
  const mine = w.groups.filter((g) => memberIds(g).includes(w.me));
  const g = mine.find((x) => x.id === groupId) ?? mine[0];
  return g ? { group: g.id, amount: '', title: '', category: '', date: toDay(now()), note: '', paidBy: w.me, who: memberIds(g), split: 'Equally', shares: {}, typed: null } : null;
}

/** Turns the form into final shares. Null while the parts do not add up. */
export function sharesOf(f: ExpenseForm): Shares | null {
  const total = toPaise(f.amount);
  if (total <= 0 || !f.who.length) return null;
  if (f.split === 'Equally') return splitEqually(total, f.who, f.paidBy);
  const typed = f.typed ?? {};
  if (f.split === 'Amounts') {
    const s = Object.fromEntries(f.who.map((p) => [p, toPaise(typed[p] ?? '')]).filter(([, x]) => (x as number) > 0)) as Shares;
    return sum(s) === total ? s : null;
  }
  const parts = Object.fromEntries(f.who.map((p) => [p, toHundredths(typed[p] ?? '')]));
  return sum(parts) === 10000 ? splitByWeight(total, parts, f.paidBy) : null;
}

/** An expense in the same group with the same title, amount and payer, from the last two days. */
export function lookAlike(w: World, f: ExpenseForm): Expense | undefined {
  const total = toPaise(f.amount), title = f.title.trim().toLowerCase();
  return w.expenses.find((x) => x.group === f.group && x.amount === total && x.title.toLowerCase() === title && x.paidBy === f.paidBy && x.date >= addDays(f.date, -2) && x.date <= addDays(f.date, 2));
}

export function addExpense(f: ExpenseForm, by?: PersonId): string {
  const w0 = world(), was = net(w0, f.group, w0.me)[w0.me] ?? 0, id = uid('x');
  change((w) => {
    const who = by ?? w.me, shares = sharesOf(f);
    if (!shares) throw new Error('The shares do not add up to the total');
    const x: Expense = { id, group: f.group, title: f.title.trim(), category: f.category || 'Other', note: f.note.trim(), amount: toPaise(f.amount), paidBy: f.paidBy, split: f.split, shares, typed: f.typed, date: f.date, addedBy: who, at: now(), edit: null };
    w.expenses.unshift(x);
    note(w, { group: x.group, kind: 'added', by: who, title: x.title, expense: id, amount: x.amount });
    for (const p of others(w, x.group)) if (x.shares[p] || x.paidBy === p) tell(w, [p], { kind: 'added', by: who, group: x.group, expense: id, title: x.title, amount: x.amount, share: x.shares[p] ?? 0 });
  });
  if (!by) setApp({ last: { kind: 'added', group: f.group, expense: id, was, now: net(world(), f.group, w0.me)[w0.me] ?? 0 } });
  return id;
}

export const formOf = (x: Expense): ExpenseForm => ({ id: x.id, group: x.group, amount: inr(x.amount), title: x.title, category: x.category, date: x.date, note: x.note, paidBy: x.paidBy, who: Object.keys(x.shares), split: x.split, shares: x.shares, typed: x.typed });

export function saveExpense(f: ExpenseForm, by?: PersonId) {
  change((w) => {
    const x = w.expenses.find((e) => e.id === f.id), shares = sharesOf(f), who = by ?? w.me;
    if (!x || !shares) throw new Error('This expense cannot be saved');
    const name = (p: PersonId) => (p === w.me ? 'you' : w.people[p].name);
    const next = { title: f.title.trim(), category: f.category || 'Other', amount: toPaise(f.amount), paidBy: f.paidBy, date: f.date, note: f.note.trim(), split: f.split, typed: f.typed, shares };
    const said: string[] = [];
    if (next.amount !== x.amount) said.push(`${inr(x.amount)} is now ${inr(next.amount)}`);
    if (next.paidBy !== x.paidBy) said.push(`${name(next.paidBy)} paid, not ${name(x.paidBy)}`);
    if (next.title !== x.title) said.push('it was ' + x.title);
    if (next.category !== x.category) said.push(`${next.category}, not ${x.category}`);
    if (next.amount === x.amount && JSON.stringify(next.shares) !== JSON.stringify(x.shares)) said.push('the split changed');
    if (next.date !== x.date) said.push('the date changed');
    if (next.note !== x.note) said.push('the note changed');
    if (!said.length) return;
    const was = { amount: x.amount, shares: x.shares };
    Object.assign(x, next, { edit: { by: who, at: now(), was: was.amount, wasShares: was.shares } });
    const line = said.join(', ');
    note(w, { group: x.group, kind: 'edited', by: who, title: x.title, expense: x.id, from: was.amount, to: x.amount, shareWas: was.shares, shareNow: x.shares, detail: line.charAt(0).toUpperCase() + line.slice(1) });
    for (const p of others(w, x.group)) if (x.shares[p] || was.shares[p] || x.paidBy === p) tell(w, [p], { kind: 'edited', by: who, group: x.group, expense: x.id, title: x.title, from: was.amount, amount: x.amount, share: x.shares[p] ?? 0 });
  });
}

export function deleteExpense(id: string) {
  change((w) => {
    const x = w.expenses.find((e) => e.id === id);
    if (!x) return;
    w.expenses = w.expenses.filter((e) => e.id !== id);
    note(w, { group: x.group, kind: 'deleted', by: w.me, title: x.title, amount: x.amount });
    for (const p of others(w, x.group)) if (x.shares[p] || x.paidBy === p) tell(w, [p], { kind: 'deleted', by: w.me, group: x.group, title: x.title, amount: x.amount });
  });
}

/* ---------- Payments ---------- */

/** What someone still owes you, without what they say they already paid. */
export const openFrom = (w: World, g: string, from: PersonId) => Math.max(0, owedBetween(w, g, from, w.me, w.me) - claimsTo(w, w.me, g).filter((c) => c.from === from).reduce((a, c) => a + c.amount, 0));

/** You record money that reached you. It is settled at once, because you are the receiver. */
export function recordReceived(p: { from: PersonId; group: string; amount: Paise; method: Method; date: Day }) {
  const w0 = world(), me = w0.me, was = net(w0, p.group, me)[me] ?? 0, id = uid('p');
  const owed = openFrom(w0, p.group, p.from);
  change((w) => {
    w.payments.unshift({ id, group: p.group, from: p.from, to: me, amount: p.amount, method: p.method, date: p.date, at: now(), status: 'settled', owed });
    note(w, { group: p.group, kind: 'paid', by: p.from, other: me, amount: p.amount, method: p.method, payment: id, left: owed - p.amount });
    tell(w, [p.from], { kind: 'arrived', by: me, group: p.group, payment: id, amount: p.amount });
  });
  setApp({ last: { kind: 'received', group: p.group, payment: id, other: p.from, amount: p.amount, owed, method: p.method, was, now: net(world(), p.group, me)[me] ?? 0 } });
}

/** Someone says they paid. It waits until the receiver checks. */
export function claimPaid(p: { from?: PersonId; to: PersonId; group: string; amount: Paise; method: Method; date?: Day }): string {
  const w0 = world(), me = w0.me, from = p.from ?? me, was = net(w0, p.group, me)[me] ?? 0, id = uid('p');
  change((w) => {
    w.payments.unshift({ id, group: p.group, from, to: p.to, amount: p.amount, method: p.method, date: p.date ?? toDay(now()), at: now(), status: 'waiting', owed: owedBetween(w, p.group, from, p.to, from) });
    note(w, { group: p.group, kind: 'paid', by: from, other: p.to, amount: p.amount, method: p.method, payment: id });
    tell(w, [p.to], { kind: 'claim', by: from, group: p.group, payment: id, amount: p.amount, method: p.method });
  });
  if (from === me) setApp({ last: { kind: 'sent', group: p.group, payment: id, other: p.to, amount: p.amount, method: p.method, was, now: net(world(), p.group, me)[me] ?? 0 } });
  return id;
}

/** Only the receiver's answer settles or reopens a payment. Both answers stay in the activity. */
export function answerClaim(id: string, arrived: boolean) {
  const w0 = world(), pay = w0.payments.find((x) => x.id === id);
  if (!pay || pay.status !== 'waiting') return;
  const me = w0.me, was = net(w0, pay.group, me)[me] ?? 0;
  change((w) => {
    const p = w.payments.find((x) => x.id === id)!;
    p.status = arrived ? 'settled' : 'reopened';
    if (!arrived && !w.log.some((e) => e.payment === id && e.kind === 'paid')) w.log.push({ id: uid('l'), at: p.at, group: p.group, kind: 'paid', by: p.from, other: p.to, amount: p.amount, method: p.method, payment: id });
    note(w, { group: p.group, kind: arrived ? 'arrived' : 'notArrived', by: p.to, other: p.from, amount: p.amount, method: p.method, payment: id });
    tell(w, [p.from], { kind: arrived ? 'arrived' : 'notArrived', by: p.to, group: p.group, payment: id, amount: p.amount });
  });
  if (pay.to === me) setApp({ last: { kind: arrived ? 'arrived' : 'notArrived', group: pay.group, payment: id, other: pay.from, amount: pay.amount, method: pay.method, was, now: net(world(), pay.group, me)[me] ?? 0 } });
}

export const nudgeKey = (g: string, p: PersonId) => g + ':' + p;
/** One quiet reminder a day for each open balance. */
export const canNudge = (w: World, g: string, p: PersonId) => now() - (w.nudged[nudgeKey(g, p)] ?? 0) > 86400000;
export function nudge(g: string, p: PersonId, amount: Paise) {
  change((w) => { w.nudged[nudgeKey(g, p)] = now(); tell(w, [p], { kind: 'nudge', by: w.me, group: g, amount }); });
}
export function askForUpi(p: PersonId, g: string) {
  change((w) => { w.asked[p] = now(); tell(w, [p], { kind: 'askUpi', by: w.me, group: g }); });
}
/** Nobody answered for a day: the receiver gets one reminder. The payment keeps waiting. */
export function remindOnce() {
  const late = (p: { status: string; reminded?: boolean; at: number }) => p.status === 'waiting' && !p.reminded && now() - p.at > 86400000;
  if (world().payments.some(late)) change((w) => { for (const p of w.payments.filter(late)) { p.reminded = true; const n = w.notices.find((x) => x.kind === 'claim' && x.payment === p.id); if (n) { w.notices.splice(w.notices.indexOf(n), 1); w.notices.unshift({ ...n, at: now(), read: false }); } } });
}
export const openClaims = (w: World, g?: string) => claimsTo(w, w.me, g);

/* ---------- Messages, notices and profile ---------- */

export function sendMessage(to: PersonId, text: string, from?: PersonId) {
  change((w) => {
    const a = from ?? w.me, id = threadId(a, to);
    let t = w.threads.find((x) => x.id === id);
    if (!t) { t = { id, people: [a, to], messages: [], seen: {} }; w.threads.push(t); }
    t.messages.push({ id: uid('m'), from: a, text: text.trim(), at: now() });
    t.seen[a] = now();
  });
}
export function seeThread(other: PersonId) {
  const w = world(), t = w.threads.find((x) => x.id === threadId(w.me, other));
  if (t && t.messages.some((m) => m.from !== w.me && m.at > (t.seen[w.me] ?? 0))) change((x) => { x.threads.find((y) => y.id === t.id)!.seen[x.me] = now(); });
}
export const unreadIn = (w: World, t: World['threads'][number]) => t.messages.filter((m) => m.from !== w.me && m.at > (t.seen[w.me] ?? 0)).length;
export const myThreads = (w: World) => w.threads.filter((t) => t.people.includes(w.me) && t.messages.length).sort((a, b) => b.messages[b.messages.length - 1].at - a.messages[a.messages.length - 1].at);

/** Hides requests that no longer need anything: an answered payment, or a nudge for a paid balance. */
export const liveNotices = (w: World): Notice[] => w.notices.filter((n) => n.for === w.me
  && (n.kind !== 'claim' || w.payments.some((p) => p.id === n.payment && p.status === 'waiting'))
  && (n.kind !== 'nudge' || owedBetween(w, n.group, w.me, n.by, w.me) > 0));
export function readNotices() {
  const w = world();
  if (w.notices.some((n) => n.for === w.me && !n.read)) change((x) => { x.notices.forEach((n) => { if (n.for === x.me) n.read = true; }); });
}
export const updateMe = (part: Partial<{ name: string; email: string; face: string; upi: string | null }>) => change((w) => { Object.assign(w.people[w.me], part); });
export const updateSettings = (part: Partial<Settings>) => change((w) => { Object.assign(w.settings, part); });

/** False when the demo panel has turned the network off. */
export const online = () => !useApp.getState().demo.offline;

export const setQuiet = (g: string, quiet: boolean) => change((w) => { w.quiet[g] = quiet; });
