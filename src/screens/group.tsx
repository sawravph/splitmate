import { useState, type ReactNode } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { Icon } from '../components/Icon';
import { A, useOrigin } from '../components/nav';
import { photoAlt, photoUrl } from '../components/pictures';
import { Amount, Btn, Bullets, Emoji, Face, Faces, Go, Money, Note, PhotoHead, Screen, Sheet, Switch, Top } from '../components/ui';
import { shortDay, stamp } from '../domain/dates';
import { debts, memberIds, net, waitingFrom, counts } from '../domain/ledger';
import { ink, inr, signed } from '../domain/money';
import type { Group, Paise, PersonId } from '../domain/types';
import { METHOD, list, plural, upper, words } from '../domain/words';
import { claimPaid, leaveGroup, removeMember, setQuiet, undoRemove } from '../store/actions';
import { now } from '../store/clock';
import { useApp, useWorld } from '../store/store';
import { say } from '../store/toast';
import { dayAndPayer, effect, eventView, expensesIn, findGroup, grouped, inOrder, isSettled, lastPayment, low, mark, myDebts, person, stand, story, timeHeading, total, who, type EventView } from '../store/view';
import { copyText, joined } from './groups';
import type { World } from '../store/seed';

function useGroup() {
  const { id = '' } = useParams(), w = useWorld(), g = findGroup(w, id);
  return { w, g: g && memberIds(g).includes(w.me) ? g : undefined };
}
function Tabs({ g, on }: { g: Group; on: 'Expenses' | 'Balances' | 'Activity' }) {
  const nav = useNavigate();
  return <div role="group" aria-label="Group view" className="tabs">{(['Expenses', 'Balances', 'Activity'] as const).map((t) => <button key={t} type="button" aria-pressed={t === on} onClick={() => void nav(`/g/${g.id}${t === 'Expenses' ? '' : '/' + t.toLowerCase()}`, { replace: true })}>{t}</button>)}</div>;
}

/** Every row the lists use: picture, title, one line, and what it means for you. */
export function ExpenseRow({ w, id, sub, last, small }: { w: World; id: string; sub: string; last?: boolean; small?: boolean }) {
  const x = w.expenses.find((e) => e.id === id)!, e = effect(w, x), done = isSettled(w, x.group), onWay = e.v < 0 && waitingFrom(w, x.group, w.me).length > 0 && (net(w, x.group, w.me)[w.me] ?? 0) >= 0;
  return (
    <A to={'/expense/' + id} className={`plain row${small ? ' r60' : ''}${last ? '' : ' bb'}`}>
      <Emoji>{mark(w, x)}</Emoji><div className="grow"><div className="name">{x.title}</div><div className="t13 mut">{sub}</div></div>
      {done ? <Amount text="₹0" word="Settled" ink="var(--settled)" /> : onWay ? <Amount text={inr(-e.v)} word="your share" ink="var(--text)" /> : <Amount text={e.text} ink={e.ink} />}
    </A>
  );
}

