import { useEffect, useState, type ReactNode } from 'react';
import { Navigate, useParams, useSearchParams } from 'react-router-dom';
import qrcode from 'qrcode-generator';
import { Icon } from '../components/Icon';
import { A, BackLink, useGo, useOrigin } from '../components/nav';
import { BalanceMove, DateField, DateSheet, Facts, FromTo, Line } from '../components/parts';
import { Amount, Btn, Face, Faces, Go, Money, Screen, Sheet, Top } from '../components/ui';
import { monthName, shortDay, toDay } from '../domain/dates';
import { debts, lockedExpenses, owedBetween, waitingFrom } from '../domain/ledger';
import { cleanAmount, dig, inr, ink, plain, signed, toPaise } from '../domain/money';
import type { Debt, Method, Paise, Payment, PersonId } from '../domain/types';
import { METHOD, upper, words } from '../domain/words';
import { answerClaim, askForUpi, canNudge, claimPaid, nudge, online, openClaims, openFrom, recordReceived } from '../store/actions';
import { now } from '../store/clock';
import type { World } from '../store/seed';
import { setApp, useApp, useWorld, world } from '../store/store';
import { say } from '../store/toast';
import { findGroup, grouped, low, person, seenGroups, stand, total, who } from '../store/view';
import gpay from '../assets/apps/gpay.png';
import phonepe from '../assets/apps/phonepe.png';
import paytm from '../assets/apps/paytm.png';
import bhim from '../assets/apps/bhim.png';
import { copyText } from './groups';
import { Notifications } from './home';

const OFFLINE = 'Couldn’t save. Check your connection, then try again.';
const you = (w: World, p: PersonId) => ({ of: person(w, p), name: who(w, p) });
const name = (w: World, g: string) => findGroup(w, g)?.name ?? '';

/* ---------- Settle up ---------- */

