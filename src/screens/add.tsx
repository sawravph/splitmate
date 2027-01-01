import { useEffect, useState } from 'react';
import { Navigate, useLocation, useParams, useSearchParams } from 'react-router-dom';
import { Icon } from '../components/Icon';
import { A, useGo, useOrigin } from '../components/nav';
import { AmountInput, BalanceMove, CategoryTiles, DateField, DateSheet, Line, OwnCategory, PickField, PickSheet, bigNumber } from '../components/parts';
import { Amount, Btn, Face, Field, Go, Money, Screen, Sheet, Top } from '../components/ui';
import { clockTime, shortDay, toDay } from '../domain/dates';
import { memberIds, net } from '../domain/ledger';
import { MAX_AMOUNT, cleanAmount, ink, inr, signed, toPaise } from '../domain/money';
import { BASIC, OTHER } from '../domain/pictures';
import { sum, toHundredths } from '../domain/split';
import type { Group, Paise, PersonId, SplitKind } from '../domain/types';
import { countWord, list } from '../domain/words';
import { addExpense, blankForm, canChange, formOf, lookAlike, online, saveExpense, sharesOf } from '../store/actions';
import { now } from '../store/clock';
import { setApp, useApp, useWorld, world, type ExpenseForm } from '../store/store';
import { say } from '../store/toast';
import { findGroup, inOrder, low, mark, myGroups, person, who } from '../store/view';

const KIND: Record<string, string> = { Home: '🏠', Trip: '🏖️', Meals: '🍛' };
const groupMark = (g: Group) => (g.photo === 'cinema' ? '🎬' : KIND[g.kind ?? ''] ?? '👥');
const NO_AMOUNT = 'Enter an amount above ₹0.', NO_TITLE = 'Add a title so friends know what this was.', TOO_MUCH = 'Enter ₹1,00,00,000 or less.';
const amountError = (text: string) => { const x = toPaise(text); return x <= 0 ? NO_AMOUNT : x > MAX_AMOUNT ? TOO_MUCH : undefined; };
export const HOW: Record<SplitKind, string> = { Equally: 'Split equally', Percent: 'Split by percent', Amounts: 'Split by amounts' };

/** The form being filled in: a new expense, or changes to one. */
function useForm(edit?: boolean) {
  const { id } = useParams(), form = useApp((s) => (edit ? s.edit : s.form));
  const set = (part: Partial<ExpenseForm>) => { const s = useApp.getState(), f = edit ? s.edit : s.form; if (f) setApp(edit ? { edit: { ...f, ...part } } : { form: { ...f, ...part } }); };
  return { form: form && (!edit || form.id === id) ? form : null, set };
}
/** Custom amounts only fit the old total, so a new total goes back to an equal split. */
const fitted = (f: ExpenseForm): ExpenseForm => (f.split === 'Amounts' && !sharesOf(f) ? { ...f, split: 'Equally', typed: null } : f);

/* ---------- Step 1, and editing ---------- */