export function GroupHome() {
  const { w, g } = useGroup(), back = useOrigin(['/home', '/groups', '/activity'], '/groups');
  if (!g) return <Navigate to="/groups" replace />;
  const mine = g.owner === w.me, all = expensesIn(w, g.id), claims = w.payments.filter((p) => p.group === g.id && p.status === 'waiting' && p.from === w.me);
  const tools = <>{mine && <A to={`/g/${g.id}/invite`} aria-label="Invite friends" className="back onphoto"><Icon name="userPlus" size={22} /></A>}<A to={`/g/${g.id}/members`} aria-label="Members and settings" className="back onphoto"><Icon name="settings" size={22} /></A></>;
  const faces = <Faces of={inOrder(w, g).map((p) => person(w, p))} size={36} />;
  if (!all.length && !w.payments.some((p) => p.group === g.id)) return (
    <Screen title={g.name} tone="photo" nav="groups" main="main g6" mainStyle={{ paddingTop: 'var(--s4)' }} header={<PhotoHead photo={g.photo} height={188} back={back}>{tools}</PhotoHead>}>
      <div className="f ac g3"><h1 className="h32 grow">{g.name}</h1>{faces}</div>
      <div className="fc g1"><h2 className="h2">No expenses yet</h2><p className="p mut">Add the first one. Everyone in {g.name} will see it.</p><Go to={'/add?group=' + g.id} icon="plus" style={{ marginTop: 'var(--s4)' }}>Add expense</Go></div>
    </Screen>
  );
  const s = stand(w, g.id), open = debts(w, g.id, w.me), mineDebts = myDebts(w, g.id), owe = mineDebts.filter((d) => d.from === w.me), even = Object.values(net(w, g.id, w.me)).every((x) => x === 0);
  const waitFor = list([...new Set(claims.map((c) => who(w, c.to)))]), last = lastPayment(w, g.id);
  const waiting = s.wait > 0, settled = even && !waiting;
  return (
    <Screen title={g.name} tone="photo" nav="groups" main="main nav g3" mainStyle={{ paddingTop: 'var(--s4)' }} header={<PhotoHead photo={g.photo} height={172} back={back}>{tools}</PhotoHead>}>
      <div className="f ac g3"><h1 className="h28 grow">{g.name}</h1>{faces}</div>
      <div className="fc g1">
        <div className="f wrap g3" style={{ alignItems: 'flex-end' }}>
          <div className="grow fit" style={{ color: waiting ? 'var(--pending)' : s.ink }}>
            <div className="t14 b6 f ac g2">{waiting ? <><Icon name="clock" size={18} /><span>Waiting for {waitFor} to check</span></> : settled ? <><Icon name="check" size={18} /><span>Everyone’s settled</span></> : <span>{owe.length === 1 ? 'You owe ' + who(w, owe[0].to) : s.x === 0 ? 'You’re settled' : s.word}</span>}</div>
            <div className="num big" style={{ fontSize: 48, lineHeight: 1.1459, marginTop: waiting || settled ? 'var(--s1)' : undefined }}><Money of={waiting ? s.wait : s.x} /></div>
          </div>
          {owe.length === 1 ? <Go small to={`/pay/${owe[0].to}?group=${g.id}`}>Pay {who(w, owe[0].to)}</Go> : open.length > 0 && !waiting && <Go small to="/settle">Settle up</Go>}
        </div>
        <p className="p14 mut">{waiting ? (s.x < 0 ? `${waitFor} still needs to check it arrived. You also owe ${inr(s.x)}.` : `You’re settled once ${waitFor} says your ${inr(s.wait)} arrived.`) : settled && last ? `The last payment was on ${shortDay(last.date)}.` : story(w, g.id)}</p>
      </div>
      <Tabs g={g} on="Expenses" />
      <div className="fc">
        {all.map((x, i) => <ExpenseRow key={x.id} w={w} id={x.id} sub={dayAndPayer(w, x)} last={i === all.length - 1 && !claims.length} />)}
        {claims.map((p, i) => <A key={p.id} to="/history" className={'plain row' + (i < claims.length - 1 ? ' bb' : '')}><Face of={person(w, w.me)} size={48} /><div className="grow"><div className="name">You paid {who(w, p.to)}</div><div className="t13 mut">{shortDay(p.date)}, {METHOD[p.method].low}</div></div><Amount text={inr(p.amount)} word="Waiting" ink="var(--pending)" /></A>)}
      </div>
      {settled && last && <Go to="/history" look="line">See past payments</Go>}
    </Screen>
  );
}

const GroupTop = ({ g }: { g: Group }) => <Top back={useOrigin(['/home', '/groups', '/activity'], '/groups')} title={g.name} sub={plural(g.members.length, 'member')}><A to={`/g/${g.id}/members`} aria-label="Members and settings" className="tool"><Icon name="settings" size={22} /></A></Top>;