type Kind = 'rec' | 'chk' | 'pay' | 'they' | 'wait';
interface Row { key: string; from: PersonId; to: PersonId; amount: Paise; kind: Kind; claim?: string }
function boards(w: World) {
  return seenGroups(w).map((g) => {
    const rows: Row[] = [], seen = new Set<string>();
    const add = (d: Pick<Debt, 'from' | 'to' | 'amount'>, kind: Kind, claim?: string) => rows.push({ ...d, key: kind + d.from + d.to + (claim ?? ''), kind, claim });
    for (const d of debts(w, g.id, w.me)) {
      let left = d.amount;
      if (d.to === w.me) for (const c of openClaims(w, g.id).filter((q) => q.from === d.from)) { add(c, 'chk', c.id); seen.add(c.id); left -= c.amount; }
      if (left > 0) add({ ...d, amount: left }, d.to === w.me ? 'rec' : d.from === w.me ? 'pay' : 'they');
    }
    for (const c of openClaims(w, g.id)) if (!seen.has(c.id)) add(c, 'chk', c.id);
    for (const p of waitingFrom(w, g.id, w.me)) add(p, 'wait', p.id);
    return { g, rows };
  }).filter((b) => b.rows.some((r) => r.kind !== 'they'));
}
export function SettleUp({ confirm }: { confirm?: boolean }) {
  const w = useWorld(), pay = useApp((s) => s.pay), go = useGo(), all = boards(w);
  const back = useOrigin(['/home', '/left', '/profile/delete', /^\/g\/[^/]+(\/balances|\/members)?$/, '/history'], '/home');
  if (confirm && (!pay?.amount || pay.to !== w.me)) return <Navigate to="/settle" replace />;
  const text = (r: Row) => (r.kind === 'chk' ? `${who(w, r.from)} says ${words(person(w, r.from)).sub} paid you` : r.kind === 'wait' ? `You paid ${who(w, r.to)}` : `${who(w, r.from)} pay${r.from === w.me ? '' : 's'} ${low(w, r.to)}`);
  const pick = (r: Row, g: string) => () => setApp({ pay: { from: r.from, to: r.to, group: g } });
  const tool = (r: Row, g: string) => r.kind === 'rec' ? <Rec to="/settle/record" label={`Record ${who(w, r.from)}’s payment`} onClick={pick(r, g)}>Record</Rec> : r.kind === 'chk' ? <Rec to={'/arrived/' + r.claim} label={`Check ${who(w, r.from)}’s payment`}>Check</Rec>
    : r.kind === 'pay' ? <Rec solid to={`/pay/${r.to}?group=${g}`} label={'Pay ' + who(w, r.to)}>Pay</Rec> : r.kind === 'they' ? <span className="t13 mut right fn">They settle<br />this one</span> : <span className="t13 b6 right fn" style={{ color: 'var(--pending)' }}>Waiting for<br />{who(w, r.to)}</span>;
  let sheet: ReactNode = null;
  if (confirm && pay?.amount) {
    const p = person(w, pay.from), owed = openFrom(w, pay.group, pay.from), left = owed - pay.amount, paid = inr(pay.amount);
    const save = () => { if (!online()) return say(OFFLINE); recordReceived({ from: pay.from, group: pay.group, amount: pay.amount!, method: pay.method ?? 'UPI', date: pay.date ?? toDay(now()) }); go('/settle/done', { replace: true }); };
    sheet = <Sheet label="Confirm payment" title={`Did ${p.name} pay you ${paid}?`} onClose={() => go('/settle/record', { replace: true })}>
      <FromTo from={you(w, pay.from)} to={you(w, w.me)} />
      <Facts of={[['Paid with', `${METHOD[pay.method ?? 'UPI'].name}, ${shortDay(pay.date ?? toDay(now()))}`], [`${p.name} owed you`, inr(owed)], ['Still open after this', inr(Math.max(0, left)), left > 0 ? 'var(--pending)' : undefined]]} />
      <p className="p14 mut">This only keeps a record. SplitMate doesn’t move money.</p>
      <div className="fc g1"><Btn onClick={save}>Yes, record {paid}</Btn><Go to="/settle/record" replace look="text">Change amount</Go></div>
    </Sheet>;
  }
  return (
    <Screen title="Settle up" nav="groups" main="main nav g3" mainStyle={{ paddingTop: 0 }} sheet={sheet} header={<Top back={back} title="Settle up"><A to="/history" aria-label="Payment history" className="tool"><Icon name="history" size={22} /></A></Top>}>
      <p className="p mut">Pay in your own UPI app, or record a payment. SplitMate never holds your money.</p>
      {all.map(({ g, rows }) => <section key={g.id} className="fc"><div className="sechead"><h2 className="h3 any">{g.name}</h2></div>
        {rows.map((r, i) => <div key={r.key} className={'f ac wrap g3' + (i < rows.length - 1 ? ' bb' : '')} style={{ minHeight: i < rows.length - 1 ? 89 : 88, rowGap: 'var(--s1)', alignContent: 'center' }}><Faces of={[person(w, r.from), person(w, r.to)]} size={52} /><div className="grow" style={{ minWidth: 'min-content' }}><div className="t14 b6 any">{text(r)}</div><div className="num big any" style={{ fontSize: dig(r.amount).length > 8 ? 20 : 28, lineHeight: dig(r.amount).length > 8 ? 1.6 : 1.1429 }}><Money of={r.amount} /></div></div>{tool(r, g.id)}</div>)}</section>)}
      {!all.length && <p className="p b6">Nobody owes anyone. You’re all settled.</p>}
    </Screen>
  );
}
const Rec = ({ to, label, solid, onClick, children }: { to: string; label: string; solid?: boolean; onClick?: () => void; children: string }) => <A to={to} aria-label={label} onClick={onClick} className={`btn small ${solid ? 'main1' : 'line'}`}><span>{children}</span></A>;

/* ---------- Amount with All and Half ---------- */

