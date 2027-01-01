import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { Icon, type IconName } from '../components/Icon';
import { A, Back, useOrigin } from '../components/nav';
import { faceUrl, photoUrl } from '../components/pictures';
import { Btn, Chip, Face, Go, Money, Screen, Search, Top } from '../components/ui';
import { ago, clockTime, greeting, monthName, shortDay, toDay } from '../domain/dates';
import { inr } from '../domain/money';
import type { Notice, PersonId } from '../domain/types';
import { METHOD, list, plural, words, countWord } from '../domain/words';
import { liveNotices, myThreads, openClaims, readNotices, seeThread, sendMessage, unreadIn } from '../store/actions';
import { now } from '../store/clock';
import type { World } from '../store/seed';
import { threadId } from '../store/seed';
import { useApp, useWorld } from '../store/store';
import { crowd, effect, eventView, findGroup, friends, grouped, isSettled, myDebts, myExpenses, myGroups, payer, person, seenGroups, stand, tie, timeHeading, total, who } from '../store/view';
import { EventRow, ExpenseRow } from './group';

const Bone = ({ w, h, r, c = 'var(--settled-bg)' }: { w: number | string; h: number; r?: string; c?: string }) => <span style={{ display: 'block', width: w, height: h, borderRadius: r ?? 'var(--r-pill)', background: c }} />;
function Loading({ name }: { name: string }) {
  const dark = 'var(--action)';
  const row = (k: number) => <div key={k} className="f ac g3" style={{ height: 60 }}><Bone w={44} h={44} r="var(--r-input)" /><div className="fc g2 grow"><Bone w={120} h={14} /><Bone w={84} h={10} /></div><Bone w={64} h={14} /></div>;
  return (
    <Screen title="Loading your balances" busy nav="home" main="main g4" header={<Hello name={name}><span className="f ac jc round mut"><Icon name="message" size={22} /></span><span className="f ac jc round mut"><Icon name="bell" size={22} /></span></Hello>}>
      <div className="card fc" style={{ background: 'var(--forest)', gap: 26, height: 186 }}><div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }}>{[0, 1].map((i) => <div key={i} className="fc g2"><Bone c={dark} w={96} h={14} /><Bone c={dark} w={124} h={34} /><Bone c={dark} w={72} h={12} /></div>)}</div><Bone c={dark} w="100%" h={52} /></div>
      <div className="fc g1" style={{ paddingTop: 'var(--s1)' }}><Bone w={112} h={18} />{[0, 1, 2].map(row)}</div>
      <div className="fc g1" style={{ paddingTop: 'var(--s2)' }}><Bone w={148} h={18} />{row(3)}</div>
    </Screen>
  );
}
const Hello = ({ name, children }: { name: string; children: ReactNode }) => <header className="f ac fn" style={{ padding: '56px var(--s4) var(--s2)' }}><div className="grow"><div className="t14 mut">{greeting(now())},</div><h1 className="h1" style={{ lineHeight: 1.125 }}>{name}</h1></div><div className="f g2">{children}</div></header>;
const Round = ({ to, icon, label, dot }: { to: string; icon: IconName; label: string; dot: boolean }) => <A to={to} aria-label={label} className="plain f ac jc round"><Icon name={icon} size={22} />{dot && <span className="dot" />}</A>;