export function Balances() {
  const { w, g } = useGroup();
  if (!g) return <Navigate to="/groups" replace />;
  const n = net(w, g.id, w.me), who0 = [...inOrder(w, g), ...g.past.filter((p) => n[p])], top = Math.max(1, ...Object.values(n).map(Math.abs)), plan = debts(w, g.id, w.me);
  const ex = w.expenses.filter((x) => x.group === g.id), ps = w.payments.filter((p) => p.group === g.id && counts(p, w.me)), waits = waitingFrom(w, g.id, w.me);
  const order = [...who0].sort((a, b) => (n[b] > 0 ? 1 : 0) - (n[a] > 0 ? 1 : 0) || (n[b] === 0 ? 1 : 0) - (n[a] === 0 ? 1 : 0));
  const all = total(Object.values(n).filter((x) => x > 0)), owe = plan.filter((d) => d.from === w.me), back = total(ps.filter((p) => p.to === w.me).map((p) => p.amount));
  const calc = (p: PersonId) => {
    const paid = total(ex.filter((x) => x.paidBy === p).map((x) => x.amount)), share = total(ex.map((x) => x.shares[p] ?? 0)), gave = total(ps.filter((x) => x.from === p).map((x) => x.amount)), got = total(ps.filter((x) => x.to === p).map((x) => x.amount));
    return (gave && !paid ? `Paid back ${inr(gave)}` : `Paid ${inr(paid)}${gave ? ' + ' + inr(gave) : ''}`) + ` − share ${inr(share)}` + (got ? ` − ${inr(got)} back` : '');
  };
  return (
    <Screen title={g.name + ' balances'} nav="groups" main="main nav g2" header={<GroupTop g={g} />}>
      <Tabs g={g} on="Balances" />
      {all > 0 && <div className="f t13 b6" aria-hidden="true" style={{ lineHeight: '15px' }}><span className="right" style={{ flex: 1, paddingRight: 'var(--s3)', color: 'var(--owe)' }}>Owes the group</span><span style={{ flex: 1, paddingLeft: 'var(--s3)', color: 'var(--owed)' }}>Is owed</span></div>}
      <div className="fc">
        {order.map((p, i) => {
          const x = n[p] ?? 0, me = p === w.me, late = me && x === 0 && waits.length > 0, pays = plan.filter((d) => d.from === p), wide = Math.round(Math.abs(x) / top * 100) + '%';
          const word = x > 0 ? (me ? 'you are owed' : 'is owed') : x < 0 ? (me ? 'you owe' : 'owes') : late ? 'waiting' : 'settled';
          const num = <Amount text={signed(x)} word={word} ink={late ? 'var(--pending)' : ink(x)} />, name = <div className="name">{who(w, p)}{g.past.includes(p) && <span className="t13 mut b4"> (left)</span>}</div>;
          const line = i < order.length - 1 ? ' bb' : '';
          return all === 0 ? <div key={p} className={'row' + line} style={{ minHeight: 68 }}><Face of={person(w, p)} size={40} /><div className="grow">{name}<div className="t13 mut">{calc(p)}</div></div>{num}</div> : (
            <div key={p} className={'fc g2' + line} style={{ padding: 'var(--s3) 0' }}>
              <div className="f ac g3"><Face of={person(w, p)} size={40} /><div className="grow">{name}<div className="num t13 mut">{calc(p)}</div>{pays.length > 0 && <div className="num t13">To pay: {pays.map((d) => `${inr(d.amount)} to ${low(w, d.to)}`).join(', ')}</div>}</div>{num}</div>
              <div className="f ac" style={{ gap: 2 }} aria-hidden="true">
                <span className="f" style={{ flex: 1, justifyContent: 'flex-end' }}>{x < 0 && <span style={{ width: wide, height: 16, borderRadius: 'var(--r-pill)', background: 'var(--owe)' }} />}</span>
                <span style={{ width: 2, height: 24, background: 'var(--text)' }} />
                <span className="f" style={{ flex: 1 }}>{x > 0 && <span style={{ width: wide, height: 16, borderRadius: 'var(--r-pill)', background: 'var(--action)' }} />}</span>
              </div>
            </div>);
        })}
      </div>
      {waits.length > 0 && <div style={{ marginTop: 'var(--s2)' }}><Note icon="clock" tone="wait">{inr(total(waits.map((p) => p.amount)))} is waiting for {list([...new Set(waits.map((p) => who(w, p.to)))])} to check.</Note></div>}
      {all > 0 && !(waits.length && !owe.length && (n[w.me] ?? 0) === 0) ? <><p className="p14 mut">{inr(all)} is owed and {inr(all)} is to be paid, so it adds up.</p>
        {owe.length === 1 ? <Go to={`/pay/${owe[0].to}?group=${g.id}`}>Pay {who(w, owe[0].to)} {inr(owe[0].amount)}</Go> : <Go to="/settle">Settle up</Go>}</>
        : !waits.length && <div className="f g2 t14 b6" style={{ alignItems: 'flex-start', marginTop: 'var(--s2)', padding: 'var(--s3) var(--s4)', borderRadius: 'var(--r-input)', background: 'var(--tint)', color: 'var(--forest)' }}><Icon name="check" /><span>{back ? `All ${inr(back)} came back to you, so nobody owes anything.` : 'Everyone’s settled, so nobody owes anything.'}</span></div>}
    </Screen>
  );
}