type Pop = null | 'group' | 'date' | 'own' | 'kind' | 'payer';
export function AddExpense({ edit }: { edit?: boolean }) {
  const w = useWorld(), { id = '' } = useParams(), [q] = useSearchParams(), { form, set } = useForm(edit), x = w.expenses.find((e) => e.id === id);
  useEffect(() => { if (!form) setApp(edit ? { edit: x ? formOf(x) : null } : { form: blankForm(world(), q.get('group') ?? undefined) }); }, [edit, form, q, x]);
  if (edit) return x && canChange(w, x) ? (form ? <EditForm form={form} set={set} /> : null) : <Navigate to={x ? '/expense/' + id : '/expenses'} replace />;
  if (!myGroups(w).length) return <NoGroup />;
  return form ? <AddForm form={form} set={set} /> : null;
}
/** Not designed: the plus button before there is any group. */
function NoGroup() {
  const back = useOrigin(['/home', '/groups', '/activity', '/profile', '/expenses'], '/home');
  return <Screen title="Add expense" main="main g4" header={<Top back={back} close title="Add expense" />} footer={<><Go to="/groups/new" icon="plus">Create a group</Go><Go to="/join" look="line" icon="link">Join with a link</Go></>}><div className="fc g1"><h2 className="h2">Start with a group</h2><p className="p mut">Every expense belongs to a group. Create one, or join a friend’s.</p></div></Screen>;
}
function AddForm({ form, set }: { form: ExpenseForm; set: (p: Partial<ExpenseForm>) => void }) {
  const w = useWorld(), go = useGo(), [pop, setPop] = useState<Pop>(null), [tried, setTried] = useState(false);
  const back = useOrigin(['/groups', /^\/g\/[^/]+(\/balances|\/activity)?$/, '/activity', '/profile', '/expenses', '/settle'], '/home');
  const g = findGroup(w, form.group)!, amt = amountError(form.amount), shut = () => setPop(null);
  const pickGroup = (id: string) => { if (id === form.group) return; const to = findGroup(w, id)!; set({ group: id, who: memberIds(to), paidBy: w.me, split: 'Equally', typed: null, category: [...BASIC, ...to.categories].some((c) => c.name === form.category) ? form.category : '' }); };
  const next = () => {
    if (amt || !form.title.trim()) { setTried(true); document.getElementById(amt ? 'amt' : 'exptitle')?.focus(); return; }
    // A new total means the split starts again.
    set({ ...fitted(form), title: form.title.trim() }); go('/add/who');
  };
  const sheet = pop === 'group' ? <PickSheet title="Which group is it for?" value={g.id} of={myGroups(w).map((x) => ({ id: x.id, name: x.name, mark: groupMark(x) }))} onPick={pickGroup} onClose={shut} />
    : pop === 'date' ? <DateSheet value={form.date} onPick={(date) => set({ date })} onClose={shut} />
      : pop === 'own' ? <OwnCategory group={g} onDone={(category) => { set({ category }); shut(); }} onClose={shut} /> : null;
  return (
    <Screen title="Add expense" main="main g3" mainStyle={{ paddingTop: 0 }} header={<Top back={back} close title="Add expense"><Step n={1} /></Top>} footer={<Btn onClick={next}>Continue</Btn>} sheet={sheet}>
      <button type="button" aria-haspopup="dialog" aria-label={'Group, ' + g.name} onClick={() => setPop('group')} className="f ac g2 t14 b7 fn" style={{ alignSelf: 'center', maxWidth: '100%', minHeight: 44, padding: '0 var(--s4)', borderRadius: 'var(--r-pill)', background: 'var(--tint)', color: 'var(--action)' }}><span style={{ fontSize: 18, lineHeight: 1.3334 }}>{groupMark(g)}</span><span className="any">{g.name}</span><Icon name="chevD" size={18} /></button>
      <div className="fc ac g1" style={{ padding: 'var(--s2) 0' }}><AmountInput value={form.amount} onText={(amount) => set({ amount })} error={tried ? amt : undefined} /></div>
      <Field id="exptitle" label="Title" placeholder="What was it for?" maxLength={50} value={form.title} onText={(title) => set({ title })} error={tried && !form.title.trim() ? NO_TITLE : undefined} />
      <fieldset><legend className="label" style={{ padding: '0 0 var(--s1)' }}>Category <span className="b4 mut">(optional)</span></legend><CategoryTiles group={g} value={form.category} onPick={(category) => set({ category })} onAdd={() => setPop('own')} /></fieldset>
      <DateField value={form.date} onOpen={() => setPop('date')} />
      <Field label="Notes" optional placeholder="Anything friends should know" maxLength={140} value={form.note} onText={(note) => set({ note })} />
    </Screen>
  );
}
const Step = ({ n }: { n: number }) => <span className="t14 mut fn">Step {n} of 4</span>;