export function Dashboard() {
  const w = useWorld(), loading = useApp((s) => s.loading), me = person(w, w.me), groups = myGroups(w);
  if (loading) return <Loading name={me.name} />;
  const all = myDebts(w), up = all.filter((d) => d.to === w.me), down = all.filter((d) => d.from === w.me), waits = w.payments.filter((p) => p.status === 'waiting' && p.from === w.me);
  const unread = total(myThreads(w).map((t) => unreadIn(w, t))), news = liveNotices(w).filter((n) => !n.read).length;
  const header = <Hello name={me.name}><Round to="/messages" icon="message" label={unread ? `Messages, ${unread} unread` : 'Messages'} dot={unread > 0} /><Round to="/notifications" icon="bell" label={news ? `Notifications, ${news} new` : 'Notifications'} dot={news > 0} /></Hello>;
  if (!groups.length && !all.length && !waits.length) return (
    <Screen title="Dashboard" nav="home" main="f" mainStyle={{ padding: 'var(--s3) var(--s4) var(--s4)' }} header={header}>
      <section className="fc grow" style={{ padding: 'var(--s5)', borderRadius: 'var(--r-sheet)', background: 'var(--forest)', color: 'var(--surface)' }}>
        <div className="f ac">{['00', '06', '04', '01'].map((c, i) => <img key={c} src={faceUrl('c' + c)} alt="" style={{ flex: '0 1 auto', minWidth: 0, width: 84, height: 'auto', aspectRatio: 1, borderRadius: '50%', border: '4px solid var(--forest)', marginLeft: i ? -18 : 0 }} />)}</div>
        <div className="fc g3" style={{ marginTop: 'auto', padding: 'var(--s5) 0 var(--s6)' }}><h2 className="bal b7" style={{ fontSize: 48, lineHeight: 1.0417, letterSpacing: '-.03em' }}>Start with a group</h2><p className="p18" style={{ color: 'var(--tint)' }}>Add the people you share a home, a trip or a bill with.</p></div>
        <div className="fc g2"><Go to="/groups/new" look="white" icon="plus">Create a group</Go><Go to="/join" look="ghost" icon="link">Join with a link</Go></div>
      </section>
    </Screen>
  );
  const recent = myExpenses(w).slice(0, 2), half = (title: string, n: number, sub: string, side?: boolean) => <div style={{ flex: '1 1 0', minWidth: 'min-content', ...(side && { borderLeft: '1px solid var(--action)', paddingLeft: 'var(--s4)' }) }}><div className="t14">{title}</div><div className="num big whole" style={{ fontSize: Math.abs(n) >= 1e8 ? 28 : 40, lineHeight: Math.abs(n) >= 1e8 ? 1.7143 : 1.2 }}><Money of={n} /></div><div className="t13" style={{ color: 'var(--tint)' }}>{sub}</div></div>;
  return (
    <Screen title="Dashboard" nav="home" main="main nav g1" header={header}>
      <section aria-label="Your balance" className="card fc g4" style={{ background: 'var(--forest)', color: 'var(--surface)' }}>
        <div className="f wrap">{half('You are owed', total(up.map((d) => d.amount)), up.length ? 'By ' + crowd(w, up.map((d) => d.from)) : 'By nobody')}{half('You owe', total(down.map((d) => d.amount)), down.length ? 'To ' + crowd(w, down.map((d) => d.to)) : waits.length ? `${inr(total(waits.map((p) => p.amount)))} waiting for ${crowd(w, waits.map((p) => p.to))}` : 'To nobody', true)}</div>
        <Go to="/settle" look="white">Settle up</Go>
      </section>
      {groups.length > 0 && <div className="fc">
        <div className="sechead"><h2 className="h3">Your groups</h2><A to="/groups" aria-label="See all groups" className="link">See all</A></div>
        {groups.slice(0, 3).map((g, i, a) => { const s = stand(w, g.id); return <A key={g.id} to={'/g/' + g.id} className={'plain row r60' + (i < a.length - 1 ? ' bb' : '')}><img src={photoUrl(g.photo, '-thumb')} alt="" width={44} height={44} style={{ borderRadius: 'var(--r-input)' }} /><div className="grow"><div className="name">{g.name}</div><div className="t13 mut">{plural(g.members.length, 'member')}</div></div><span className="t14 b6 fn" style={{ color: s.ink }}>{s.word}</span></A>; })}
      </div>}
      {recent.length > 0 && <div className="fc">
        <div className="sechead"><h2 className="h3">Recent expenses</h2><A to="/expenses" aria-label="See all expenses" className="link">See all</A></div>
        {recent.map((x, i) => <ExpenseRow key={x.id} small w={w} id={x.id} sub={`${findGroup(w, x.group)!.name}, ${payer(w, x)}`} last={i === recent.length - 1} />)}
      </div>}
    </Screen>
  );
}

/* ---------- Search and filters, shared by Expenses and Activity ---------- */

