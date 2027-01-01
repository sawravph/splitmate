import { useId, useState, type ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { create } from 'zustand';
import { Icon, type IconName } from '../components/Icon';
import { A, useGo, useOrigin } from '../components/nav';
import { Amount, Btn, Bullets, Face, Field, Go, Money, Screen, Sheet, Switch, Top } from '../components/ui';
import { debts } from '../domain/ledger';
import { ink, inr, signed } from '../domain/money';
import type { Debt } from '../domain/types';
import { list } from '../domain/words';
import { online, updateMe, updateSettings } from '../store/actions';
import type { Settings } from '../store/seed';
import { deleteAccount, logOut, useApp, useWorld } from '../store/store';
import { say } from '../store/toast';
import { findGroup, myGroups, person, seenGroups, total, who } from '../store/view';
import { copyText } from './groups';
import { CharacterPicker, Dots, EMAIL_HINT, LongEnough, Submit, UPI_HINT, isEmail, isUpi, quietly } from './start';

const OFFLINE = 'Couldn’t save. Check your connection, then try again.';
const Tip = ({ icon, children }: { icon: IconName; children: ReactNode }) => <div className="f g2 t14 mut fn" style={{ alignItems: 'flex-start', padding: 'var(--s3) var(--s4)', borderRadius: 'var(--r-card)', background: 'var(--bg)' }}><Icon name={icon} /><span className="grow">{children}</span></div>;
const rowStyle = (h: number, color = 'var(--text)') => ({ minHeight: h, width: '100%', color, textAlign: 'left' as const });
const Item = ({ to, icon, children, last, h = 56, onClick }: { to: string; icon: IconName; children: string; last?: boolean; h?: number; onClick?: () => void }) => <A to={to} onClick={onClick} className={'plain f ac g3 t16 b6' + (last ? '' : ' bb')} style={rowStyle(h)}><Icon name={icon} /><span className="grow">{children}</span><Icon name="chevR" /></A>;

/* ---------- Profile ---------- */

export function Profile({ sheet }: { sheet?: ReactNode }) {
  const w = useWorld(), me = person(w, w.me), go = useGo();
  return (
    <Screen title="Profile" nav="profile" main="main nav g5" header={<Top title="Profile" />} sheet={sheet}>
      <div className="f ac wrap g3"><Face of={me} size={72} /><div className="fc grow"><h2 className="h2 any">{me.name}</h2><p className="p14 mut any">{me.email || (me.phone ? '+91 ' + me.phone.replace(/^\+91\s*/, '') : '')}</p></div><Go to="/profile/edit" look="line" small icon="pencil" iconSize={16} onClick={() => useDraft.setState({ draft: null })}>Edit</Go></div>
      <div className="fc"><Item to="/profile/notifications" icon="bell">Notification settings</Item><Item to="/history" icon="history">Payment history</Item><Item to="/profile/upi" icon="wallet">Your UPI ID</Item><Item to="/profile/how" icon="help">How splitting works</Item><Item to="/profile/help" icon="msgs" last>Help and feedback</Item></div>
      <div className="fc"><button type="button" className="f ac g3 t16 b6 bb" style={rowStyle(56)} onClick={() => { go('/login', { replace: true }); logOut(); }}><Icon name="logout" /><span className="grow">Log out</span></button><A to="/profile/delete" className="plain f ac g3 t16 b6" style={rowStyle(56, 'var(--owe)')}><Icon name="trash" /><span className="grow">Delete account</span></A></div>
      <p className="p14 mut">Your groups keep past expenses if you delete your account. Settle up first so nothing is left open.</p>
    </Screen>
  );
}

/** What was typed on Edit profile, kept while you pick a character. */
const useDraft = create<{ draft: { name: string; email: string; face: string } | null }>(() => ({ draft: null }));
export function EditProfile() {
  const w = useWorld(), me = person(w, w.me), go = useGo(), draft = useDraft((s) => s.draft) ?? { name: me.name, email: me.email ?? '', face: me.face }, [tried, setTried] = useState(false);
  const set = (p: Partial<typeof draft>) => useDraft.setState({ draft: { ...draft, ...p } }), badEmail = !(isEmail(draft.email) || (!draft.email.trim() && !!me.phone));
  const save = () => {
    if (!draft.name.trim() || badEmail) return setTried(true);
    if (!online()) return say(OFFLINE);
    updateMe({ name: draft.name.trim(), email: draft.email.trim(), face: draft.face }); go('/profile', { replace: true }); useDraft.setState({ draft: null });
  };
  return (
    <Screen title="Edit profile" main="main g5" header={<Top back="/profile" close title="Edit profile" />} footer={<Btn onClick={save}>Save changes</Btn>}>
      <div className="fn" style={{ position: 'relative', width: 128, height: 128 }}><Face of={draft} size={128} alt="Your picture" /><A to="/profile/character" onClick={() => set({})} aria-label="Change your character" className="f ac jc plain" style={{ position: 'absolute', right: -2, bottom: -2, width: 48, height: 48, borderRadius: '50%', border: '3px solid var(--surface)', background: 'var(--action)', color: 'var(--surface)' }}><Icon name="pencil" size={18} /></A></div>
      <form className="fc g5" onSubmit={quietly(save)}>
        <Field label="Name" name="name" autoComplete="name" maxLength={24} value={draft.name} onText={(name) => set({ name })} hint="Friends see this next to every share." error={tried && !draft.name.trim() ? 'Add a name so friends know it’s you.' : undefined} />
        <Field label="Email" name="email" type="email" autoComplete="email" value={draft.email} onText={(email) => set({ email })} error={tried && badEmail ? EMAIL_HINT : undefined} />
        <div className="fc g1"><span className="label">Password</span><A to="/profile/password" onClick={() => set({})} className="input plain f ac" style={{ color: 'var(--text)' }}><span className="grow">Change password</span><Icon name="chevR" /></A></div><Submit />
      </form>
    </Screen>
  );
}
export function ChangeCharacter() {
  const w = useWorld(), me = person(w, w.me), go = useGo(), draft = useDraft((s) => s.draft) ?? { name: me.name, email: me.email ?? '', face: me.face }, [face, setFace] = useState(draft.face);
  return <Screen title="Pick your character" main="main g5" mainStyle={{ paddingTop: 'var(--s1)' }} header={<Top back="/profile/edit" title="Pick your character" />} footer={<Btn onClick={() => { useDraft.setState({ draft: { ...draft, face } }); go('/profile/edit', { replace: true }); }}>Use this character</Btn>}><CharacterPicker value={face} onPick={setFace} /></Screen>;
}
/** Nothing typed here is kept: this prototype has no real passwords. */
export function ChangePassword() {
  const go = useGo(), [now, setNow] = useState(''), [next, setNext] = useState(''), ok = next.length >= 8 && !!now;
  const save = () => { if (!ok) return; if (!online()) return say(OFFLINE); go('/profile/edit', { replace: true }); say('Your password is changed.'); };
  return (
    <Screen title="Change password" main="main g4" header={<Top back="/profile/edit" title="Change password" />} footer={<Btn disabled={!ok} onClick={save}>Save password</Btn>}>
      <form className="fc g4" onSubmit={quietly(save)}><Field label="Current password" type="password" autoComplete="current-password" plain value={now} onText={setNow} /><Field label="New password" type="password" autoComplete="new-password" value={next} onText={setNext} /><Submit /></form>
      <LongEnough ok={next.length >= 8} />
      <A to="/reset" className="link b7" style={{ alignSelf: 'flex-start', minHeight: 44, fontSize: 14 }}>I forgot my current password</A>
    </Screen>
  );
}

/* ---------- UPI ID and notifications ---------- */

export function UpiId() {
  const w = useWorld(), me = person(w, w.me), go = useGo(), back = useOrigin(['/profile/help', '/notifications', /^\/g\//, '/home'], '/profile'), [upi, setUpi] = useState(me.upi ?? ''), [tried, setTried] = useState(false), bad = !!upi.trim() && !isUpi(upi);
  const save = () => { if (bad) return setTried(true); if (!online()) return say(OFFLINE); updateMe({ upi: upi.trim() || null }); go(back, { replace: true }); };
  const drop = () => { if (!online()) return say(OFFLINE); const was = upi, saved = me.upi; setUpi(''); updateMe({ upi: null }); say('UPI ID removed. Friends can’t see it now.', () => { setUpi(was); updateMe({ upi: saved }); }); };
  return (
    <Screen title="Your UPI ID" main="main g5" toastAt={upi ? 156 : 96} header={<Top back={back} title="Your UPI ID" />} footer={<><Btn onClick={save}>Save</Btn>{upi && <Btn look="text" onClick={drop}>Remove UPI ID</Btn>}</>}>
      <p className="p mut">Friends who owe you see this ID, so they can pay you in their own UPI app.</p>
      <form onSubmit={quietly(save)}><Field label="UPI ID" autoCapitalize="none" autoComplete="off" spellCheck={false} value={upi} onText={setUpi} hint="Find it in the profile section of your UPI app." error={tried && bad ? UPI_HINT : undefined} /><Submit /></form>
      <div className="fc g2"><h2 className="label">What friends see</h2><div className="f ac g3" style={{ minHeight: 72, padding: '0 var(--s4)', border: '1px solid var(--border)', borderRadius: 'var(--r-card)' }}><Face of={me} size={48} /><div className="grow"><div className="name any">Pay {me.name}</div><div className="t13 mut any">{upi || 'No UPI ID yet'}</div></div>{upi && <button type="button" className="tool" aria-label="Copy your UPI ID" onClick={async () => say((await copyText(upi)) ? 'UPI ID copied.' : 'Couldn’t copy. Press and hold the UPI ID to copy it.')}><Icon name="copy" /></button>}</div></div>
      <Tip icon="shield">SplitMate never asks for your UPI PIN. Don’t share it with anyone.</Tip>
    </Screen>
  );
}
const SETTINGS: [keyof Settings, string, string][] = [['expenses', 'New expenses', 'When someone adds a cost you share'], ['edits', 'Edits and deletes', 'When a balance changes because of an edit'], ['payments', 'Payments', 'When a friend pays you or records a payment'], ['nudges', 'Quick nudges', 'A gentle reminder when something is still open'], ['invites', 'Group invites', 'When a friend invites you']];
export function NotificationSettings() {
  const w = useWorld(), id = useId(), back = useOrigin(['/notifications'], '/profile');
  return (
    <Screen title="Notification settings" main="main g4" header={<Top back={back} title="Notification settings" />}>
      <p className="p mut">Choose what SplitMate tells you about. Alerts show up inside the app.</p>
      <div className="fc">{SETTINGS.map(([key, name, sub], i) => <div key={key} className={'f ac g4' + (i < SETTINGS.length - 1 ? ' bb' : '')} style={{ minHeight: i < SETTINGS.length - 1 ? 73 : 72 }}><div className="grow"><div id={id + key} className="name">{name}</div><div className="t13 mut">{sub}</div></div><Switch on={w.settings[key]} onChange={(on) => updateSettings({ [key]: on })} labelledBy={id + key} /></div>)}</div>
      <Tip icon="bell">Nudges are private. Only the person who owes sees them.</Tip>
    </Screen>
  );
}

/* ---------- Help ---------- */

export function HowSplitting() {
  const back = useOrigin(['/profile/help'], '/profile');
  const kinds = [['Equally', 'Everyone pays the same share.'], ['Amounts', 'You type what each person owes. It has to add up.'], ['Percent', 'You set each share as a percentage, up to 100%.'], ['Spare paise', 'If it doesn’t split evenly, the extra goes to whoever paid.']];
  return (
    <Screen title="How splitting works" main="main g5" header={<Top back={back} title="How splitting works" />}>
      <p className="p mut">₹2,000 of groceries, four people. Each dot is ₹10, and every dot has a name.</p>
      <div className="f wrap ac jb" style={{ gap: 'var(--s4) 0' }}>{[['arun', 'You', '--forest'], ['nikhil', 'Nikhil', '--action'], ['meera', 'Meera', '--brand-green'], ['farhan', 'Farhan', '--brand-lime']].map(([face, name, color]) => <Share key={name} face={face} name={name} color={color} />)}</div>
      <div className="fc g3">{kinds.map(([k, t]) => <div key={k}><h2 className="name">{k}</h2><p className="p14 mut">{t}</p></div>)}</div>
    </Screen>
  );
}
function Share({ face, name, color }: { face: string; name: string; color: string }) {
  const w = useWorld();
  return <div className="fc g2 ac"><Face of={name === 'You' ? person(w, w.me) : { face }} size={56} /><Dots color={`var(${color})`} /><span className="b6" style={{ fontSize: 14, lineHeight: 1.2858 }}>{name}</span><div className="num big" style={{ fontSize: 22, lineHeight: 1.1364 }}><Money of={50000} /></div></div>;
}
export function Help() {
  const w = useWorld(), me = person(w, w.me), id = useId(), [text, setText] = useState('');
  const send = () => { if (!online()) return say('Couldn’t send. Check your connection, then try again.'); setText(''); say('Thanks. We’ve got your message.'); };
  return (
    <Screen title="Help and feedback" main="main g4" header={<Top back="/profile" title="Help and feedback" />} footer={<Btn disabled={!text.trim()} onClick={send}>Send</Btn>}>
      <div className="fc"><Item to="/profile/how" icon="help" h={52}>How splitting works</Item><Item to="/profile/upi" icon="wallet" h={52} last>How friends pay you</Item></div>
      <div className="fc g1"><label htmlFor={id} className="label">Tell us what went wrong, or what you’d like</label><textarea id={id} className="input" style={{ height: 160 }} maxLength={1000} placeholder="I tried to…" value={text} onChange={(e) => setText(e.target.value)} /><p className="t13 mut any">We’ll reply to {me.email || 'you in the app'}.</p></div>
    </Screen>
  );
}

/* ---------- Deleting the account ---------- */

export function DeleteAccount() {
  const w = useWorld(), go = useGo(), [sure, setSure] = useState(false), groups = myGroups(w).length;
  const open = seenGroups(w).flatMap((g) => debts(w, g.id, w.me)).filter((d) => d.from === w.me || d.to === w.me).sort((a, b) => Number(b.from === w.me) - Number(a.from === w.me)), mine = open.filter((d) => d.from === w.me), theirs = open.filter((d) => d.to === w.me);
  const text = ['This can’t be undone.', mine.length || theirs.length ? [mine.length ? `You’ll still owe ${list(mine.map((d) => `${who(w, d.to)} ${inr(d.amount)}`))}` : '', theirs.length ? `${mine.length ? 'your' : 'Your'} friends will still owe you ${inr(total(theirs.map((d) => d.amount)))}` : ''].filter(Boolean).join(', and ') + '.' : ''].filter(Boolean).join(' ');
  const row = (d: Debt, i: number) => { const me = d.from === w.me, p = me ? d.to : d.from, x = me ? -d.amount : d.amount; return <div key={d.group + p} className={'f ac g3' + (i < open.length - 1 ? ' bb' : '')} style={{ minHeight: 60, padding: 'var(--s2) 0' }}><Face of={person(w, p)} size={40} /><div className="grow"><div className="name">{me ? 'You owe ' + who(w, p) : who(w, p) + ' owes you'}</div><div className="t13 mut">{findGroup(w, d.group)?.name}</div></div><Amount text={signed(x)} ink={ink(x)} /></div>; };
  const gone = () => { if (!online()) return say('Couldn’t delete. Check your connection, then try again.'); go('/deleted', { replace: true }); deleteAccount(); };
  if (sure) return <Profile sheet={<Sheet label="Delete your account" title="Delete your account?" onClose={() => setSure(false)}><p className="p mut">{text}</p><div className="fc g2"><Btn look="danger" onClick={gone}>Delete my account</Btn><Btn look="text" onClick={() => go('/profile', { replace: true })}>Keep my account</Btn></div></Sheet>} />;
  return (
    <Screen title="Delete account" main="main g4" header={<Top back="/profile" title="Delete account" />} footer={open.length ? <><Go to="/settle">Settle up first</Go><Btn look="dangerline" onClick={() => setSure(true)}>Delete without settling</Btn></> : <Btn look="dangerline" onClick={() => setSure(true)}>Delete account</Btn>}>
      <p className="p mut">{open.length ? 'Settle up first, so nothing is left open.' : 'You’re all settled, so nothing is left open.'}</p>
      {open.length > 0 && <div className="fc"><div className="sechead"><h2 className="h3">Still open</h2></div>{open.map(row)}</div>}
      <div className="fc"><div className="sechead"><h2 className="h3">What happens</h2></div><Bullets of={[...(groups ? [groups === 1 ? 'You’ll leave your group.' : `You’ll leave ${groups === 2 ? 'both' : 'all ' + groups} groups.`, 'Friends keep past expenses, with your name on them.'] : []), 'Your email, picture and UPI ID are deleted.']} /></div>
    </Screen>
  );
}
export function Deleted() {
  if (useApp((s) => !!s.session)) return <Navigate to="/home" replace />;
  return <Screen title="Account deleted" main="fc g4" mainStyle={{ padding: '88px var(--s4) var(--s4)' }} footer={<Go to="/" replace>Done</Go>}><div className="fc g2"><h1 className="big bal" style={{ fontSize: 44, lineHeight: 1.1364 }}>Your account is deleted.</h1><p className="p18">Your friends have been told you’ve left your groups. You can come back any time with a new account.</p></div></Screen>;
}