function EditForm({ form: raw, set }: { form: ExpenseForm; set: (p: Partial<ExpenseForm>) => void }) {
  const w = useWorld(), go = useGo(), [pop, setPop] = useState<Pop>(null), shut = () => setPop(null);
  const x = w.expenses.find((e) => e.id === raw.id)!, g = findGroup(w, x.group)!, form = fitted(raw), shares = sharesOf(form), amount = toPaise(form.amount);
  const wrong = amountError(form.amount) ?? (form.title.trim() ? undefined : NO_TITLE);
  const was = net(w, g.id, w.me)[w.me] ?? 0, after = shares ? net({ ...w, expenses: w.expenses.map((e) => (e.id === x.id ? { ...x, amount, paidBy: form.paidBy, shares } : e)) }, g.id, w.me)[w.me] ?? 0 : was;
  const each = Math.round(x.amount / Object.keys(x.shares).length), eachNow = Math.round(amount / form.who.length), cat = form.category || OTHER.name;
  const same = Math.sign(was) === Math.sign(after) && was !== 0, bal = (v: Paise) => (same ? inr(v) : signed(v));
  const lines: [string, string, string, string?][] = [];
  if (!wrong && form.split === 'Equally' && x.split === 'Equally' && each !== eachNow) lines.push(['Each share', inr(each), inr(eachNow)]);
  if (cat !== x.category) lines.push(['Category', x.category, cat]);
  if (form.paidBy !== x.paidBy) lines.push(['Paid by', who(w, x.paidBy), who(w, form.paidBy)]);
  if (!wrong && was !== after) lines.push([same ? (was > 0 ? 'You are owed' : 'You owe') : 'Your balance', bal(was), bal(after), ink(after)]);
  const other = form.title.trim() !== x.title || form.date !== x.date || form.note.trim() !== x.note || JSON.stringify(shares) !== JSON.stringify(x.shares);
  const save = () => {
    if (wrong) { document.getElementById(amountError(form.amount) ? 'amt' : 'exptitle')?.focus(); return; }
    if (!online()) { say('Couldn’t save. Check your connection, then try again.'); return; }
    saveExpense(form); go('/expense/' + x.id, { replace: true });
  };
  const people = [...new Set([...inOrder(w, g), x.paidBy])];
  const sheet = pop === 'payer' ? <PickSheet title="Who paid?" value={form.paidBy} of={people.map((p) => ({ id: p, name: who(w, p), face: person(w, p) }))} onPick={(paidBy) => set({ paidBy })} onClose={shut} />
    : pop === 'date' ? <DateSheet value={form.date} onPick={(date) => set({ date })} onClose={shut} />
      : pop === 'own' ? <OwnCategory group={g} onDone={(category) => { set({ category }); shut(); }} onClose={() => setPop('kind')} />
        : pop === 'kind' ? <Sheet title="What was it for?" onClose={shut}><CategoryTiles keep group={g} value={form.category} onPick={(category) => { set({ category }); shut(); }} onAdd={() => setPop('own')} /><Btn look="text" onClick={shut}>Cancel</Btn></Sheet> : null;
  return (
    <Screen title="Edit expense" main="main g3" mainStyle={{ paddingTop: 0 }} header={<Top back={'/expense/' + x.id} close title="Edit expense" sub={x.title} />} footer={<Btn onClick={save}>Save changes</Btn>} sheet={sheet}>
      <div className="fc ac g1" style={{ padding: 'var(--s1) 0' }}><AmountInput value={form.amount} onText={(a) => set({ amount: a })} /></div>
      <Field id="exptitle" label="Title" placeholder="What was it for?" maxLength={50} value={form.title} onText={(title) => set({ title })} aria-describedby={wrong ? 'ebad' : undefined} />
      <PickField label="Category" value={cat} before={<span style={{ fontSize: 20, lineHeight: 1.25 }}>{mark(w, { group: g.id, category: cat })}</span>} onOpen={() => setPop('kind')} />
      <div className="grid2"><DateField value={form.date} onOpen={() => setPop('date')} /><PickField label="Paid by" value={who(w, form.paidBy)} onOpen={() => setPop('payer')} /></div>
      <A to={`/expense/${x.id}/split`} onClick={() => set(form)} className="plain row r60 bb"><Icon name="users" size={22} /><div className="grow"><div className="name">{HOW[form.split]}</div><div className="t13 mut">{list(form.who.map((p) => who(w, p)))}</div></div><Icon name="chevR" /></A>
      <div className="card fc g2" style={{ background: 'var(--bg)' }}><h2 className="label">What will change in {g.name}</h2>
        {lines.map(([k, a, b, c]) => <div key={k} className="f ac g2 t14" style={{ minHeight: 28 }}><span className="grow">{k}</span><span className="num mut">{a}</span><Icon name="arrowR" size={16} /><b className="num" style={{ color: c }}>{b}</b></div>)}
        {!lines.length && <p className="p14 mut">{other && !wrong ? 'The details change, but your balance stays the same.' : 'Nothing yet. Change something above to see the difference.'}</p>}</div>
      {!wrong && <p className="p14 mut">Friends will see this edit in the group’s activity.</p>}
      <div role="alert" className="contents">{wrong && <p id="ebad" className="err g2 t14 b6"><Icon name="alert" size={18} /><span>{wrong}</span></p>}</div>
    </Screen>
  );
}