function useFilter<K extends string>(names: Record<K, string>) {
  const [pick, setPick] = useState<K | 'all'>('all'), [q, setQ] = useState(''), [open, setOpen] = useState(false), box = useRef<HTMLDivElement>(null);
  const tool = (what: string) => <button type="button" className="tool" aria-label={open ? 'Close search' : 'Search ' + what} onClick={() => { setOpen(!open); setQ(''); }}><Icon name={open ? 'x' : 'search'} size={22} /></button>;
  const bar = (
    <div ref={box} role="search" aria-label="Find expenses and activity" className="fn fc g3" style={{ padding: '0 var(--s4)' }}>
      {open && <Search focus label="Search by name, group or friend" value={q} onText={setQ} />}
      <div role="group" aria-label="Filter" className="f wrap g2"><Chip wide on={pick === 'all'} onClick={() => setPick('all')}>All</Chip>{(Object.keys(names) as K[]).map((k) => <Chip key={k} wide on={pick === k} onClick={() => setPick(k)}>{names[k]}</Chip>)}</div>
    </div>
  );
  const none = (what: string) => (
    <>
      <div role="status" className="contents"><div className="fc g1" style={{ paddingTop: 'var(--s5)' }}><h2 className="h3">{q.trim() ? `No ${what} matches “${q.trim()}”`.replace('expenses matches', 'expenses match') : 'Nothing here yet'}</h2><p className="p mut">{pick === 'all' ? 'Check the spelling, or clear the search to see everything.' : `You’re only looking at “${names[pick]}”. Clear the search to see everything.`}</p></div></div>
      <Btn small look="line" style={{ alignSelf: 'flex-start', marginTop: what === 'activity' ? 'var(--s4)' : undefined }} onClick={() => { setQ(''); setPick('all'); box.current?.querySelector('input')?.focus(); }}>Clear search</Btn>
    </>
  );
  return { pick, q: q.trim().toLowerCase(), tool, bar, none, plain: pick === 'all' && !q.trim() };
}

export function AllExpenses() {
  const w = useWorld(), f = useFilter({ paid: 'You paid', owe: 'You owe', settled: 'Settled' }), all = myExpenses(w);
  if (!all.length) return <Screen title="Expenses" nav="home" main="main g4" header={<Top back="/home" title="Expenses" />}><div className="fc g1"><h2 className="h2">No expenses yet</h2><p className="p mut">Add the first one, and you’ll find it here.</p></div><Go to="/add" icon="plus">Add expense</Go></Screen>;
  const hit = all.filter((x) => {
    const done = isSettled(w, x.group);
    if (f.pick === 'paid' && x.paidBy !== w.me) return false;
    if (f.pick === 'owe' && (done || effect(w, x).v >= 0)) return false;
    if (f.pick === 'settled' && !done) return false;
    return [x.title, x.category, findGroup(w, x.group)!.name, who(w, x.paidBy), person(w, x.paidBy).name].join(' ').toLowerCase().includes(f.q);
  });
  const open = myGroups(w).map((g) => ({ g, s: stand(w, g.id) })).filter(({ s }) => s.x || s.wait).map(({ g, s }) => `${s.x > 0 ? 'you are owed ' + inr(s.x) : s.x < 0 ? 'you owe ' + inr(s.x) : inr(s.wait) + ' is waiting'} in ${g.name}`);
  return (
    <Screen title="Expenses" nav="home" main="main nav g4" header={<><Top back="/home" title="Expenses">{f.tool('expenses')}</Top>{f.bar}</>}>
      {grouped(hit, (x) => monthName(x.date, now())).map(([month, xs]) => (
        <section key={month} className="fc"><div className="f ac g3" style={{ minHeight: 44 }}><h2 className="h3 grow">{month}</h2><span className="num t14 mut">{inr(total(xs.map((x) => x.amount)))} spent</span></div>
          {xs.map((x) => <ExpenseRow key={x.id} w={w} id={x.id} sub={`${findGroup(w, x.group)!.name}, ${payer(w, x)}`} />)}</section>
      ))}
      {!hit.length && f.none('expenses')}
      {f.plain && <p className="p14 mut">{open.length ? `Still open: ${list(open).replace(/ and (?=[^,]*$)/, ', and ')}.` : 'Nothing is open. You’re all settled.'}</p>}
    </Screen>
  );
}

