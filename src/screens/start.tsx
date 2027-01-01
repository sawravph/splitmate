import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { Navigate, useParams, useSearchParams } from 'react-router-dom';
import google from '../assets/google.png';
import apple from '../assets/apple.png';
import logo from '../assets/logo.svg';
import { Icon } from '../components/Icon';
import { A, Back, useGo, useOrigin } from '../components/nav';
import { CHARACTERS, faceUrl } from '../components/pictures';
import { BigHead, Btn, Face, Field, Go, Money, Screen, Top } from '../components/ui';
import { updateMe } from '../store/actions';
import { finishSignUp, logIn, setApp, useApp } from '../store/store';
import { say } from '../store/toast';

export const CODE = '482159';
const isEmail = (t: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(t.trim());
export const EMAIL_HINT = 'Enter a full email address, such as name@example.com.';
const isUpi = (t: string) => /^[\w.-]{2,}@[a-z][\w.-]*$/i.test(t.trim());
export const UPI_HINT = 'A UPI ID looks like name@bank.';
export { isEmail, isUpi };
const phoneText = (t: string) => { const d = t.replace(/\D/g, '').slice(0, 10); return d.length > 5 ? d.slice(0, 5) + ' ' + d.slice(5) : d; };
const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export const quietly = (fn: () => void) => (e: FormEvent) => { e.preventDefault(); fn(); };

/** An invite link that was opened before logging in. It is offered again afterwards. */
const PENDING = 'splitmate:invite';
export const pendingInvite = () => { try { return sessionStorage.getItem(PENDING) ?? ''; } catch { return ''; } };
export const setPendingInvite = (code: string) => { try { if (code) sessionStorage.setItem(PENDING, code); else sessionStorage.removeItem(PENDING); } catch { /* Paste it by hand. */ } };
export const afterLogIn = () => (pendingInvite() ? '/join?link=' + pendingInvite() : '/home');
export function InviteLink() {
  const { code = '' } = useParams(), session = useApp((s) => s.session);
  setPendingInvite(code);
  return <Navigate to={session ? '/join?link=' + code : '/signup'} replace />;
}

export function Welcome() {
  const go = useGo(), [wait] = useState(still);
  useEffect(() => { if (wait) return; const t = setTimeout(() => go('/how'), 2200); return () => clearTimeout(t); }, [wait, go]);
  return (
    <Screen title="Welcome" tone="light" bg="var(--night)" main="f">
      <A to="/how" className="plain fc g3 grow" style={{ padding: '76px var(--s5) var(--s7)', color: 'var(--surface)' }}>
        <img src={logo} alt="SplitMate" width={132} height={34} />
        <h1 className="big" style={{ margin: 'var(--s5) 0 0', fontSize: 68, lineHeight: 1.0589 }}>Split<br />the bill.<br />Keep<br />the friend.</h1>
        <p className="p" style={{ color: 'var(--tint)' }}>Shared expenses, without the awkward conversations.</p>
        {wait && <span className="p b7 f ac g2" style={{ marginTop: 'var(--s2)', color: 'var(--brand-lime)' }}>Tap to continue<Icon name="arrowR" /></span>}
        <div className="fc g3 fn" style={{ marginTop: 'auto' }}>
          <div className="h3 f jb g3" style={{ alignItems: 'baseline' }}><span>Groceries</span><span className="num">₹2,000</span></div>
          <ul className="g2" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))' }}>
            {['You', 'Nikhil', 'Meera', 'Farhan'].map((n) => <li key={n} style={{ paddingTop: 'var(--s2)', borderTop: '2px solid var(--brand-green)' }}><div className="num name">₹500</div><div className="t13" style={{ color: 'var(--tint)' }}>{n}</div></li>)}
          </ul>
        </div>
      </A>
    </Screen>
  );
}