/* ---------- Step 2: who paid, who shares ---------- */

export function WhoShares({ edit }: { edit?: boolean }) {
  const w = useWorld(), { id = '' } = useParams(), go = useGo(), { form, set } = useForm(edit);
  if (!form) return <Navigate to={edit ? '/expense/' + id : '/home'} replace />;
  const g = findGroup(w, form.group)!, all = [...new Set([...inOrder(w, g), ...(edit ? form.who : [])])], total = toPaise(form.amount), n = form.who.length;
  const toggle = (p: PersonId) => { const on = form.who.includes(p), next = all.filter((x) => (x === p ? !on : form.who.includes(x))); set({ who: next, split: 'Equally', typed: null }); };
  const summary = n === 0 ? 'Choose at least one person.' : n === 1 ? `${who(w, form.who[0])} cover${form.who[0] === w.me ? '' : 's'} all ${inr(total)}.` : `Between ${n} people, ${total % n ? 'about ' : ''}${inr(Math.round(total / n))} each.`;
  return (
    <Screen title="Who’s in?" main="main g5" header={<Top back={edit ? `/expense/${id}/split` : '/add'} title="Who’s in?" sub={`${form.title}, ${inr(total)}`}>{!edit && <Step n={2} />}</Top>}
      footer={<><p aria-live="polite" className="t14 b6 center" style={{ paddingBottom: 'var(--s1)' }}>{summary}</p><Btn disabled={!n} onClick={() => go(edit ? `/expense/${id}/split` : '/add/split', { replace: edit })}>Continue</Btn></>}>
      <div className="fc g3"><h2 className="h3">Who paid?</h2>
        <div className="g2" style={{ display: 'grid', gridTemplateColumns: all.length > 5 ? 'repeat(4, minmax(0, 1fr))' : `repeat(${Math.max(all.length, 2)}, minmax(0, 1fr))` }}>{all.map((p) => <button key={p} type="button" className="fc ac jc g2 t14 b6" aria-pressed={form.paidBy === p} onClick={() => set({ paidBy: p })} style={{ minHeight: 100, borderRadius: 'var(--r-card)', border: `1.5px solid ${form.paidBy === p ? 'var(--action)' : 'var(--border)'}`, background: form.paidBy === p ? 'var(--tint)' : 'var(--surface)' }}><Face of={person(w, p)} size={40} /><span className="any" style={{ maxWidth: '100%', lineHeight: '17px' }}>{who(w, p)}</span></button>)}</div></div>
      <div className="fc g1"><h2 className="h3">Who shares it?</h2><p className="p14 mut">Tap to leave someone out. Whoever paid can share it too.</p>
        <div className="fc">{all.map((p, i) => { const on = form.who.includes(p); return <button key={p} type="button" className={'row' + (i < all.length - 1 ? ' bb' : '')} style={{ paddingTop: 0, paddingBottom: 0 }} aria-pressed={on} onClick={() => toggle(p)}><Face of={person(w, p)} size={40} /><span className="grow"><span className="name" style={{ display: 'block' }}>{who(w, p)}</span><span className="t13 mut" style={{ display: 'block' }}>{on ? 'Shares this expense' : 'Not included'}</span></span><span className="f ac jc fn" style={{ width: 28, height: 28, borderRadius: 'var(--r-pill)', border: `2px solid ${on ? 'var(--action)' : 'var(--text-muted)'}`, background: on ? 'var(--action)' : 'var(--surface)', color: 'var(--surface)' }}>{on && <Icon name="check" size={16} />}</span></button>; })}</div></div>
    </Screen>
  );
}

/* ---------- Step 3: how it is split ---------- */