export function Activity() {
  const w = useWorld(), f = useFilter({ exp: 'Expenses', edit: 'Edits', pay: 'Payments' }), mine = new Set(seenGroups(w).map((g) => g.id));
  const all = w.log.filter((e) => mine.has(e.group)).sort((a, b) => b.at - a.at).map((e) => eventView(w, e, false)).filter((e) => e.kind !== 'group');
  if (!all.length) return (
    <Screen title="Activity" nav="activity" main="f" mainStyle={{ padding: 'var(--s2) var(--s4) var(--s4)' }} header={<Top title="Activity" />}>
      <section className="fc grow" style={{ padding: 'var(--s5)', borderRadius: 'var(--r-sheet)', background: 'var(--tint)' }}>
        <span className="f ac jc fn" style={{ width: 64, height: 64, borderRadius: '50%', background: 'var(--surface)', color: 'var(--action)' }}><Icon name="history" size={30} /></span>
        <div className="fc g3" style={{ marginTop: 'auto', padding: 'var(--s5) 0 var(--s6)' }}><h2 className="bal b7" style={{ fontSize: 42, lineHeight: 1.1905, letterSpacing: '-.03em' }}>No activity yet</h2><p className="p18">Add an expense and you’ll see who added, edited or paid what, right here.</p></div>
        <Go to="/add" icon="plus">Add expense</Go>
      </section>
    </Screen>
  );
  const hit = all.filter((e) => (f.pick === 'all' || e.kind === f.pick) && e.search.includes(f.q));
  return (
    <Screen title="Activity" nav="activity" main="main nav" mainStyle={{ paddingTop: 0 }} header={<><Top title="Activity">{f.tool('activity')}</Top>{f.bar}</>}>
      {grouped(hit, (e) => timeHeading(e.at)).map(([title, es]) => <section key={title} className="fc"><h2 className="h3" style={{ paddingTop: 'var(--s3)' }}>{title}</h2>{es.map((e) => <EventRow key={e.id} w={w} e={e} />)}</section>)}
      {!hit.length && f.none('activity')}
    </Screen>
  );
}

/* ---------- Notifications ---------- */