interface PadProps { label: string; owed: Paise; value: string; onText: (t: string) => void; full: string; over: (x: string) => string; bar?: boolean; wide: number; quiet?: boolean }
function readPad(value: string, owed: Paise) { const x = toPaise(value); return { x, left: owed - x, ok: x > 0 && x <= owed }; }
function Pad({ label, owed, value, onText, full, over, bar, wide, quiet }: PadProps) {
  const { x, left, ok } = readPad(value, owed), size = value.length > 6 ? 36 : 52;
  const msg = x <= 0 ? 'Enter an amount above ₹0.' : left < 0 ? over(inr(left)) : left === 0 ? full : `${inr(left)} will still be open.`;
  const tone = !ok ? ['var(--owe)', 'alert'] as const : left ? ['var(--pending)', 'clock'] as const : ['var(--action)', 'check'] as const;
  const message = <div aria-live="polite" id="padmsg"><p className="f ac jc g2 t14 b6" style={{ color: tone[0] }}><Icon name={tone[1]} size={18} /><span>{msg}</span></p></div>;
  const pill = (text: string, v: Paise) => <button type="button" className="t14 b7" onClick={() => onText(plain(v))} style={{ minHeight: 44, padding: '0 var(--s4)', border: '1px solid var(--text-muted)', borderRadius: 'var(--r-pill)', background: 'var(--surface)', color: 'var(--action)' }}>{text} {inr(v)}</button>;
  return (
    <>
      <div className="fc ac g1"><label htmlFor="pay" className="label mut center">{label}</label><div className="f ac jc" style={{ width: 220, maxWidth: '100%', borderBottom: '2px solid var(--action)' }}><span className="rupee" style={{ fontSize: size, lineHeight: 1.3847, fontWeight: 300 }}>₹</span><input id="pay" className="num big" inputMode="decimal" autoComplete="off" aria-invalid={!ok || undefined} aria-describedby="padmsg" value={value} onChange={(e) => onText(cleanAmount(e.target.value))} style={{ width: Math.max(wide, 0.62 * value.length + 0.1) + 'em', maxWidth: '100%', height: '1.3846em', padding: 0, border: 0, borderRadius: 0, background: 'none', color: 'var(--text)', fontSize: size }} /></div></div>
      <div className="f ac jc wrap g2">{pill('All', owed)}{pill('Half', Math.round(owed / 2))}</div>
      {bar ? <div className="fc g2"><div className="f" style={{ gap: 3 }} aria-hidden="true"><span style={{ flex: `${Math.min(x, owed)} 1 0`, minWidth: 0, height: 24, borderRadius: 'var(--r-pill)', background: 'var(--action)' }} /><span style={{ flex: `${Math.max(left, 0)} 1 0`, minWidth: 0, height: 24, borderRadius: 'var(--r-pill)', background: 'var(--pending-bg)' }} /></div>{message}</div> : !quiet && message}
    </>
  );
}
function Methods({ value, onPick }: { value: Method; onPick: (m: Method) => void }) {
  return <fieldset><legend className="label" style={{ padding: '0 0 var(--s2)' }}>Paid with</legend><div className="f g2">{(['UPI', 'Cash', 'Bank'] as const).map((m) => <button key={m} type="button" className="chip jc" style={{ flex: 1, padding: '0 var(--s1)' }} aria-pressed={m === value} onClick={() => onPick(m)}>{METHOD[m].name}</button>)}</div></fieldset>;
}

/* ---------- Recording money you received ---------- */

export function Record() {
  const w = useWorld(), pay = useApp((s) => s.pay), go = useGo(), [cal, setCal] = useState(false), owed = pay ? openFrom(w, pay.group, pay.from) : 0;
  const [amt, setAmt] = useState(() => plain(pay?.amount ?? owed)), [method, setMethod] = useState<Method>(pay?.method ?? 'UPI'), [date, setDate] = useState(pay?.date ?? toDay(now()));
  if (!pay || pay.to !== w.me || owed <= 0) return <Navigate to="/settle" replace />;
  const p = person(w, pay.from), { x, ok } = readPad(amt, owed);
  return (
    <Screen title="Record payment" main="main g4" header={<Top back="/settle" close title="Record payment" sub={name(w, pay.group)} />} footer={<Btn disabled={!ok} onClick={() => { setApp({ pay: { ...pay, amount: x, method, date } }); go('/settle/confirm', { replace: true }); }}>Continue</Btn>}
      sheet={cal && <DateSheet title={`When did ${words(p).sub} pay?`} value={date} onPick={setDate} onClose={() => setCal(false)} />}>
      <FromTo from={you(w, pay.from)} to={you(w, w.me)} />
      <Pad bar wide={2.3077} label={`How much did ${p.name} pay you?`} owed={owed} value={amt} onText={setAmt} full={`This settles all ${inr(owed)}.`} over={(m) => `That’s ${m} more than ${p.name} owes. Enter ${inr(owed)} or less.`} />
      <Methods value={method} onPick={setMethod} /><DateField value={date} onOpen={() => setCal(true)} />
    </Screen>
  );
}
const Done = ({ title, faces, children, footer }: { title: string; faces: PersonId[]; children: ReactNode; footer: ReactNode }) => { const w = useWorld(); return <Screen title={title} main="fc g5" mainStyle={{ padding: '88px var(--s4) var(--s4)' }} footer={footer}><Faces of={faces.map((p) => person(w, p))} size={88} />{children}</Screen>; };
const Big = ({ title, text }: { title: string; text: string }) => <div className="fc g1"><h1 className="big any" style={{ fontSize: 44, lineHeight: 1.1364 }}>{title}</h1><p className="p18">{text}</p></div>;
const SeeAll = <><Go to="/home" replace>Done</Go><Go to="/history" look="text">View payment history</Go></>;