const percent = (h: number) => (h % 100 === 0 ? String(h / 100) : (h / 100).toFixed(2).replace(/0$/, '')) + '%';
export function Split({ edit }: { edit?: boolean }) {
  const w = useWorld(), { id = '' } = useParams(), go = useGo(), { form, set } = useForm(edit);
  // Each method keeps what was typed while you compare them.
  const [typed, setTyped] = useState<Record<'Amounts' | 'Percent', Record<PersonId, string>>>(() => ({ Amounts: (form?.split === 'Amounts' && form.typed) || {}, Percent: (form?.split === 'Percent' && form.typed) || {} }));
  if (!form || !form.who.length) return <Navigate to={edit ? '/expense/' + id : '/home'} replace />;
  const total = toPaise(form.amount), kind = form.split, vals = kind === 'Equally' ? {} : typed[kind], g = findGroup(w, form.group)!;
  const people = [...inOrder(w, g), ...form.who.filter((p) => !memberIds(g).includes(p))].filter((p) => form.who.includes(p));
  const pick = (split: SplitKind) => set({ split, typed: split === 'Equally' ? null : typed[split] });
  const type = (p: PersonId, text: string) => { if (kind === 'Equally') return; const next = { ...vals, [p]: cleanAmount(text) }; setTyped({ ...typed, [kind]: next }); set({ typed: next }); };
  const goal = kind === 'Percent' ? 10000 : total, given = kind === 'Percent' ? sum(Object.fromEntries(people.map((p) => [p, toHundredths(vals[p] ?? '')]))) : kind === 'Amounts' ? sum(Object.fromEntries(people.map((p) => [p, toPaise(vals[p] ?? '')]))) : total;
  const left = goal - given, show = kind === 'Percent' ? percent : inr, equal = kind === 'Equally' ? sharesOf(form) ?? {} : {};
  const next = edit ? 'Use this split' : 'Review split', done = () => go(edit ? `/expense/${id}/edit` : '/add/review', { replace: edit });
  return (
    <Screen title="Split it" main="main g4" mainStyle={{ paddingTop: 0 }} header={<Top back={edit ? `/expense/${id}/edit` : '/add/who'} title="Split it">{!edit && <Step n={3} />}</Top>}
      footer={<><p aria-live="polite" className="f ac g2 p b7" style={{ color: left === 0 ? 'var(--action)' : left > 0 ? 'var(--pending)' : 'var(--owe)' }}><Icon name={left === 0 ? 'check' : left > 0 ? 'clock' : 'alert'} /><span>{left === 0 ? `${show(goal)} of ${show(goal)} assigned` : left > 0 ? `${show(left)} left to assign.${kind === 'Percent' ? ` That’s ${inr(Math.round(total * left / 10000))}.` : ''}` : `${show(-left)} over the total. Lower a share.`}</span></p><Btn disabled={left !== 0} onClick={done}>{next}</Btn></>}>
      <div className="fc ac"><div className="num big any" style={bigNumber(total)}><Money of={total} /></div><p className="p14 mut center">{form.title}, paid by {low(w, form.paidBy)}</p></div>
      <div role="group" aria-label="Split method" className="tabs">{(['Equally', 'Amounts', 'Percent'] as const).map((k) => <button key={k} type="button" aria-pressed={k === kind} onClick={() => pick(k)}>{k}</button>)}</div>
      <div className="fc">{people.map((p, i) => (
        <div key={p} className={'row' + (i < people.length - 1 ? ' bb' : '')}><Face of={person(w, p)} size={40} />
          <div className="grow"><div className="name">{kind === 'Equally' ? who(w, p) : <label htmlFor={'s' + p}>{who(w, p)}</label>}</div><div className="t13 mut">{kind === 'Equally' ? `1 of ${people.length} shares` : kind === 'Amounts' ? 'Custom amount' : inr(Math.round(total * toHundredths(vals[p] ?? '') / 10000))}</div></div>
          {kind === 'Equally' ? <Amount text={inr(equal[p] ?? 0)} ink="var(--text)" /> : <div className="fn" style={{ position: 'relative', width: 112 }}><span className="mut t16" style={{ position: 'absolute', top: 13, [kind === 'Amounts' ? 'left' : 'right']: 12 }}>{kind === 'Amounts' ? '₹' : '%'}</span><input id={'s' + p} className="input num right b7" inputMode="decimal" autoComplete="off" placeholder="0" value={vals[p] ?? ''} onChange={(e) => type(p, e.target.value)} style={{ padding: kind === 'Amounts' ? '0 12px 0 28px' : '0 30px 0 12px' }} /></div>}
        </div>))}</div>
      {edit && <Go to={`/expense/${id}/who`} replace look="line" icon="users">Change who shares it</Go>}
    </Screen>
  );
}