export const Dots = ({ color }: { color: string }) => <svg className="fn" width={66} height={136} viewBox="0 0 66 136" aria-hidden="true">{Array.from({ length: 50 }, (_, i) => <circle key={i} cx={4 + (i % 5) * 14.5} cy={4 + Math.floor(i / 5) * (128 / 9)} r={4} fill={color} />)}</svg>;
export function How() {
  return (
    <Screen title="How it works" main="fc g6" mainStyle={{ padding: '64px var(--s4) var(--s4)' }} footer={<><Go to="/signup">Get started</Go><Go to="/login" look="text">I already have an account</Go></>}>
      <div className="fc g3"><h1 className="big" style={{ fontSize: 40, lineHeight: 1.15 }}>Every share, visible.</h1><p className="p mut">₹2,000 of groceries, four people. Each dot is ₹10, and every dot has a name.</p></div>
      <div className="f wrap ac jb" style={{ gap: 'var(--s4) 0' }}>
        {[['arun', 'Arun', '--forest'], ['nikhil', 'Nikhil', '--action'], ['meera', 'Meera', '--brand-green'], ['farhan', 'Farhan', '--brand-lime']].map(([face, name, color]) => (
          <div key={name} className="fc g2 ac"><Face of={{ face }} size={56} /><Dots color={`var(${color})`} /><span className="b6" style={{ fontSize: 14, lineHeight: 1.2858 }}>{name}</span><div className="num big" style={{ fontSize: 22, lineHeight: 1.1364 }}><Money of={50000} /></div></div>
        ))}
      </div>
      <ol className="fc g2" style={{ margin: 0, padding: '0 0 0 20px', fontSize: 18, lineHeight: 2.2223 }}><li>Add what was paid</li><li>Choose who shares it</li><li>See who owes what, then settle up</li></ol>
    </Screen>
  );
}

function Socials({ onPick, kind }: { onPick: () => void; kind: 'signup' | 'login' }) {
  return (
    <>
      <div className="fn g2" style={{ display: 'grid' }}>
        <button type="button" className="social" onClick={onPick}><img src={google} alt="" width={20} height={20} style={{ objectFit: 'contain' }} /><span>Continue with Google</span></button>
        <button type="button" className="social" onClick={onPick}><img src={apple} alt="" width={20} height={20} style={{ objectFit: 'contain' }} /><span>Continue with Apple</span></button>
        <A to={'/phone?for=' + kind} className="social"><Icon name="phone" /><span>Continue with phone number</span></A>
      </div>
      <div className="fn f ac g3 t14 mut"><Line /><span>or {kind === 'login' ? 'log in' : 'sign up'} with email</span><Line /></div>
    </>
  );
}
const Line = () => <span className="grow" style={{ height: 1, background: 'var(--border)' }} />;
const Swap = ({ children, to, link }: { children: ReactNode; to: string; link: string }) => <p className="t14 mut f ac jc wrap" style={{ minHeight: 52 }}>{children}&nbsp;<A to={to} className="link" style={{ minWidth: 44, padding: '0 4px', justifyContent: 'center' }}>{link}</A></p>;
/** The keyboard's own Go or Enter key works in every form. */
export const Submit = () => <button type="submit" className="sr" tabIndex={-1} aria-hidden="true">Continue</button>;

