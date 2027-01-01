import { useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { Icon } from '../components/Icon';
import { A, Back, useGo, useOrigin } from '../components/nav';
import { BalanceMove, Line, bigNumber } from '../components/parts';
import { Amount, Btn, Face, Go, Money, Screen, Sheet } from '../components/ui';
import { clockTime, shortDay, toDay } from '../domain/dates';
import { lockedExpenses, net } from '../domain/ledger';
import { inr } from '../domain/money';
import type { Expense, PersonId } from '../domain/types';
import { list, words } from '../domain/words';
import { canChange, deleteExpense, online } from '../store/actions';
import { now } from '../store/clock';
import { useWorld } from '../store/store';
import { say } from '../store/toast';
import { findGroup, inOrder, low, mark, person, who } from '../store/view';
import { HOW } from './add';

const at = (t: number) => (now() - t < 60000 ? 'just now' : toDay(t) === toDay(now()) ? 'at ' + clockTime(t) : 'on ' + shortDay(t));

export function ExpensePage() {
  const { id = '' } = useParams(), w = useWorld(), x = w.expenses.find((e) => e.id === id), go = useGo(), [asking, setAsking] = useState(false);
  const back = useOrigin([/^\/g\//, '/expenses', '/activity', '/home', '/notifications'], x ? '/g/' + x.group : '/home');
  if (!x) return <Navigate to={back} replace />;
  const g = findGroup(w, x.group)!, mine = x.paidBy === w.me, my = x.shares[w.me] ?? 0, n = Object.keys(x.shares).length, even = x.split === 'Equally', each = x.amount / n;
  const closed = lockedExpenses(w, x.group).has(x.id), can = canChange(w, x), adder = who(w, x.addedBy), T = words(person(w, x.addedBy)), pay = who(w, x.paidBy);
  const order = [...new Set([...(my || mine ? [w.me] : []), x.paidBy, ...inOrder(w, g), ...Object.keys(x.shares)])].filter((p) => x.shares[p] || p === x.paidBy);
  const paidBack = (p: PersonId) => w.payments.filter((q) => q.group === x.group && q.from === p && q.status === 'settled').sort((a, b) => b.at - a.at)[0];
  const row = (p: PersonId) => {
    const s = x.shares[p] ?? 0, me = p === w.me;
    if (p === x.paidBy) return { sub: 'Paid ' + inr(x.amount), num: inr(s), word: `${me ? 'your' : words(person(w, p)).poss} share`, ink: 'var(--text)' };
    const back0 = closed ? paidBack(p) : undefined, sub = back0 ? `Paid ${low(w, back0.to)} on ${shortDay(back0.date)}` : even ? `1 of ${n} shares` : x.split === 'Percent' ? `${Math.round(s / x.amount * 10000) / 100}% of it` : 'Custom amount';
    if (closed) return { sub, num: inr(s), word: 'settled', ink: 'var(--settled)' };
    return mine ? { sub, num: '+' + inr(s), word: 'owes you', ink: 'var(--owed)' } : me ? { sub, num: '−' + inr(s), word: 'you owe', ink: 'var(--owe)' } : { sub, num: inr(s), word: 'owes ' + pay, ink: 'var(--text)' };
  };
  const story = closed ? (mine ? (n > (my ? 1 : 0) ? 'You paid. Everyone has paid you back.' : 'You paid.') : `${pay} paid. ${my ? `Your share was ${inr(my)}, and it’s settled.` : 'You weren’t sharing it.'}`)
    : mine ? (my ? `You paid. Your share is ${inr(my)}, so you are owed ${inr(x.amount - my)}.` : `You paid, but you’re not sharing it. You are owed ${inr(x.amount)}.`) : `${pay} paid. ${my ? `Your share is ${inr(my)}.` : 'You’re not sharing it.'}`;
  const e = x.edit, was = e?.wasShares[w.me] ?? 0, edited = e && (now() - e.at < 60000 ? 'just now' : toDay(e.at) === toDay(now()) ? `at ${clockTime(e.at)} today` : 'on ' + shortDay(e.at));
  const change = e && e.by !== w.me ? (e.was !== x.amount ? `${who(w, e.by)} changed the total from ${inr(e.was)} to ${inr(x.amount)} ${edited}.` : `${who(w, e.by)} edited it ${edited}.`) + (was !== my ? ` Your share went from ${inr(was)} to ${inr(my)}.` : '') : null;
  const foot = closed ? ['It’s settled, so it can’t be edited any more.'] : x.addedBy === w.me ? [e ? `Edited by you ${at(e.at)}.` : `Added by you ${at(x.at)}.${now() - x.at < 60000 ? '' : ' No edits yet.'}`] : change ? [change, `Only ${adder} can edit or delete it.`] : [`Added by ${adder} ${at(x.at)}. Only ${T.sub} can edit or delete it.`];
  const talk = x.addedBy !== w.me ? x.addedBy : null;
  return (
    <Screen title={x.title} main="main g3" sheet={asking && <DeleteSheet x={x} onClose={() => setAsking(false)} onDone={() => { go(/^\/(g\/|expenses|activity|home)/.test(back) ? back : '/g/' + x.group, { replace: true }); deleteExpense(x.id); say(x.title + ' is deleted.'); }} />}
      header={<header className="top" style={{ minHeight: 100, paddingBottom: 0 }}><Back to={back} /><span className="grow" />{can && <><A to={`/expense/${x.id}/edit`} aria-label="Edit expense" className="tool"><Icon name="pencil" size={22} /></A><button type="button" aria-label="Delete expense" className="tool" style={{ marginLeft: 10 }} onClick={() => setAsking(true)}><Icon name="trash" size={22} /></button></>}</header>}>
      <div className="f ac g3"><span className="emoji" aria-hidden="true" style={{ width: 56, height: 56, fontSize: 28 }}>{mark(w, x)}</span><div className="grow"><h1 className="h28 any" style={{ textWrap: 'wrap' }}>{x.title}</h1><p className="p14 mut">{shortDay(x.date)}, {x.category}, {g.name}</p></div></div>
      <div><div className="num big any" style={bigNumber(x.amount)}><Money of={x.amount} /></div><p className="p">{story}</p>{x.note && <p className="p mut any">“{x.note}”</p>}</div>
      <div className="fc"><div className="f ac wrap g3" style={{ minHeight: 44, rowGap: 0 }}><h2 className="h3 grow fit">{HOW[x.split]}</h2>{even && <span className="num t14 mut">{inr(x.amount)} ÷ {n} {x.amount % n ? '≈' : '='} {inr(Math.round(each))}</span>}</div>
        {order.map((p) => { const r = row(p); return <div key={p} className="row bb" style={{ minHeight: 56 }}><Face of={person(w, p)} size={40} /><div className="grow"><div className="name">{who(w, p)}</div><div className="t13 mut">{r.sub}</div></div><Amount text={r.num} word={r.word} ink={r.ink} /></div>; })}</div>
      {foot.map((t) => <p key={t} className="p14 mut">{t}</p>)}
      {talk && <Go to={'/chat/' + talk} look="line" icon="message">Message {who(w, talk)}</Go>}
    </Screen>
  );
}

function DeleteSheet({ x, onClose, onDone }: { x: Expense; onClose: () => void; onDone: () => void }) {
  const w = useWorld(), g = findGroup(w, x.group)!, was = net(w, g.id, w.me)[w.me] ?? 0, after = net({ ...w, expenses: w.expenses.filter((e) => e.id !== x.id) }, g.id, w.me)[w.me] ?? 0;
  const mine = x.paidBy === w.me, my = x.shares[w.me] ?? 0, owe = Object.keys(x.shares).filter((p) => p !== x.paidBy), alike = owe.every((p) => x.shares[p] === x.shares[owe[0]]);
  const effect = mine ? (owe.length ? ` ${list(owe.map((p) => who(w, p)))} will no longer owe you ${alike && owe.length > 1 ? inr(x.shares[owe[0]]) + ' each' : inr(owe.reduce((a, p) => a + x.shares[p], 0))}.` : '') : my ? ` You’ll no longer owe ${who(w, x.paidBy)} ${inr(my)}.` : '';
  return (
    <Sheet label="Delete expense" title={`Delete “${x.title}”?`} onClose={onClose}>
      <p className="p mut">{was !== after || effect ? 'Balances will change.' : 'Balances stay the same.'}{effect}</p><Line />
      <BalanceMove sheet group={g.name} was={was} now={after} labels={['Now', 'After']} /><Line />
      <p className="p14 mut">It stays in Activity, marked as deleted by you.</p>
      <div className="fc g1"><Btn look="danger" icon="trash" onClick={() => (online() ? onDone() : (onClose(), say('Couldn’t delete. Check your connection, then try again.')))}>Delete expense</Btn><Btn look="text" onClick={onClose}>Keep it</Btn></div>
    </Sheet>
  );
}