/* ---------- Step 4: review and save ---------- */

export function Review() {
  const w = useWorld(), go = useGo(), { form } = useForm(), [twin, setTwin] = useState(false), [failed, setFailed] = useState(false), shares = form && sharesOf(form);
  if (!form || !shares) return <Navigate to={form ? '/add/split' : '/home'} replace />;
  const g = findGroup(w, form.group)!, total = toPaise(form.amount), n = Object.keys(shares).length, mine = form.paidBy === w.me, even = form.split === 'Equally', spare = even ? total % n : 0;
  const people = inOrder(w, g), low0 = Math.floor(total / n), pic = mark(w, form), old = lookAlike(w, form), payerIn = !!shares[form.paidBy];
  const save = () => { if (!online()) { setTwin(false); setFailed(true); return; } addExpense(form); go('/add/done', { replace: true }); };
  const first = () => (old && !failed ? setTwin(true) : save());
  const line = (p: PersonId) => {
    const s = shares[p] ?? 0, me = p === w.me, paid = p === form.paidBy, extra = even && s > low0 ? s - low0 : 0;
    const text = extra ? `Includes ${extra} spare pais${extra > 1 ? 'e' : 'a'}` : !s && !paid ? 'Not included' : paid ? (s ? (me ? 'Your own share' : 'Own share') + ', already paid' : 'Paid, but not sharing') : me ? 'You will owe ' + who(w, form.paidBy) : 'Will owe ' + low(w, form.paidBy);
    if (!s && !paid) return { text, num: <div className="num right t16 b5 fn" style={{ color: 'var(--settled)' }}>No share</div> };
    const plain = paid || (!mine && !me);
    return { text, num: <Amount text={(plain ? '' : mine ? '+' : '−') + inr(s)} ink={plain ? 'var(--text)' : mine ? 'var(--owed)' : 'var(--owe)'} /> };
  };
  return (
    <Screen title="Review split" main="main g3" mainStyle={{ paddingTop: 0 }} header={<Top back="/add/split" title="Review split"><Step n={4} /></Top>}
      footer={failed ? <Btn icon="refresh" onClick={save}>Try again</Btn> : <>
        {spare > 0 && <div className="f g2 t14 mut" style={{ alignItems: 'flex-start', padding: 'var(--s3) var(--s4)', borderRadius: 'var(--r-card)', background: 'var(--bg)' }}><Icon name="help" /><span className="grow">{inr(total)} doesn’t split evenly by {n}. {spare === 1 ? `The spare paisa goes to ${payerIn ? 'whoever paid' : low(w, form.who[0])}.` : `The ${spare} spare paise go one at a time, starting with ${payerIn ? 'whoever paid' : low(w, form.who[0])}.`}</span></div>}
        <Btn onClick={first}>Save expense</Btn>{!spare && <Go to="/add" look="text">Edit details</Go>}</>}
      sheet={twin && old && <Sheet label="Possible repeat" title={/^grocer/i.test(form.title) ? 'Is this a second grocery run?' : `Is this a second “${form.title.trim()}”?`} onClose={() => setTwin(false)}>
        <p className="p mut">{g.name} already has one that looks the same.</p>
        <div className="card" style={{ background: 'var(--bg)' }}><div className="f ac g3" style={{ minHeight: 48, padding: 'var(--s2) 0' }}><Small>{mark(w, old)}</Small><div className="grow"><div className="name">{old.title}, {inr(old.amount)}</div><div className="t13 mut">{who(w, old.addedBy)} added it {toDay(old.at) === toDay(now()) ? 'today' : 'on ' + shortDay(old.at)} at {clockTime(old.at)}</div></div></div></div>
        <Btn onClick={save}>Save as a new expense</Btn><Go to={'/expense/' + old.id} look="line">Open the earlier one</Go><Go to="/add" look="text">Go back and edit</Go>
      </Sheet>}>
      {failed && <div role="alert" className="f g2 t14 fn" style={{ alignItems: 'flex-start', padding: 'var(--s3) var(--s4)', borderRadius: 'var(--r-card)', background: 'var(--owe-bg)', color: 'var(--owe)' }}><Icon name="wifi" /><span className="grow"><b>Couldn’t save.</b> Your details are still here. Check your connection, then try again.</span></div>}
      <div className="card fc g1" style={{ background: 'var(--bg)' }}>
        <div className="f ac g3"><Small>{pic}</Small><h2 className="h3 grow any">{form.title}</h2></div>
        <div className="num big any" style={bigNumber(total)}><Money of={total} /></div>
        <div className="f g3" style={{ paddingTop: 'var(--s2)' }}>{[['Paid by', who(w, form.paidBy)], ['Date', shortDay(form.date)], ['Group', g.name]].map(([k, v]) => <div key={k} className="grow"><div className="t12 mut">{k}</div><div className="t14 b7 any">{v}</div></div>)}</div>
      </div>
      <div className="fc">
        <div className="f ac wrap g3" style={{ minHeight: 40, rowGap: 0 }}><h2 className="h3 grow fit">Shares</h2><span className="num t14 b6 mut">{even ? `${inr(total)} ÷ ${n}${spare ? '' : ' = ' + inr(total / n)}` : form.split === 'Percent' ? 'By percent' : 'By amounts'}</span></div>
        <div className="fc" style={{ paddingTop: 'var(--s1)' }}>{people.map((p, i) => { const l = line(p); return <div key={p} className={'row' + (i < people.length - 1 ? ' bb' : '')} style={{ minHeight: 56 }}><Face of={person(w, p)} size={40} /><div className="grow"><div className="name">{who(w, p)}</div><div className="t13 mut">{l.text}</div></div>{l.num}</div>; })}</div>
      </div>
    </Screen>
  );
}
export const Small = ({ children }: { children: string }) => <span className="emoji" aria-hidden="true" style={{ width: 44, height: 44, fontSize: 22 }}>{children}</span>;