export function SignUp() {
  const go = useGo(), saved = useApp((s) => s.signUp), own = useApp((s) => s.worlds.own);
  const [email, setEmail] = useState(saved.email), [password, setPassword] = useState(''), [tried, setTried] = useState(false);
  const taken = own?.people[own.me].email?.toLowerCase() === email.trim().toLowerCase() && !!email.trim();
  const next = () => {
    if (!isEmail(email) || taken || password.length < 8) return setTried(true);
    setApp({ signUp: { ...saved, email: email.trim(), phone: '' } });
    go('/profile-setup');
  };
  return (
    <Screen title="Create your account" main="main g3" mainStyle={{ paddingTop: 'var(--s4)' }} header={<BigHead back="/how" title="Create your account" sub="It takes about a minute." />}
      footer={<><Btn onClick={next}>Create account</Btn><Swap to="/login" link="Log in">Already have an account?</Swap></>}>
      <Socials kind="signup" onPick={() => { setApp({ signUp: { ...saved, email: '', phone: '' } }); go('/profile-setup'); }} />
      <form className="fc g3" onSubmit={quietly(next)} noValidate>
        <Field label="Email" type="email" autoComplete="email" inputMode="email" value={email} onText={setEmail} error={tried && taken ? 'This email already has an account. Log in instead.' : tried && !isEmail(email) ? EMAIL_HINT : undefined} />
        <Field label="Password" type="password" autoComplete="new-password" value={password} onText={setPassword} hint="At least 8 characters." error={tried && password.length < 8 ? 'Use at least 8 characters.' : undefined} />
        <Submit />
      </form>
    </Screen>
  );
}

export function LogIn() {
  const go = useGo(), back = useOrigin(['/signup'], '/how');
  const [email, setEmail] = useState(''), [password, setPassword] = useState(''), [error, setError] = useState<'' | 'email' | 'password'>('');
  const enter = (who?: { email: string }) => { logIn(who); go(afterLogIn(), { replace: true }); };
  const next = () => { if (!isEmail(email)) setError('email'); else if (password.length < 8) setError('password'); else enter({ email }); };
  return (
    <Screen title="Log in" main="main g3" mainStyle={{ paddingTop: 'var(--s4)' }} header={<BigHead back={back} title="Welcome back" sub="Log in to see where things stand." />}
      footer={<><Btn onClick={next}>Log in</Btn><Swap to="/signup" link="Create an account">New here?</Swap></>}>
      <Socials kind="login" onPick={() => enter()} />
      <form className="fc g3" onSubmit={quietly(next)} noValidate>
        <Field label="Email" type="email" autoComplete="email" inputMode="email" value={email} onText={(t) => { setEmail(t); setError(''); }} error={error === 'email' ? EMAIL_HINT : undefined} />
        <Field label="Password" type="password" autoComplete="current-password" value={password} onText={(t) => { setPassword(t); setError(''); }} error={error === 'password' ? 'That password doesn’t match this email. Try again or reset it.' : undefined} />
        <Submit />
      </form>
      <A to="/reset" onClick={() => setApp({ signUp: { ...useApp.getState().signUp, email: email.trim() } })} className="link" style={{ alignSelf: 'flex-start' }}>Reset password</A>
    </Screen>
  );
}

export function Phone() {
  const go = useGo(), [q] = useSearchParams(), kind = q.get('for') === 'login' ? 'login' : 'signup', saved = useApp((s) => s.signUp);
  const [phone, setPhone] = useState(saved.phone), [tried, setTried] = useState(false), ok = phone.replace(/\D/g, '').length === 10;
  const next = () => { if (!ok) return setTried(true); setApp({ signUp: { ...saved, phone, email: '' } }); go('/code?for=' + kind); };
  return (
    <Screen title="Your phone number" main="main g1" mainStyle={{ paddingTop: 'var(--s5)' }} header={<BigHead back={'/' + kind} title="What’s your phone number?" sub="We’ll text you a 6-digit code to check it’s you." />}
      footer={<><Btn onClick={next}>Send code</Btn><Go to={'/' + kind} back look="text">Use email instead</Go></>}>
      <form className="fc g1" onSubmit={quietly(next)} noValidate>
        <label htmlFor="ph" className="label">Mobile number</label>
        <div className="f g2"><span className="input f ac fn b6" style={{ width: 'auto' }}>+91</span><input id="ph" type="tel" inputMode="numeric" autoComplete="tel-national" value={phone} aria-describedby="phm" aria-invalid={tried && !ok ? true : undefined} className={'input grow' + (tried && !ok ? ' bad' : '')} onChange={(e) => setPhone(phoneText(e.target.value))} /></div>
        {tried && !ok ? <p id="phm" role="alert" className="err t13"><Icon name="alert" size={16} /><span>Enter a 10-digit mobile number.</span></p> : <p id="phm" className="t13 mut">Friends won’t see your number.</p>}
        <Submit />
      </form>
    </Screen>
  );
}