function noticeWords(w: World, n: Notice): { title: string; text: string; link?: [string, string] } {
  const p = person(w, n.by), t = words(p), g = findGroup(w, n.group)?.name ?? 'the group', money = inr(n.amount ?? 0), here = n.expense && w.expenses.some((x) => x.id === n.expense);
  switch (n.kind) {
    case 'claim': return { title: `${p.name} says ${t.sub} paid you ${money}`, text: `${METHOD[n.method ?? 'UPI'].by.replace(/^./, (c) => c.toUpperCase())}, for ${g}. Check that it arrived.`, link: ['Check it', '/arrived/' + n.payment] };
    case 'arrived': return { title: `${p.name} got your ${money}`, text: `Your payment for ${g} is settled.`, link: ['See payment history', '/history'] };
    case 'notArrived': return { title: `${p.name} hasn’t received your ${money}`, text: `It’s open again in ${g}. Check your UPI app, then talk to ${t.obj}.`, link: [`Message ${p.name}`, '/chat/' + p.id] };
    case 'paid': return { title: `${p.name} paid you ${money}`, text: `For ${g}.` };
    case 'added': return { title: `${p.name} added ${n.title}`, text: `${money} in ${g}. Your share is ${inr(n.share ?? 0)}.`, link: !n.read && here ? ['See the expense', '/expense/' + n.expense] : undefined };
    case 'edited': return { title: `${p.name} edited ${n.title}`, text: n.from !== n.amount ? `It was ${inr(n.from ?? 0)}, now it’s ${money}. Your share is ${inr(n.share ?? 0)}.` : `Your share is ${inr(n.share ?? 0)}.`, link: here ? ['See what changed', '/expense/' + n.expense] : undefined };
    case 'deleted': return { title: `${p.name} deleted ${n.title}`, text: `${money} in ${g}. Balances have been worked out again.` };
    case 'nudge': return { title: `A quick nudge from ${p.name}`, text: `${inr(myDebts(w, n.group).find((d) => d.from === w.me && d.to === n.by)?.amount ?? 0)} for ${g} is still open.`, link: [`Pay ${p.name}`, `/pay/${p.id}?group=${n.group}`] };
    case 'invite': return { title: `${p.name} invited you to ${g}`, text: n.joinedAt ? (toDay(n.joinedAt) === toDay(n.at) ? 'You joined the same day.' : `You joined on ${shortDay(n.joinedAt)}.`) : 'Open the link to join.' };
    case 'joined': return { title: `${p.name} joined ${g}`, text: n.count ? `All ${countWord(n.count).toLowerCase()} of you are in.` : `You can add ${t.obj} to expenses now.` };
    case 'left': return { title: `${p.name} left ${g}`, text: 'Past expenses stay as they are.' };
    case 'removed': return { title: `${p.name} removed you from ${g}`, text: 'Past expenses and open balances stay as they are.' };
    case 'owner': return { title: `You now own ${g}`, text: `${p.name} left, and chose you to look after the group.` };
    case 'askUpi': return { title: `${p.name} needs your UPI ID`, text: `Add it, so ${t.sub} can pay you.`, link: ['Add your UPI ID', '/profile/upi'] };
  }
}
export function Notifications({ sheet }: { sheet?: ReactNode }) {
  const w = useWorld(), all = liveNotices(w).sort((a, b) => b.at - a.at), [fresh] = useState(() => new Set(all.filter((n) => !n.read).map((n) => n.id)));
  // Leaving the page marks everything as read, so the new ones stay marked while you look.
  useEffect(() => () => { setTimeout(() => { if (!/^#\/(notifications|arrived\/[^/]+$)/.test(location.hash) && useApp.getState().session) readNotices(); }); }, []);
  const tool = <A to="/profile/notifications" aria-label="Notification settings" className="tool"><Icon name="settings" size={22} /></A>, header = <Top back="/home" title="Notifications">{tool}</Top>;
  if (!all.length) return (
    <Screen title="Notifications" main="f" mainStyle={{ padding: 'var(--s2) var(--s4) var(--s5)' }} header={header}>
      <section className="fc grow" style={{ padding: 'var(--s5)', borderRadius: 'var(--r-sheet)', background: 'var(--tint)' }}>
        <div className="fc">{([['receipt', 'New expenses', 'When a friend adds a cost you share'], ['wallet', 'Payments', 'When a friend says they’ve paid you'], ['bell', 'Quick nudges', 'When something is still open']] as [IconName, string, string][]).map(([icon, title, sub], i) => <div key={title} className={'f ac g3' + (i < 2 ? ' bb' : '')} style={{ padding: 'var(--s3) 0' }}><span className="f ac jc fn" style={{ width: 48, height: 48, borderRadius: '50%', background: 'var(--surface)', color: 'var(--action)' }}><Icon name={icon} size={22} /></span><div className="grow"><div className="name">{title}</div><div className="t14 mut">{sub}</div></div></div>)}</div>
        <div className="fc g3" style={{ marginTop: 'auto', paddingTop: 'var(--s5)' }}><h2 className="bal b7" style={{ fontSize: 42, lineHeight: 1.0953, letterSpacing: '-.03em' }}>Nothing new</h2><p className="p18">{myGroups(w).length ? 'You’ll hear about these here.' : 'You’ll hear about these here, once you’re in a group.'}</p></div>
      </section>
    </Screen>
  );
  const isNew = (n: Notice) => !n.read || fresh.has(n.id);
  const part = (title: string, ns: Notice[]) => ns.length > 0 && (
    <section className="fc"><h2 className="h3">{title}</h2>{ns.map((n, i) => { const t = noticeWords(w, n); return (
      <article key={n.id} className={'f g3' + (i < ns.length - 1 ? ' bb' : '')} style={{ padding: 'var(--s3) 0' }}><Face of={person(w, n.by)} size={48} /><div className="grow"><div className="f g2"><h3 className="name grow">{t.title}</h3><span className="t13 mut fn" style={{ lineHeight: 1.6924 }}>{ago(n.at, now())}</span></div><p className="p14 mut">{t.text}</p>{t.link && <A to={t.link[1]} className="link">{t.link[0]}</A>}</div></article>); })}</section>
  );
  return <Screen title="Notifications" main="main g6" sheet={sheet} header={header}>{part('New', all.filter(isNew))}{part('Earlier', all.filter((n) => !isNew(n)))}</Screen>;
}

/* ---------- Messages ---------- */

const when = (t: number) => (toDay(t) === toDay(now()) ? clockTime(t) : shortDay(t));
export function Messages() {
  const w = useWorld(), [q, setQ] = useState(''), threads = myThreads(w), all = friends(w), other = (t: { people: PersonId[] }) => t.people.find((p) => p !== w.me)!;
  if (!threads.length && !all.length) return (
    <Screen title="Messages" main="f" mainStyle={{ padding: 'var(--s2) var(--s4) var(--s5)' }} header={<Top back="/home" title="Messages" />}>
      <section className="fc grow" style={{ padding: 'var(--s5)', borderRadius: 'var(--r-sheet)', background: 'var(--tint)' }}>
        <div className="fc g3">{[148, 112, 88].map((wide, i) => <div key={wide} className="f g2" style={{ alignItems: 'flex-end', justifyContent: i === 1 ? 'flex-end' : undefined }}>{i !== 1 && <Face of={{ face: 'meera' }} size={48} />}<span style={{ width: wide, height: 40, borderRadius: i === 1 ? '20px 20px 6px 20px' : '20px 20px 20px 6px', background: i === 1 ? 'var(--action)' : 'var(--surface)' }} />{i === 1 && <Face of={person(w, w.me)} size={48} />}</div>)}</div>
        <div className="fc g3" style={{ marginTop: 'auto', padding: 'var(--s5) 0 var(--s6)' }}><h2 className="bal b7" style={{ fontSize: 42, lineHeight: 1.0953, letterSpacing: '-.03em' }}>No chats yet</h2><p className="p18">You can message anyone you share a group with. Start a group to add your friends.</p></div>
        <Go to="/groups/new" icon="plus">Create a group</Go>
      </section>
    </Screen>
  );
  const has = (p: PersonId) => person(w, p).name.toLowerCase().includes(q.trim().toLowerCase());
  const hit = threads.filter((t) => has(other(t))), silent = all.filter((p) => !threads.some((t) => other(t) === p)).filter(has), showSilent = q.trim() !== '' || !threads.length;
  const none = !hit.length && !(showSilent && silent.length);
  return (
    <Screen title="Messages" main="main g2" mainStyle={{ paddingTop: 'var(--s1)' }} header={<Top back="/home" title="Messages" />}>
      <Search label="Search people" value={q} onText={setQ} />
      <ul>
        {hit.map((t) => { const p = other(t), m = t.messages[t.messages.length - 1], n = unreadIn(w, t); return (
          <li key={t.id}><A to={'/chat/' + p} className="plain f ac g3 bb" style={{ minHeight: 80, padding: 'var(--s3) 0', color: 'var(--text)' }}><Face of={person(w, p)} size={56} /><div className="grow">
            <div className="f g2" style={{ alignItems: 'baseline' }}><span className="b7" style={{ fontSize: 17, lineHeight: 1.4118 }}>{person(w, p).name}</span><span className="t13 mut grow">{tie(w, p)}</span><span className="t13 fn" style={n ? { color: 'var(--action)', fontWeight: 600 } : { color: 'var(--text-muted)' }}>{when(m.at)}</span></div>
            <div className="f ac g2"><span className="grow" style={{ fontSize: 15, lineHeight: 1.4667, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', ...(n ? { fontWeight: 600 } : { color: 'var(--text-muted)' }) }}>{m.from === w.me ? 'You: ' : ''}{m.text}</span>{n > 0 && <span className="fn b7 center t13" style={{ minWidth: 22, height: 22, padding: '0 6px', lineHeight: 1.6924, borderRadius: 'var(--r-pill)', background: 'var(--action)', color: 'var(--surface)' }}>{n}<span className="sr"> unread</span></span>}</div></div></A></li>); })}
        {showSilent && silent.map((p) => <li key={p}><A to={'/chat/' + p} className="plain f ac g3 bb" style={{ minHeight: 80, padding: 'var(--s3) 0', color: 'var(--text)' }}><Face of={person(w, p)} size={56} /><div className="grow"><div className="f g2" style={{ alignItems: 'baseline' }}><span className="b7" style={{ fontSize: 17, lineHeight: 1.4118 }}>{person(w, p).name}</span><span className="t13 mut">{tie(w, p)}</span></div><div className="mut" style={{ fontSize: 15, lineHeight: 1.4667 }}>No messages yet</div></div></A></li>)}
      </ul>
      <div role="status" className="contents">{none && <p className="p mut any" style={{ padding: 'var(--s3) 0' }}>No one matches “{q.trim()}”. Try a first name, such as {person(w, all[0] ?? other(threads[0])).name}.</p>}</div>
      {none && <Btn small look="line" style={{ alignSelf: 'flex-start' }} onClick={() => setQ('')}>Clear search</Btn>}
    </Screen>
  );
}

export function Chat() {
  const { person: id = '' } = useParams(), w = useWorld(), back = useOrigin([/^\/g\/[^/]+\/members$/, /^\/expense\/[^/]+$/, /^\/arrived\/[^/]+/, '/notifications', /^\/pay\//, '/history'], '/messages');
  const [draft, setDraft] = useState(''), end = useRef<HTMLDivElement>(null), p = w.people[id], t = w.threads.find((x) => x.id === threadId(w.me, id)), count = t?.messages.length ?? 0;
  useEffect(() => { if (p) seeThread(id); end.current?.parentElement?.scrollTo({ top: 1e6 }); }, [id, count, p]);
  if (!p || id === w.me || !(friends(w).includes(id) || t)) return <Navigate to="/messages" replace />;
  const send = () => { if (!draft.trim()) return; sendMessage(id, draft); setDraft(''); };
  const claim = openClaims(w).find((c) => c.from === id), lastIn = [...(t?.messages ?? [])].reverse().find((m) => m.from === id && /paid you/.test(m.text));
  return (
    <Screen title={`Chat with ${p.name}`} main="fc g4" mainStyle={{ padding: 'var(--s4)' }}
      header={<header className="top" style={{ gap: 'var(--s2)', borderBottom: '1px solid var(--border)' }}><Back to={back} /><Face of={p} size={40} /><div className="grow"><h1 className="b7" style={{ fontSize: 18, lineHeight: 1.3334 }}>{p.name}</h1><div className="t13 mut">{tie(w, id, true)}</div></div></header>}
      footerBar={<footer className="fn f ac g2" style={{ padding: 'var(--s2) var(--s4) var(--s5)', borderTop: '1px solid var(--border)' }}><input aria-label={'Message ' + p.name} placeholder={'Message ' + p.name} value={draft} maxLength={500} className="input grow" style={{ width: 'auto', padding: '0 var(--s4)', borderRadius: 'var(--r-pill)' }} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); send(); } }} /><button type="button" aria-label="Send" onClick={send} className="fn f ac jc" style={{ width: 48, height: 48, borderRadius: '50%', background: 'var(--action)', color: 'var(--surface)' }}><Icon name="send" /></button></footer>}>
      {!count && <p className="p mut center" style={{ margin: 'auto 0' }}>Say hello to {p.name}.</p>}
      {grouped(t?.messages ?? [], (m) => (toDay(m.at) === toDay(now()) ? 'Today' : shortDay(m.at))).map(([day, ms]) => [
        <div key={day} className="t13 b6 mut" style={{ alignSelf: 'center' }}>{day}</div>,
        ...ms.map((m) => { const me = m.from === w.me; return (
          <div key={m.id} className="fc g1" style={{ alignSelf: me ? 'flex-end' : 'flex-start', alignItems: me ? 'flex-end' : undefined, maxWidth: 278 }}><div className="any" style={{ padding: '10px 14px', fontSize: 16, lineHeight: 1.4375, textWrap: 'pretty', borderRadius: me ? '18px 18px 6px 18px' : '18px 18px 18px 6px', background: me ? 'var(--action)' : 'var(--bg)', color: me ? 'var(--surface)' : undefined }}><span className="sr">{me ? 'You: ' : p.name + ': '}</span>{m.text}</div>
            {claim && m.id === lastIn?.id && <A to={'/arrived/' + claim.id} className="f ac b7" style={{ alignSelf: 'flex-start', minHeight: 44, marginTop: 4, padding: '0 var(--s4)', border: '1.5px solid var(--action)', borderRadius: 'var(--r-pill)', fontSize: 15 }}>Check the {inr(claim.amount)}</A>}
            <span className="t12 mut" style={{ padding: '0 14px' }}>{now() - m.at < 60000 ? 'Now' : clockTime(m.at)}</span></div>); }),
      ])}
      <div ref={end} style={{ marginTop: 'calc(-1 * var(--s4))' }} />
    </Screen>
  );
}