export function AddDone() {
  const w = useWorld(), last = useApp((s) => s.last), x = last?.kind === 'added' ? w.expenses.find((e) => e.id === last.expense) : undefined, { key } = useLocation();
  if (!last || !x) return <Navigate to="/home" replace />;
  const g = findGroup(w, x.group)!, mine = x.paidBy === w.me, my = x.shares[w.me] ?? 0, owe = Object.keys(x.shares).filter((p) => p !== x.paidBy), total = sum(Object.fromEntries(owe.map((p) => [p, x.shares[p]])));
  const alike = owe.every((p) => x.shares[p] === x.shares[owe[0]]);
  const story = !mine ? (my ? `You owe ${who(w, x.paidBy)} ${inr(my)} for ${x.title}.` : `You’re not sharing ${x.title}, so nothing changes for you.`) : !owe.length ? `Only you share ${x.title}, so nobody owes you.` : owe.length === 1 ? `${who(w, owe[0])} owes you ${inr(total)} for ${x.title}.` : alike ? `${countWord(owe.length)} friends each owe you ${inr(x.shares[owe[0]])} for ${x.title}.` : `${list(owe.map((p) => who(w, p)))} owe you ${inr(total)} for ${x.title}.`;
  const faces = mine ? owe.map((p) => ({ p, s: x.shares[p] })) : my ? [{ p: x.paidBy, s: -my }] : [];
  return (
    <Screen key={key} title="Expense added" main="fc g4" mainStyle={{ padding: '104px var(--s4) var(--s4)' }} footer={<><Go to={'/g/' + g.id} replace>Go to {g.name}</Go><Go to={'/add?group=' + g.id} replace look="text" icon="plus">Add another</Go></>}>
      <span className="f ac jc fn" aria-hidden="true" style={{ width: 88, height: 88, borderRadius: 'var(--r-card)', background: 'var(--tint)', fontSize: 44, lineHeight: 2 }}>{mark(w, x)}</span>
      <div className="fc g1"><h1 className="big" style={{ fontSize: 44, lineHeight: 1.1364 }}>Added.</h1><p className="p18 any">{story}</p></div>
      {faces.length > 0 && <div className="f ac wrap" style={{ gap: 'var(--s3) var(--s5)' }}>{faces.map(({ p, s }) => <div key={p} className="fc g2 ac"><Face of={person(w, p)} size={60} /><b className="num t16" style={{ color: ink(s) }}>{signed(s)}</b><span className="t13 mut" style={{ marginTop: -4 }}>{who(w, p)}</span></div>)}</div>}
      <Line /><BalanceMove group={g.name} was={last.was} now={last.now} />
    </Screen>
  );
}