export function Code() {
  const go = useGo(), [q] = useSearchParams(), kind = q.get('for') === 'login' ? 'login' : 'signup', phone = useApp((s) => s.signUp.phone);
  const [code, setCode] = useState(''), [sent, setSent] = useState(false), ok = code === CODE, wrong = code.length === 6 && !ok;
  const next = () => { if (!ok) return; if (kind === 'login') { logIn({ phone }); go(afterLogIn(), { replace: true }); } else go('/profile-setup'); };
  if (!phone) return <Navigate to={'/phone?for=' + kind} replace />;
  return (
    <Screen title="Enter the code" main="main g4" mainStyle={{ paddingTop: 'var(--s5)' }} header={<BigHead back={'/phone?for=' + kind} title="Enter the code" sub={`Sent to +91 ${phone}.`} />}
      footer={<><Btn onClick={next} disabled={!ok}>Continue</Btn><Go to={'/phone?for=' + kind} back look="text">Change number</Go></>}>
      <form className="codebox" onSubmit={quietly(next)} style={{ position: 'relative', height: 60 }}>
        <div aria-hidden="true" className="g2" style={{ position: 'absolute', inset: 0, display: 'grid', gridTemplateColumns: 'repeat(6, minmax(0, 1fr))' }}>
          {[0, 1, 2, 3, 4, 5].map((i) => <span key={i} className="num f ac jc b7" style={{ fontSize: 24, borderRadius: 'var(--r-input)', border: wrong ? '2px solid var(--owe)' : i === code.length ? '2px solid var(--action)' : '1px solid var(--text-muted)' }}>{code[i] ?? ''}</span>)}
        </div>
        <input aria-label="6-digit code" name="code" autoFocus inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} aria-invalid={wrong || undefined} aria-describedby={wrong ? 'cerr' : undefined}
          onChange={(e) => { setCode(e.target.value.replace(/\D/g, '').slice(0, 6)); setSent(false); }} style={{ position: 'absolute', inset: 0, width: '100%', height: 60, border: 0, borderRadius: 'var(--r-input)', background: 'none', color: 'transparent', caretColor: 'transparent', fontSize: 24 }} />
      </form>
      {wrong && <p id="cerr" role="alert" className="f g2 t14" style={{ color: 'var(--owe)' }}><Icon name="alert" /><span>That code isn’t right. Check the text message, or get a new code.</span></p>}
      <p className="t14 mut f ac g1 wrap" style={{ minHeight: 44 }}>Didn’t get it? <button type="button" className="link" style={{ padding: '0 4px' }} onClick={() => { setCode(''); setSent(true); }}>Send a new code</button></p>
      <div role="status" className="contents">{sent && <p className="t14 b6" style={{ color: 'var(--action)' }}>New code sent.</p>}</div>
    </Screen>
  );
}