export function Recorded() {
  const w = useWorld(), l = useApp((s) => s.last);
  if (l?.kind !== 'received' || !l.other) return <Navigate to="/home" replace />;
  const p = person(w, l.other), amount = l.amount ?? 0, owed = l.owed ?? amount, left = owed - amount;
  const pill = (v: Paise, text: string, bg: string, color: string) => <span className="f ac jc" style={{ flex: `${v} 1 0`, minWidth: 'max-content', height: 44, padding: '0 var(--s3)', borderRadius: 'var(--r-pill)', background: bg, color }}>{inr(v)} {text}</span>;
  return (
    <Done title="Payment recorded" faces={[p.id, w.me]} footer={SeeAll}>
      <Big title="Recorded." text={`${p.name} paid you ${inr(amount)} ${METHOD[l.method ?? 'UPI'].by}. ${left > 0 ? `${inr(left)} of ${words(p).poss} ${inr(owed)} is still open.` : 'That settles all of it.'}`} />
      <div role="img" aria-label={`${inr(amount)} of ${inr(owed)} paid`} className="f t14 b7" style={{ gap: 3 }}>{pill(amount, 'paid', 'var(--action)', 'var(--surface)')}{left > 0 && pill(left, 'open', 'var(--pending-bg)', 'var(--pending)')}</div>
      <Line /><BalanceMove group={name(w, l.group)} was={l.was} now={l.now} />
    </Done>
  );
}

/* ---------- A friend says they paid ---------- */