/* ---------- Activity rows, also used by the Activity tab ---------- */

export function EventRow({ w, e, last }: { w: World; e: EventView; last?: boolean }) {
  const inside = (
    <><Face of={person(w, e.face)} size={44} /><div className="grow"><div className="f g2"><span className="name grow">{e.title}</span><span className="t13 mut fn" style={{ lineHeight: 1.6924 }}>{stamp(e.at, now())}</span></div>
      <div className="t13 mut any">{e.sub}</div>{e.from !== undefined && <div className="num f ac g2 t14" style={{ marginTop: 'var(--s1)' }}><span className="mut"><span className="sr">From </span><s>{inr(e.from)}</s></span><span className="mut f"><Icon name="arrowR" size={16} /></span><b><span className="sr">to </span>{inr(e.to as Paise)}</b></div>}</div></>
  );
  const cls = 'f g3' + (last ? '' : ' bb'), style = { padding: '10px 0', color: 'var(--text)' };
  return e.link ? <A to={e.link} className={'plain ' + cls} style={style}>{inside}</A> : <div className={cls} style={style}>{inside}</div>;
}
export function GroupActivity() {
  const { w, g } = useGroup();
  if (!g) return <Navigate to="/groups" replace />;
  const events = w.log.filter((e) => e.group === g.id).sort((a, b) => b.at - a.at).map((e) => eventView(w, e, true));
  return (
    <Screen title={g.name + ' activity'} nav="groups" main="main nav g2" header={<GroupTop g={g} />}>
      <Tabs g={g} on="Activity" />
      <div className="fc">{grouped(events, (e) => timeHeading(e.at)).map(([title, list0]) => <section key={title} className="fc"><h2 className="h3" style={{ paddingTop: 'var(--s3)' }}>{title}</h2>{list0.map((e, i) => <EventRow key={e.id} w={w} e={e} last={i === list0.length - 1} />)}</section>)}</div>
    </Screen>
  );
}

/* ---------- Members and leaving ---------- */

type Open = null | { kind: 'options' | 'remove' | 'owner' | 'locked'; who: PersonId } | { kind: 'leave' | 'payLeave' | 'openLeave' };
const Faces2 = ({ w, a, b }: { w: World; a: PersonId; b?: PersonId }) => <Faces of={[a, ...(b ? [b] : [])].map((p) => person(w, p))} size={48} />;