export function Reset() {
  const go = useGo(), world = useApp((s) => (s.session ? s.worlds[s.session] : null)), back = useOrigin(['/profile/password'], '/login');
  const [email, setEmail] = useState(world?.people[world.me].email ?? useApp.getState().signUp.email), [tried, setTried] = useState(false);
  const next = () => { if (!isEmail(email)) return setTried(true); setApp({ signUp: { ...useApp.getState().signUp, email: email.trim() } }); go('/reset/sent'); };
  return (
    <Screen title="Reset your password" main="main g4" mainStyle={{ paddingTop: 'var(--s5)' }} header={<BigHead back={back} title="Reset your password" sub="We’ll email you a link to choose a new one." />}
      footer={<><Btn onClick={next}>Send link</Btn>{world ? <Go to={back} back look="text">Not now</Go> : <Go to="/login" back look="text">Back to log in</Go>}</>}>
      <form onSubmit={quietly(next)} noValidate><Field label="Email" type="email" autoComplete="email" value={email} onText={setEmail} error={tried && !isEmail(email) ? EMAIL_HINT : undefined} /><Submit /></form>
    </Screen>
  );
}
export function ResetSent() {
  const email = useApp((s) => s.signUp.email);
  return (
    <Screen title="Check your email" toastAt={156} main="main g4" header={<BigHead back="/reset" title="Check your email" sub={`We sent a link to ${email || 'your email'}. It works for 30 minutes.`} />}
      footer={<><Go to="/reset/new">Open email app</Go><Go to="/reset" back look="text">Use a different email</Go></>}>
      <div className="t14 mut f ac wrap">Not there? Check spam, or <button type="button" className="link" style={{ padding: '0 4px' }} onClick={() => say('Link sent again.')}>send it again</button></div>
    </Screen>
  );
}
export function NewPassword() {
  const go = useGo(), session = useApp((s) => s.session), email = useApp((s) => s.signUp.email);
  const [password, setPassword] = useState(''), ok = password.length >= 8;
  const next = () => { if (!ok) return; if (!session) logIn({ email }); go('/home', { replace: true }); };
  return (
    <Screen title="Choose a new password" main="main g4" mainStyle={{ paddingTop: 'var(--s5)' }} header={<BigHead back="/reset/sent" title="Choose a new password" sub="You’ll use it next time you log in with email." />}
      footer={<Btn onClick={next} disabled={!ok}>Save and log in</Btn>}>
      <form onSubmit={quietly(next)}><Field label="New password" type="password" autoComplete="new-password" value={password} onText={setPassword} /><Submit /></form>
      <LongEnough ok={ok} />
    </Screen>
  );
}
export const LongEnough = ({ ok }: { ok: boolean }) => <div role="status" className="contents">{ok ? <p className="t14 b6 f ac g2" style={{ color: 'var(--action)' }}><Icon name="check" size={18} /><span>Long enough</span></p> : <p className="t14 mut">Use at least 8 characters.</p>}</div>;