export function DidItArrive() {
  const { id = '' } = useParams(), w = useWorld(), go = useGo(), c = w.payments.find((p) => p.id === id), back = useOrigin(['/settle', '/activity', /^\/chat\//, /^\/g\//], '/notifications');
  if (!c || c.to !== w.me) return <Navigate to="/notifications" replace />;
  if (c.status !== 'waiting') return <Navigate to="/history" replace />;
  const p = person(w, c.from), after = stand(w, c.group).x - c.amount, t = words(p), shut = () => go(back, { replace: true });
  const say0 = (yes: boolean) => () => { if (!online()) return say(OFFLINE); go(`/arrived/${id}/${yes ? 'yes' : 'no'}`, { replace: true }); answerClaim(id, yes); };
  return (
    <Notifications sheet={<Sheet label="Did it arrive" onClose={shut} title={<CloseTitle to={back}>Did {inr(c.amount)} from {p.name} arrive?</CloseTitle>}>
      <FromTo from={you(w, c.from)} to={you(w, w.me)} />
      <Facts of={[[`${p.name} says ${t.sub} paid`, `${shortDay(c.date)}, ${METHOD[c.method].name}`], ['For', name(w, c.group)], ['Your balance after this', signed(after), ink(after)]]} />
      <p className="p14 mut">Check your bank or UPI app first. If you say no, the {inr(c.amount)} stays open and {p.name} gets a note.</p>
      <div className="fc g1"><Btn onClick={say0(true)}>Yes, it arrived</Btn><Btn look="text" onClick={say0(false)}>No, not yet</Btn></div>
    </Sheet>} />
  );
}
const CloseTitle = ({ to, children }: { to: string; children: ReactNode }) => <div className="f g2" style={{ alignItems: 'flex-start' }}><h2 className="h2 grow">{children}</h2><BackLink to={to} aria-label="Close" className="tool" style={{ margin: '-6px -10px -6px 0' }}><Icon name="x" size={22} /></BackLink></div>;

export function Answered() {
  const { id, answer } = useParams(), w = useWorld(), l = useApp((s) => s.last), c = w.payments.find((p) => p.id === id);
  // The answer is saved a moment after this screen opens.
  if (!c || c.to !== w.me) return <Navigate to="/home" replace />;
  if (!l || l.payment !== id) return null;
  const p = person(w, c.from), t = words(p), T = upper(t.sub), more = owedBetween(w, c.group, c.from, w.me, w.me), s = t.sub === 'they' ? '' : 's', has = t.sub === 'they' ? 'have' : 'has';
  if (answer !== 'yes') return (
    <Done title="Still open" faces={[p.id, w.me]} footer={<><Go to={'/chat/' + p.id} icon="message">Message {p.name}</Go><Go to="/home" replace look="text">Done</Go></>}>
      <Big title="Still open." text={`${p.name} still owes you ${inr(c.amount)}. We’ve told ${t.obj} it hasn’t arrived.`} /><Line />
      <div className="fc g1"><h2 className="h3">What to try</h2><p className="p mut">{c.method === 'UPI' ? `UPI payments can be slow. If the money left ${t.poss} bank, ask ${p.name} for the UPI reference number.` : `Ask ${p.name} when and how ${t.sub} paid, so you can find it together.`}</p></div>
    </Done>
  );
  return (
    <Done title="Payment received" faces={[p.id, w.me]} footer={SeeAll}>
      <Big title={`${inr(c.amount)} received.`} text={`${p.name} paid you ${METHOD[c.method].by}. ${more ? `${T} still owe${s} you ${inr(more)}.` : `${T} ${has} paid you back in full.`}`} />
      <Line /><BalanceMove group={name(w, c.group)} was={l.was} now={l.now} /><p className="p mut">We’ve told {p.name} it arrived.</p>
    </Done>
  );
}

/* ---------- Paying a friend ---------- */

/** What you are paying: kept while you move between the pay screens, also after a refresh. */
function usePay() {
  const { person: to = '' } = useParams(), [q] = useSearchParams(), w = useWorld(), pay = useApp((s) => s.pay);
  const mine = seenGroups(w).flatMap((g) => debts(w, g.id, w.me)).filter((d) => d.from === w.me && d.to === to);
  const asked = q.get('group'), kept = pay?.to === to && (!asked || pay.group === asked) ? pay.group : asked, debt = mine.find((d) => d.group === kept) ?? mine[0], group = debt?.group;
  useEffect(() => { if (group && (pay?.to !== to || pay.group !== group)) setApp({ pay: { from: world().me, to, group } }); }, [group, pay, to]);
  return { w, to, p: person(w, to), t: words(person(w, to)), debt, owed: debt?.amount ?? 0, amount: Math.min((pay?.to === to && pay.group === group && pay.amount) || debt?.amount || 0, debt?.amount ?? 0), pay, group: group ?? '' };
}
const remember = (part: { amount?: Paise }) => { const { pay } = useApp.getState(); if (pay) setApp({ pay: { ...pay, ...part } }); };
const PAYBACK = ['/settle', '/notifications', /^\/g\/[^/]+(\/balances|\/members)?$/, '/left', '/home'];

export function Pay({ sheet: open }: { sheet?: 'apps' | 'did' }) {
  const { w, to, p, t, debt, owed, amount, group } = usePay(), go = useGo(), [amt, setAmt] = useState(() => plain(amount)), [copied, setCopied] = useState(false), [did, setDid] = useState(false);
  const back = useOrigin(PAYBACK, group ? '/g/' + group : '/settle'), base = '/pay/' + to, { x, ok } = readPad(amt, owed), asked = !!w.asked[to];
  if (!debt) return <Navigate to="/settle" replace />;
  const top = <Top back={back} title={'Pay ' + p.name} sub={name(w, group)} />, pair = <FromTo from={you(w, w.me)} to={you(w, to)} />;
  if (!p.upi) return (
    <Screen title={'Pay ' + p.name} main="main g5" toastAt={216} header={top} footer={<><Btn icon={asked ? 'check' : 'send'} disabled={asked} onClick={() => { askForUpi(to, group); say(`${p.name} has your message. We’ll tell you when ${t.sub} add${t.sub === 'they' ? '' : 's'} it.`); }}>{asked ? 'Asked ' + p.name : `Ask ${p.name} to add it`}</Btn><Go to={base + '/record'} look="line">Record a payment</Go><Go to={back} back look="text">Not now</Go></>}>
      {pair}<div className="fc ac"><span className="label mut">You owe {p.name}</span><div className="num big" style={{ fontSize: 52, lineHeight: 1.1539, color: 'var(--owe)' }}><Money of={owed} /></div></div><Line />
      <div className="fc g1"><h2 className="h3">{p.name} hasn’t added {t.poss} UPI ID</h2><p className="p mut">Ask {t.obj} to add it, or pay {t.obj} another way and record it here.</p></div>
    </Screen>
  );
  const copy = async () => { const done = await copyText(p.upi!); setCopied(done); if (!done) say('Couldn’t copy. Press and hold the UPI ID to copy it.'); };
  let sheet: ReactNode = null;
  if (open === 'apps') {
    const used = localStorage.getItem('splitmate:upi-app') ?? (useApp.getState().session === 'sample' ? 'Google Pay' : '');
    sheet = <Sheet key="apps" label="Choose a UPI app" onClose={() => go(base, { replace: true })} title={<div className="fc g2"><CloseTitle to={base}>{p.name}’s UPI ID is copied</CloseTitle><ol style={{ margin: 0, padding: '0 0 0 20px', fontSize: 16, lineHeight: 1.625 }}><li>Open your UPI app and paste the ID.</li><li>Check that the name says {p.name}.</li><li>Pay {inr(amount)}, then come back here.</li></ol></div>}>
      <div className="f ac g3" style={{ padding: 'var(--s2) var(--s2) var(--s2) var(--s4)', borderRadius: 'var(--r-card)', background: 'var(--bg)' }}><div className="grow"><div className="t13 mut">Amount to enter</div><div className="num p b7">{inr(amount)}</div></div><Btn small look="line" icon="copy" onClick={async () => setDid(await copyText(plain(amount)))}>{did ? 'Amount copied' : 'Copy amount'}</Btn></div>
      <div className="fc">{APPS.map(([app, img, size], i) => <A key={app} to={base + '/did'} replace onClick={() => localStorage.setItem('splitmate:upi-app', app)} className={'plain f ac g3' + (i < APPS.length - 1 ? ' bb' : '')} style={{ minHeight: i < APPS.length - 1 ? 57 : 56, color: 'var(--text)' }}><span className="f ac jc fn" style={{ width: 44, height: 44, border: '1px solid var(--border)', borderRadius: 'var(--r-input)', overflow: 'hidden' }}><img src={img} alt="" style={{ width: size, height: size, objectFit: 'contain' }} /></span><span className="grow t16 b6">{app}</span>{used === app && <span className="t13 mut">Last used</span>}<Icon name="chevR" /></A>)}</div>
      <Go to={base + '/qr'} replace look="text" icon="qr">Show {p.name}’s QR code instead</Go>
    </Sheet>;
  } else if (open === 'did') {
    const save = () => { if (!online()) return say(OFFLINE); claimPaid({ to, group, amount, method: 'UPI' }); go(base + '/saved', { replace: true }); };
    sheet = <Sheet key="did" label={'Did you pay ' + p.name} onClose={() => go(base, { replace: true })} title={<CloseTitle to={base}>Did you pay {p.name} {inr(amount)}?</CloseTitle>}>
      {pair}<Facts of={[['Paid to', p.upi], ['For', name(w, group)], ['You still owe after this', inr(owed - amount)]]} />
      <p className="p14 mut">SplitMate can’t see your UPI app, so we’ll ask {p.name} to check it arrived.</p>
      <div className="fc g2"><Btn onClick={save}>Yes, I paid {inr(amount)}</Btn><Go to={base + '/record'} replace look="line">I paid a different amount</Go><Go to={base + '/not-yet'} replace look="text">Not yet</Go></div>
    </Sheet>;
  }
  const upi = async () => { remember({ amount: x }); await copy(); go(base + '/apps', { replace: true }); };
  return (
    <Screen title={'Pay ' + p.name} main="main g4" header={top} sheet={sheet} footer={!open && <><Btn disabled={!ok} onClick={upi}>Pay with UPI</Btn><Go to={base + '/record'} onClick={() => ok && remember({ amount: x })} look="text">I’ve already paid</Go></>}>
      {pair}<Pad quiet={!!open} wide={2} label="How much are you paying?" owed={owed} value={amt} onText={setAmt} full={`This settles all you owe ${p.name}.`} over={(m) => `That’s ${m} more than you owe. Enter ${inr(owed)} or less.`} />
      <div className="f ac g3 fn" style={{ padding: 'var(--s3) var(--s3) var(--s3) var(--s4)', borderRadius: 'var(--r-card)', background: 'var(--bg)' }}><div className="grow"><div className="t13 mut">{p.name}’s UPI ID</div><div className="p b7 any">{p.upi}</div></div><button type="button" onClick={copy} className="f ac g2 t14 b7 fn" style={{ minHeight: 44, padding: '0 var(--s4)', borderRadius: 'var(--r-pill)', background: 'var(--surface)', color: 'var(--action)' }}><Icon name="copy" size={18} /><span>{copied || open ? 'Copied' : 'Copy'}</span></button></div>
      {!open && <p className="p14 mut">You pay in your own UPI app. SplitMate never holds your money.</p>}
    </Screen>
  );
}
const APPS: [string, string, number][] = [['Google Pay', gpay, 28], ['PhonePe', phonepe, 28], ['Paytm', paytm, 42], ['BHIM', bhim, 28]];

const LIMIT = 200000;
function drawQr(text: string) { const q = qrcode(0, 'M'); q.addData(text); q.make(); return q; }
export function PayQr() {
  const { w, to, p, debt, amount, group } = usePay(), [saved, setSaved] = useState(false), base = '/pay/' + to;
  if (!debt || !p.upi) return <Navigate to={base} replace />;
  const q = drawQr(`upi://pay?pa=${p.upi}&pn=${encodeURIComponent(p.name)}`), n = q.getModuleCount(), big = amount > LIMIT;
  const save = () => {
    const c = document.createElement('canvas'), k = 16; c.width = c.height = (n + 8) * k;
    const x = c.getContext('2d')!; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#06200F';
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (q.isDark(i, j)) x.fillRect((j + 4) * k, (i + 4) * k, k, k);
    const a = document.createElement('a'); a.href = c.toDataURL('image/png'); a.download = `${p.name} UPI QR code.png`; a.click();
    setSaved(true); say('QR code saved to your photos.');
  };
  let d = ''; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (q.isDark(i, j)) d += `M${j} ${i}h1v1h-1z`;
  return (
    <Screen title={p.name + '’s QR code'} main="main g4" header={<Top back={base + '/apps'} title={p.name + '’s QR code'} sub={name(w, group)} />} footer={<Go to={base + '/did'} replace>I’ve paid</Go>}>
      <div className="fc ac g4" style={{ alignSelf: 'center', maxWidth: '100%', padding: 'var(--s5)', border: '1px solid var(--border)', borderRadius: 'var(--r-sheet)' }}>
        <svg role="img" aria-label={`QR code for ${p.upi}`} viewBox={`0 0 ${n} ${n}`} width={224} height={224} shapeRendering="crispEdges" style={{ maxWidth: '100%', height: 'auto' }}><path d={d} fill="var(--text)" /></svg>
        <div className="f ac g3"><Face of={p} size={44} /><div><div className="name">{p.name}</div><div className="t13 mut any">{p.upi}</div></div></div>
      </div>
      <div className="f ac g3" style={{ paddingTop: 'var(--s1)' }}><span className="grow b6">Enter this amount</span><div className="num big" style={{ fontSize: 32, lineHeight: 1.1563 }}><Money of={amount} /></div></div>
      <p className="p mut">{big ? `Scan it from another phone, or copy ${p.name}’s UPI ID instead. Saved codes only work for up to ₹2,000.` : 'Scan it from another phone. Or save it, then open it from the gallery in your UPI app. Saved codes work for up to ₹2,000.'}</p>
      {big ? <Btn look="line" icon="copy" onClick={async () => say((await copyText(p.upi!)) ? 'UPI ID copied.' : 'Couldn’t copy. Press and hold the UPI ID to copy it.')}>Copy UPI ID</Btn> : <Btn look="line" icon={saved ? 'check' : 'download'} disabled={saved} onClick={save}>{saved ? 'Saved' : 'Save QR code'}</Btn>}
    </Screen>
  );
}

export function RecordMine() {
  const { w, to, p, debt, owed, amount, group } = usePay(), go = useGo(), [amt, setAmt] = useState(() => plain(amount)), [method, setMethod] = useState<Method>('UPI'), [date, setDate] = useState(toDay(now())), [cal, setCal] = useState(false), { x, ok } = readPad(amt, owed);
  if (!debt) return <Navigate to="/settle" replace />;
  const save = () => { if (!online()) return say(OFFLINE); claimPaid({ to, group, amount: x, method, date }); go(`/pay/${to}/saved`, { replace: true }); };
  return (
    <Screen title="Record payment" main="main g4" header={<Top back={'/pay/' + to} close title="Record payment" sub={name(w, group)} />} footer={<Btn disabled={!ok} onClick={save}>Save payment to {p.name}</Btn>} sheet={cal && <DateSheet title="When did you pay?" value={date} onPick={setDate} onClose={() => setCal(false)} />}>
      <FromTo from={you(w, w.me)} to={you(w, to)} />
      <Pad wide={2} label={`How much did you pay ${p.name}?`} owed={owed} value={amt} onText={setAmt} full={`This settles all you owe ${p.name}.`} over={(m) => `That’s ${m} more than you owe. Enter ${inr(owed)} or less.`} />
      <Methods value={method} onPick={setMethod} /><DateField value={date} onOpen={() => setCal(true)} />
    </Screen>
  );
}
export function NotYet() {
  const { w, to, p, debt, owed, group } = usePay(), home = '/g/' + group;
  if (!debt) return <Navigate to="/settle" replace />;
  return (
    <Screen title={'Pay ' + p.name} main="main g5" mainStyle={{ paddingTop: 'var(--s4)' }} header={<Top back={home} close title={'Pay ' + p.name} sub={name(w, group)} />} footer={<><Go to={'/pay/' + to} replace>Try again</Go><Go to={`/pay/${to}/record`} replace look="line">It did go through</Go><Go to={home} back look="text">Do this later</Go></>}>
      <div className="fc g2"><h2 className="h32">Nothing saved</h2><p className="p18">You still owe {p.name} {inr(owed)}. Pay whenever you’re ready.</p></div>
      <div className="f ac g3" style={{ minHeight: 72 }}><Faces of={[person(w, w.me), p]} size={52} /><span className="grow b7">You owe {p.name}</span><Amount text={inr(owed)} ink="var(--owe)" /></div><Line />
      <div className="fc g1"><h3 className="h3">Did the payment fail?</h3><p className="p mut">Check the history in your UPI app before you try again, so you don’t pay twice.</p></div>
    </Screen>
  );
}
export function Saved() {
  const w = useWorld(), l = useApp((s) => s.last);
  if (l?.kind !== 'sent' || !l.other) return <Navigate to="/settle" replace />;
  const p = person(w, l.other), amount = l.amount ?? 0, g = name(w, l.group);
  return (
    <Done title="Payment saved" faces={[w.me, p.id]} footer={<><Go to={'/g/' + l.group} replace>Go to {g}</Go><Go to="/history" look="text">View payment history</Go></>}>
      <Big title="Saved." text={`You paid ${p.name} ${inr(amount)}${l.method === 'UPI' ? '' : ' ' + METHOD[l.method ?? 'UPI'].by} for ${g}.`} />
      <div className="f ac g2 t14 b6 fn" style={{ minHeight: 48, padding: 'var(--s3) var(--s4)', borderRadius: 'var(--r-input)', background: 'var(--pending-bg)', color: 'var(--pending)' }}><Icon name="clock" /><span>Waiting for {p.name} to check it arrived.</span></div>
      <Line /><BalanceMove group={g} was={l.was} now={l.now} wait={l.now === 0 ? { on: p.name, amount } : undefined} />
      <p className="p14 mut">If {p.name} says it hasn’t arrived, the {inr(amount)} opens again and we’ll tell you.</p>
    </Done>
  );
}

/* ---------- Payment history ---------- */

export function History() {
  const w = useWorld(), back = useOrigin(['/profile', '/settle', '/notifications', /^\/g\//], '/settle');
  const opens = seenGroups(w).flatMap((g) => debts(w, g.id, w.me)).filter((d) => d.to === w.me), claims = openClaims(w);
  const paidSince = (d: Debt) => { const shut = lockedExpenses(w, d.group), from = Math.min(...w.expenses.filter((x) => x.group === d.group && !shut.has(x.id)).map((x) => x.at)); return total(w.payments.filter((p) => p.group === d.group && p.from === d.from && p.to === w.me && p.status === 'settled' && p.at >= from).map((p) => p.amount)); };
  const list = w.payments.filter((p) => (p.from === w.me || (p.to === w.me && p.status !== 'waiting'))).sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.at - a.at));
  const state = (p: Payment): [string, string] => p.status === 'waiting' ? ['Waiting for ' + who(w, p.to), 'var(--pending)'] : p.status === 'reopened' ? ['Didn’t arrive', 'var(--owe)'] : p.owed > p.amount ? ['Part paid', 'var(--pending)'] : ['Settled', 'var(--settled)'];
  return (
    <Screen title="Payment history" main="main g5" header={<Top back={back} title="Payment history" />}>
      {opens.length > 0 && <section className="fc"><h2 className="h3">Still open</h2>{opens.map((d) => {
        const p = person(w, d.from), t = words(p), T = upper(t.sub), they = t.sub === 'they', back0 = paidSince(d), says = claims.some((c) => c.from === d.from && c.group === d.group), can = canNudge(w, d.group, d.from);
        return <div key={d.group + d.from} className="f ac g3" style={{ minHeight: 72 }}><Face of={p} size={48} /><div className="grow"><div className="name">{back0 ? `${p.name} has ${inr(d.amount)} left` : `${p.name} owes you ${inr(d.amount)}`}</div><div className="t13 mut">{says ? `${T} say${they ? '' : 's'} ${t.sub} paid. Check it first` : back0 ? `${T} ${they ? 'have' : 'has'} paid ${inr(back0)} of ${inr(back0 + d.amount)}` : name(w, d.group)}</div></div>
          {!says && <Btn small look="line" icon={can ? 'bell' : 'check'} disabled={!can} aria-label={can ? 'Nudge ' + p.name : undefined} onClick={() => { nudge(d.group, d.from, d.amount); say(`${p.name} got a quiet nudge. Only ${t.sub} can see it.`); }}>{can ? 'Nudge' : 'Nudged'}</Btn>}</div>;
      })}</section>}
      {grouped(list, (p) => monthName(p.date, now())).map(([month, ps]) => <section key={month} className="fc"><h2 className="h3">{month}</h2>{ps.map((p, i) => { const me = p.from === w.me, [word, color] = state(p); return <div key={p.id} className={'row' + (i < ps.length - 1 ? ' bb' : '')}><Face of={person(w, p.from)} size={48} /><div className="grow"><div className="name">{me ? 'You paid ' + who(w, p.to) : who(w, p.from) + ' paid you'}</div><div className="t13 mut">{name(w, p.group)}, {shortDay(p.date)}, {METHOD[p.method].low}</div></div><Amount text={inr(p.amount)} word={word} ink={color} /></div>; })}</section>)}
      {!list.length && <div className="fc g1"><h2 className={opens.length ? 'h3' : 'h2'}>No payments yet</h2><p className="p mut">When someone pays back, you’ll see it here.</p></div>}
    </Screen>
  );
}