export function Members() {
  const { w, g } = useGroup(), nav = useNavigate(), id = g?.id ?? '';
  const back = useOrigin([`/g/${id}`, `/g/${id}/balances`, `/g/${id}/activity`], `/g/${id}`);
  const [open, setOpen] = useState<Open>(null), [heir, setHeir] = useState(''), [copied, setCopied] = useState(false);
  if (!g) return <Navigate to="/groups" replace />;
  const mine = g.owner === w.me, owner = person(w, g.owner), ow = words(owner), shut = () => setOpen(null), others = inOrder(w, g).filter((p) => p !== w.me);
  const order = [g.owner, ...inOrder(w, g).filter((p) => p !== g.owner)], n = net(w, g.id), bal = net(w, g.id, w.me)[w.me] ?? 0;
  const iOwe = myDebts(w, g.id).filter((d) => d.from === w.me), first = iOwe[0], owed = inr(bal);
  const leave = (paid = false) => { leaveGroup(g.id, mine && others.length ? heir : undefined, paid); void nav('/left', { replace: true }); };
  const rest = [`You won’t see new ${g.name} expenses.`, 'You’ll need a new invite to come back.'];

  let sheet: ReactNode = null;
  if (open?.kind === 'options') {
    const p = person(w, open.who);
    sheet = <Sheet key="options" title={p.name} onClose={shut}><div className="fc g2"><Go to={'/chat/' + p.id} look="line" icon="message">Message {p.name}</Go><Btn look="dangerline" icon="userX" onClick={() => setOpen({ kind: 'remove', who: p.id })}>Remove from {g.name}</Btn><Btn look="text" onClick={shut}>Cancel</Btn></div></Sheet>;
  } else if (open?.kind === 'remove') {
    const p = person(w, open.who), x = n[p.id] ?? 0, t = words(p), at = g.members.findIndex((m) => m.id === p.id), member = g.members[at], they = t.sub === 'they';
    sheet = <Sheet key="remove" label={'Remove ' + p.name} title={`Remove ${p.name} from ${g.name}?`} onClose={shut}>
      <Bullets of={[x < 0 ? `${upper(t.sub)} still owe${they ? '' : 's'} ${inr(x)}. That stays open.` : x > 0 ? `${upper(t.sub)} ${they ? 'are' : 'is'} still owed ${inr(x)}. That stays open.` : `${upper(t.sub)} ${they ? 'are' : 'is'} settled, so nothing stays open.`, `${upper(t.sub)} won’t see new ${g.name} expenses.`, 'Past expenses stay as they are.']} />
      <div className="fc g2"><Btn look="danger" onClick={() => { shut(); removeMember(g.id, p.id); say(`${p.name} is no longer in ${g.name}.`, () => undoRemove(g.id, p.id, at, member.joined)); }}>Remove {p.name}</Btn><Btn look="text" onClick={shut}>Keep {t.obj}</Btn></div>
    </Sheet>;
  } else if (open?.kind === 'locked') {
    const p = person(w, open.who), t = words(p);
    sheet = <Sheet label="No permission" onClose={shut} title={<div className="f ac g3"><span className="f ac jc fn" style={{ width: 52, height: 52, borderRadius: 'var(--r-input)', background: 'var(--bg)' }}><Icon name="lock" size={26} /></span><h2 className="h2 grow">Only {owner.name} can remove members</h2></div>}>
      <p className="p mut">{owner.name} owns {g.name}, so changes to members go through {ow.obj}. Ask {ow.obj} to remove {p.name} if {t.sub === 'they' ? 'they’ve' : t.sub + '’s'} left.</p>
      <Go to={'/chat/' + owner.id} icon="send">Message {owner.name}</Go><Btn look="text" onClick={shut}>Close</Btn>
    </Sheet>;
  } else if (open?.kind === 'leave' && mine && others.length) {
    sheet = <Sheet key="heir" label={'Leave ' + g.name} title={`Who should own ${g.name} after you?`} onClose={shut}>
      <p className="p mut">{bal > 0 ? `You’re still owed ${owed}. That stays open after you leave.` : bal < 0 ? `You still owe ${owed}. That stays open after you leave.` : 'You’re settled, so nothing stays open.'}</p>
      <div role="radiogroup" aria-label="New owner" className="fc g2">{others.map((p) => <button key={p} type="button" role="radio" aria-checked={heir === p} onClick={() => setHeir(p)} className="f ac g3" style={{ minHeight: 60, padding: 'var(--s2) var(--s3)', textAlign: 'left', borderRadius: 'var(--r-card)', border: `1.5px solid ${heir === p ? 'var(--action)' : 'var(--border)'}`, background: heir === p ? 'var(--tint)' : 'var(--surface)' }}><Face of={person(w, p)} size={40} /><span className="b7 grow">{who(w, p)}</span>{heir === p && <Icon name="check" />}</button>)}</div>
      <div className="fc g2"><Btn look="danger" disabled={!heir} onClick={() => leave()}>{heir ? `Leave ${g.name}` : 'Choose an owner first'}</Btn><Btn look="text" onClick={shut}>Stay in {g.name}</Btn></div>
    </Sheet>;
  } else if (open?.kind === 'leave' && first) {
    const upi = person(w, first.to).upi;
    sheet = <Sheet key="leaveOwe" label={'Leave ' + g.name} title={`Settle ${owed} before you leave?`} onClose={shut}>
      {iOwe.map((d) => <div key={d.to} className="f ac g3"><Faces2 w={w} a={w.me} b={d.to} /><span className="grow b7">You owe {who(w, d.to)}</span><Amount text={inr(d.amount)} ink="var(--owe)" /></div>)}
      <p className="p mut">If you leave now, the {owed} stays open. {list(others.map((p) => who(w, p)))} can still see past expenses.</p>
      <div className="fc g2">{iOwe.length === 1 && upi ? <Btn onClick={() => setOpen({ kind: 'payLeave' })}>Pay {owed} and leave</Btn> : <Go to="/settle">Settle up first</Go>}<Btn look="dangerline" onClick={() => setOpen({ kind: 'openLeave' })}>Leave with {owed} open</Btn><Btn look="text" onClick={shut}>Stay in {g.name}</Btn></div>
    </Sheet>;
  } else if (open?.kind === 'payLeave' && first) {
    const to = person(w, first.to);
    sheet = <Sheet key="payLeave" label={`Pay ${to.name}, then leave`} title={`Pay ${to.name} ${owed}, then leave?`} onClose={shut}>
      <ol style={{ margin: 0, padding: '0 0 0 20px', fontSize: 16, lineHeight: 1.625 }}><li>Copy {to.name}’s UPI ID.</li><li>Pay {owed} in your own UPI app.</li><li>Come back here and tell us you’ve paid.</li></ol>
      <div className="f ac g3" style={{ padding: 'var(--s3) var(--s3) var(--s3) var(--s4)', borderRadius: 'var(--r-card)', background: 'var(--bg)' }}><div className="grow"><div className="t13 mut">{to.name}’s UPI ID</div><div className="p b7 any">{to.upi}</div></div><button type="button" className="f ac g2 t14 b7 fn" style={{ minHeight: 44, padding: '0 var(--s4)', borderRadius: 'var(--r-pill)', background: 'var(--surface)', color: 'var(--action)' }} onClick={async () => setCopied(await copyText(to.upi!))}><Icon name="copy" size={18} /><span>{copied ? 'Copied' : 'Copy'}</span></button></div>
      <div className="fc g2"><Btn onClick={() => { claimPaid({ to: to.id, group: g.id, amount: first.amount, method: 'UPI' }); leave(true); }}>I’ve paid. Leave {g.name}</Btn><Btn look="text" onClick={shut}>Not yet, stay in {g.name}</Btn></div>
    </Sheet>;
  } else if (open?.kind === 'openLeave' || open?.kind === 'leave') {
    const lines = bal < 0 ? [`You’ll still owe ${list(iOwe.map((d) => who(w, d.to)))} ${owed}.`, ...rest] : bal > 0 ? [`You’re still owed ${owed}. That stays open.`, ...rest] : ['You’re settled, so nothing stays open.', ...rest];
    sheet = <Sheet key="leaveCheck" label={bal < 0 ? `Leave with ${owed} open` : 'Leave ' + g.name} title={bal < 0 ? `Leave with ${owed} still open?` : `Leave ${g.name}?`} onClose={shut}>
      <Bullets of={lines} /><div className="fc g2"><Btn look="danger" onClick={() => leave()}>{bal < 0 ? `Yes, leave ${g.name}` : `Leave ${g.name}`}</Btn><Btn look="text" onClick={bal < 0 ? () => setOpen({ kind: 'leave' }) : shut}>{bal < 0 ? 'Go back' : `Stay in ${g.name}`}</Btn></div>
    </Sheet>;
  }
  const line = { width: '100%', minHeight: 52, color: 'var(--text)', fontSize: 16 };
  return (
    <Screen title="Members" main="main g4" toastAt={24} header={<Top back={back} title="Members" sub={g.name} />} sheet={sheet}>
      <div className="fc">{order.map((p, i) => {
        const q = person(w, p), me = p === w.me, own = p === g.owner;
        return <div key={p} className={'row r60' + (i < order.length - 1 ? ' bb' : '')}><Face of={q} size={40} /><div className="grow"><div className="name">{q.name}</div><div className="t13 mut">{me ? (own ? 'You, group owner' : 'You') : own ? 'Group owner' : joined(g, p)}</div></div>
          {!me && own && <A to={'/chat/' + p} aria-label={'Message ' + q.name} className="tool"><Icon name="message" size={22} /></A>}
          {!me && !own && <button type="button" className="tool" aria-label={'Options for ' + q.name} onClick={() => setOpen({ kind: mine ? 'options' : 'locked', who: p })}><Icon name="dots" size={22} /></button>}</div>;
      })}</div>
      {mine && <Go to={`/g/${g.id}/invite`} look="line" icon="userPlus">Invite a friend</Go>}
      <div className="fc">
        <div className="sechead"><h2 className="h3">Group settings</h2></div>
        {mine && <A to={`/g/${g.id}/edit`} className="plain f ac g3 b6 bb" style={line}><Icon name="pencil" /><span className="grow">Edit name and picture</span><Icon name="chevR" /></A>}
        <div className="f ac g3 b6 bb" style={line}><Icon name="bell" /><span id="lbell" className="grow">Group notifications</span><Switch labelledBy="lbell" on={!w.quiet[g.id]} onChange={(on) => setQuiet(g.id, !on)} /></div>
        <button type="button" className="f ac g3 b6" style={{ ...line, textAlign: 'left' }} onClick={() => { setHeir(''); setCopied(false); setOpen({ kind: 'leave' }); }}><Icon name="door" /><span className="grow">Leave group</span><Icon name="chevR" /></button>
      </div>
      <p className="p14 mut">{mine ? `Only you can remove members or edit ${g.name}, because you own the group.` : `Only ${owner.name} can invite or remove members, or edit ${g.name}, because ${ow.sub} own${ow.sub === 'they' ? '' : 's'} the group.`}</p>
    </Screen>
  );
}