/** The new account's details, before and after it exists. */
function useDraftMe() {
  const signUp = useApp((s) => s.signUp), world = useApp((s) => (s.session ? s.worlds[s.session] : null));
  const me = world?.people[world.me];
  return { exists: !!me, name: me?.name ?? signUp.name, face: me?.face ?? signUp.face, upi: me ? me.upi ?? '' : signUp.upi, set: (p: Partial<{ name: string; face: string; upi: string }>) => (me ? updateMe({ ...p, ...(p.upi !== undefined && { upi: p.upi.trim() || null }) }) : setApp({ signUp: { ...useApp.getState().signUp, ...p } })) };
}
export function ProfileSetup() {
  const go = useGo(), me = useDraftMe(), [name, setName] = useState(me.name), [upi, setUpi] = useState(me.upi), [tried, setTried] = useState(false);
  const badUpi = !!upi.trim() && !isUpi(upi);
  const keep = () => me.set({ name: name.trim() || me.name, upi: badUpi ? '' : upi });
  const next = () => { if (!name.trim() || badUpi) return setTried(true); me.set({ name: name.trim(), upi }); if (!me.exists) finishSignUp(); go(pendingInvite() ? '/join?link=' + pendingInvite() : '/start'); };
  return (
    <Screen title="Set up your profile" main="main g4" mainStyle={{ paddingTop: 'var(--s5)' }} header={<BigHead back={me.exists ? undefined : '/signup'} title="What should friends call you?" sub="They’ll see your name and picture next to every share." />} footer={<Btn onClick={next}>Continue</Btn>}>
      <div style={{ position: 'relative', width: 160, height: 160 }}>
        <Face of={me} size={160} alt="Your picture" />
        <A to="/character" onClick={keep} aria-label="Change your character" className="f ac jc plain" style={{ position: 'absolute', right: -2, bottom: -2, width: 48, height: 48, borderRadius: '50%', border: '3px solid var(--surface)', background: 'var(--action)', color: 'var(--surface)' }}><Icon name="pencil" size={18} /></A>
      </div>
      <A to="/character" onClick={keep} className="link" style={{ alignSelf: 'flex-start', fontSize: 16, lineHeight: 1.5 }}>Pick a different character</A>
      <form className="fc g4" onSubmit={quietly(next)}>
        <Field label="Name" autoComplete="given-name" maxLength={24} value={name} onText={setName} error={tried && !name.trim() ? 'Add a name so friends know it’s you.' : undefined} />
        <Field label="UPI ID" optional placeholder="name@bank" autoCapitalize="none" value={upi} onText={setUpi} hint="So friends can pay you. You can add it later." error={tried && badUpi ? UPI_HINT : undefined} />
        <Submit />
      </form>
    </Screen>
  );
}
export function CharacterPicker({ value, onPick }: { value: string; onPick: (key: string) => void }) {
  const chosen = CHARACTERS.find((c) => faceUrl(c.key) === faceUrl(value))?.key ?? (value === 'arun' ? 'c00' : value);
  return (
    <>
      <img src={faceUrl(chosen)} alt="Your picture" width={144} height={144} className="face" style={{ alignSelf: 'center' }} />
      <div role="group" aria-label="Characters" className="g3" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))' }}>
        {CHARACTERS.map((c) => <button key={c.key} type="button" aria-label={c.name} aria-pressed={chosen === c.key} onClick={() => onPick(c.key)} style={{ padding: 3, aspectRatio: 1, border: `3px solid ${chosen === c.key ? 'var(--action)' : 'transparent'}`, borderRadius: '50%', background: 'var(--surface)' }}><img src={faceUrl(c.key)} alt="" style={{ width: '100%', height: '100%', borderRadius: '50%' }} /></button>)}
      </div>
    </>
  );
}
export function Character() {
  const go = useGo(), me = useDraftMe(), [face, setFace] = useState(me.face);
  return (
    <Screen title="Pick your character" main="main g5" mainStyle={{ paddingTop: 'var(--s1)' }} header={<Top back="/profile-setup" title="Pick your character" />} footer={<Btn onClick={() => { me.set({ face }); go('/profile-setup', { replace: true }); }}>Use this character</Btn>}>
      <CharacterPicker value={face} onPick={setFace} />
    </Screen>
  );
}

export function Start() {
  const w = useApp((s) => (s.session ? s.worlds[s.session] : null)), name = w?.people[w.me].name ?? '';
  return (
    <Screen title="Start sharing" main="g3" mainStyle={{ padding: 'var(--s6) var(--s4) var(--s4)', display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', alignContent: 'start' }} header={<BigHead wrap="wrap" back="/profile-setup" title={`Hi ${name}. Who do you share with?`} sub="Start a group, or join one a friend made." />} footer={<Go to="/home" look="text" replace>Do this later</Go>}>
      {([['/groups/new', 'users', 'Create a group', 'For a flat, a trip or a regular night out', true], ['/join', 'link', 'Join with a link', 'Paste the invite a friend sent you', false]] as const).map(([to, icon, title, sub, dark]) => (
        <A key={to} to={to} className="plain card fc g4" style={{ minHeight: 148, background: dark ? 'var(--action)' : 'var(--tint)', color: dark ? 'var(--surface)' : 'var(--text)' }}>
          <span className="f jb" style={{ alignItems: 'flex-start', color: dark ? undefined : 'var(--action)' }}><Icon name={icon} size={32} stroke={1.5} /><Icon name="chevR" /></span>
          <span className="fc g1"><span className="h3 b7">{title}</span><span className="t14" style={{ color: dark ? 'var(--tint)' : 'var(--text-muted)' }}>{sub}</span></span>
        </A>
      ))}
    </Screen>
  );
}
export { Back };