export function Left() {
  const w = useWorld(), last = useApp((s) => s.last), g = last?.kind === 'left' ? findGroup(w, last.group) : undefined;
  if (!last || !g) return <Navigate to="/groups" replace />;
  const x = last.now, owing = myDebts(w, g.id), pay = last.paid ? w.payments.find((p) => p.group === g.id && p.from === w.me && p.status === 'waiting') : undefined, to = last.other;
  const text = last.owner ? 'Everyone can see who owns the group now.' : pay ? `You told us you paid ${who(w, pay.to)} before you left.` : x !== 0 ? `${list(memberIds(g).map((p) => who(w, p))) || 'Nobody else'} can see that you left.` : 'You were settled, so there’s nothing left to pay.';
  const strip = (faces: PersonId[], title: string, num: string, color: string) => <div className="f ac g3" style={{ padding: 'var(--s3) 0', borderTop: '1px solid var(--border)', borderBottom: '1px solid var(--border)' }}><Faces of={faces.map((p) => person(w, p))} size={48} /><span className="grow b7">{title}</span><span className="num b7" style={{ color }}>{num}</span></div>;
  return (
    <Screen title={`You’ve left ${g.name}`} main="fc g5" mainStyle={{ padding: '88px var(--s4) var(--s4)' }}
      footer={<><Go to="/groups" replace>Go to my groups</Go>{x < 0 && to && !pay ? <Go to={`/pay/${to}?group=${g.id}`} look="text">Pay {who(w, to)} {inr(last.amount ?? x)}</Go> : x > 0 ? <Go to="/settle" look="text">Go to Settle up</Go> : <Go to="/history" look="text">View payment history</Go>}</>}>
      <img src={photoUrl(g.photo)} alt={photoAlt(g.photo)} style={{ width: '100%', height: 176, borderRadius: 'var(--r-card)' }} />
      <div className="fc g1"><h1 className="big bal" style={{ fontSize: 40, lineHeight: 1.15 }}>You’ve left {g.name}.</h1><p className="p18">{text}</p></div>
      {pay ? <>{strip([w.me, pay.to], `You paid ${who(w, pay.to)}`, inr(pay.amount), 'var(--text)')}<Note icon="clock" tone="wait">Waiting for {who(w, pay.to)} to check it arrived.</Note><p className="p14 mut">If it hasn’t arrived, the {inr(pay.amount)} opens again and we’ll tell you.</p></>
        : x > 0 ? <>{strip(owing.map((d) => d.from), 'You are still owed', signed(x), 'var(--owed)')}<p className="p mut">You can record their payments any time from Settle up.</p></>
          : x < 0 ? <>{strip([w.me, ...(to ? [to] : [])], `You still owe ${to ? who(w, to) : 'the group'}`, inr(x), 'var(--owe)')}<p className="p mut">You can pay it any time from Settle up.</p></> : null}
    </Screen>
  );
}
