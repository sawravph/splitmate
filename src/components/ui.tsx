import { useEffect, useId, useRef, useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type KeyboardEvent, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { dig, inr } from '../domain/money';
import type { Paise, Person } from '../domain/types';
import { holdToast, hush, say, useToast } from '../store/toast';
import { Icon, type IconName } from './Icon';
import { A, Back, BackLink } from './nav';
import { faceUrl, photoAlt, photoUrl } from './pictures';
import { StatusBar, type Tone } from './StatusBar';

/* ---------- Screen ---------- */

interface ScreenProps {
  /** Said by screen readers and shown in the browser tab. */
  title: string;
  tone?: Tone;
  header?: ReactNode;
  footer?: ReactNode;
  /** A finished footer, for screens with their own layout there. */
  footerBar?: ReactNode;
  children: ReactNode;
  nav?: Tab;
  /** Class and style of the scrolling middle part. */
  main?: string;
  mainStyle?: React.CSSProperties;
  busy?: boolean;
  sheet?: ReactNode;
  toastAt?: number;
  bg?: string;
}
let first = true;
export function Screen({ title, tone = 'dark', header, footer, footerBar, children, nav, main = 'main', mainStyle, busy, sheet, toastAt, bg }: ScreenProps) {
  const box = useRef<HTMLDivElement>(null);
  const { pathname } = useLocation();
  useEffect(() => { document.title = title + ' · SplitMate'; }, [title]);
  // After moving to another screen, a screen reader starts at its heading.
  useEffect(() => {
    if (first) { first = false; return; }
    const h = box.current?.querySelector<HTMLElement>('h1') ?? box.current?.querySelector<HTMLElement>('main');
    if (h && !box.current?.querySelector('[role=dialog]')) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
  }, [pathname]);
  return (
    <div ref={box} className="view" style={{ background: bg }}>
      <div className="view" inert={!!sheet}>
        {header}
        <main className={main} style={mainStyle} aria-busy={busy || undefined} aria-label={busy ? title : undefined}>{children}</main>
        {footer && <footer className="foot">{footer}</footer>}
        {footerBar}
        {nav && <Nav active={nav} />}
      </div>
      {sheet}
      <Toast at={toastAt ?? (nav || footer ? 96 : 24)} />
      <StatusBar tone={sheet ? 'light' : tone} />
    </div>
  );
}

function Toast({ at }: { at: number }) {
  const toast = useToast((s) => s.toast);
  return (
    <div role="status" className="contents">
      {toast && (
        <div key={toast.id} className="toast" style={{ bottom: at, paddingRight: toast.undo ? undefined : 'var(--s4)' }} onFocus={holdToast} onBlur={() => say(toast.text, toast.undo)}>
          <Icon name="check" />
          <span className="grow">{toast.text}</span>
          {toast.undo && <>
            <button data-undo style={{ minWidth: 44, padding: '0 var(--s2)', borderRadius: 'var(--r-input)' }} onClick={() => { toast.undo!(); hush(); }}>Undo</button>
            <button aria-label="Dismiss" onClick={hush} style={{ width: 44, height: 44, margin: '0 -10px 0 -8px', color: 'var(--surface)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon name="x" size={18} /></button>
          </>}
        </div>
      )}
    </div>
  );
}

/* ---------- Headers ---------- */

/** Small title bar: back, title, one line under it, and tools on the right. */
export function Top({ title, sub, back, children, close }: { title: string; sub?: ReactNode; back?: string; children?: ReactNode; close?: boolean }) {
  return (
    <header className="top">
      {back && (close ? <BackLink to={back} aria-label="Close" className="back"><Icon name="x" size={22} /></BackLink> : <Back to={back} />)}
      <div className="grow"><h1 className="h2">{title}</h1>{sub && <div className="caption mut">{sub}</div>}</div>
      {children}
    </header>
  );
}
export function BigHead({ title, sub, back, wrap }: { title: string; sub?: ReactNode; back?: string; wrap?: 'wrap' }) {
  return <header className="bighead">{back && <Back to={back} />}<h1 className="h1" style={{ textWrap: wrap }}>{title}</h1>{sub && <p className="p mut">{sub}</p>}</header>;
}
export function PhotoHead({ photo, height, back, children, faded }: { photo: string | null; height: number; back?: string; children?: ReactNode; faded?: boolean }) {
  return (
    <header className="photohead" style={{ height }}>
      <img src={photoUrl(photo, height === 280 ? '-tall' : '')} alt={photoAlt(photo)} style={faded ? { filter: 'grayscale(1)', opacity: .42 } : undefined} />
      <div className="tools" style={{ zIndex: 6 }}>{back && <Back to={back} photo />}<span className="grow" />{children}</div>
    </header>
  );
}

/* ---------- Buttons ---------- */

export type Look = 'main1' | 'line' | 'text' | 'white' | 'ghost' | 'danger' | 'dangerline' | 'dangertext';
interface LookProps { look?: Look; small?: boolean; icon?: IconName; iconSize?: number; children: ReactNode }
export function Btn({ look = 'main1', small, icon, children, className = '', ...rest }: LookProps & ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" {...rest} className={`btn ${look} ${small ? 'small' : ''} ${className}`}>{icon && <Icon name={icon} size={18} />}<span>{children}</span></button>;
}
export function Go({ to, look = 'main1', small, icon, iconSize = 18, children, back, onClick, style, replace }: LookProps & { to: string; back?: boolean; onClick?: () => void; style?: React.CSSProperties; replace?: boolean }) {
  const props = { to, onClick, style, replace, className: `btn ${look} ${small ? 'small' : ''}` };
  const inside = <>{icon && <Icon name={icon} size={iconSize} />}<span>{children}</span></>;
  return back ? <BackLink {...props}>{inside}</BackLink> : <A {...props}>{inside}</A>;
}

/* ---------- Fields ---------- */

interface FieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange'> { label: string; optional?: boolean; hint?: ReactNode; error?: ReactNode; onText: (text: string) => void; /** A password without the eye button. */ plain?: boolean }
export function Field({ label, optional, hint, error, onText, plain, type = 'text', ...rest }: FieldProps) {
  const id = useId(), [show, setShow] = useState(false), secret = type === 'password' && !plain, note = error ?? hint;
  return (
    <div className="fc g1">
      <label htmlFor={id} className="label">{label}{optional && <span className="b4 mut"> (optional)</span>}</label>
      <div style={{ position: 'relative' }}>
        <input {...rest} id={id} type={secret && show ? 'text' : type} className={'input' + (error ? ' bad' : '')} style={secret ? { paddingRight: 48 } : undefined} aria-invalid={error ? true : undefined} aria-describedby={note ? id + 'm' : undefined} onChange={(e) => onText(e.target.value)} />
        {secret && <button type="button" className="eye" aria-label={show ? 'Hide password' : 'Show password'} onClick={() => setShow(!show)}><Icon name={show ? 'eyeOff' : 'eye'} /></button>}
      </div>
      {error ? <p id={id + 'm'} role="alert" className="err t13"><Icon name="alert" size={16} /><span className="bal">{error}</span></p> : hint ? <p id={id + 'm'} className="t13 mut">{hint}</p> : null}
    </div>
  );
}
export function Search({ label, value, onText, focus }: { label: string; value: string; onText: (t: string) => void; focus?: boolean }) {
  const box = useRef<HTMLInputElement>(null);
  useEffect(() => { if (focus) box.current?.focus(); }, [focus]);
  return <div className="search"><Icon name="search" /><input ref={box} type="search" className="input" aria-label={label} placeholder={label} value={value} onChange={(e) => onText(e.target.value)} /></div>;
}
export function Chip({ on, children, onClick, wide }: { on: boolean; children: ReactNode; onClick: () => void; wide?: boolean }) {
  return <button type="button" className={'chip' + (wide ? ' wide' : '')} aria-pressed={on} onClick={onClick}><span className="any">{children}</span></button>;
}
export function Switch({ on, onChange, labelledBy }: { on: boolean; onChange: (on: boolean) => void; labelledBy: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-labelledby={labelledBy} onClick={() => onChange(!on)} className="f ac fn" style={{ width: 56, height: 44 }}>
      <span className="f" style={{ width: 56, height: 32, padding: 4, borderRadius: 'var(--r-pill)', background: on ? 'var(--action)' : 'var(--text-muted)', transition: 'background .15s' }}>
        <span style={{ width: 24, height: 24, borderRadius: 'var(--r-pill)', background: 'var(--surface)', transform: on ? 'none' : undefined, marginLeft: on ? 24 : 0, transition: 'margin .15s' }} />
      </span>
    </button>
  );
}

/* ---------- Pictures and money ---------- */

export const Face = ({ of, size, alt = '' }: { of: Pick<Person, 'face'>; size: number; alt?: string }) => <img className="face" src={faceUrl(of.face)} alt={alt} width={size} height={size} />;
export const Faces = ({ of, size }: { of: Person[]; size: number }) => <div className="stack">{of.slice(0, 5).map((p) => <Face key={p.id} of={p} size={size} />)}</div>;
/** A large light number. */
export const Money = ({ of }: { of: Paise }) => <><span className="rupee">₹</span>{dig(of)}</>;
export const Emoji = ({ children }: { children: string }) => <span className="emoji" aria-hidden="true">{children}</span>;
/** Number and a word under it, on the right of a row. */
export function Amount({ text, word, ink }: { text: string; word?: string; ink: string }) {
  return <div className="num right name fn" style={{ color: ink }}>{text}{word && <div className="t12 b5">{word}</div>}</div>;
}
export const rupees = inr;
export function Note({ icon, tone, children, role }: { icon?: IconName; tone: 'good' | 'wait' | 'bad' | 'info' | 'plain'; children: ReactNode; role?: 'alert' }) {
  const c = { good: ['var(--tint)', 'var(--forest)'], wait: ['var(--pending-bg)', 'var(--pending)'], bad: ['var(--owe-bg)', 'var(--owe)'], info: ['var(--info-bg)', 'var(--info)'], plain: ['var(--bg)', 'var(--text)'] }[tone];
  return <div role={role} className="f g2 t14 b6 ac" style={{ minHeight: 48, padding: 'var(--s3) var(--s4)', borderRadius: 'var(--r-input)', background: c[0], color: c[1] }}>{icon && <Icon name={icon} />}<span className="grow">{children}</span></div>;
}

/* ---------- Sheet ---------- */

/** Opens over a screen. Focus moves in, Escape or the shade closes it, and focus goes back afterwards. */
/** What opened the sheet. A second step keeps the button that opened the first one. */
let openedBy: HTMLElement | null = null;
const findOpener = () => { const at = document.activeElement as HTMLElement | null; if (!at?.closest('.sheet')) openedBy = at; return openedBy; };
export function Sheet({ label, title, onClose, children, gap = 'var(--s4)', alert }: { label?: string; title?: ReactNode; onClose: () => void; children: ReactNode; gap?: string; alert?: boolean }) {
  const box = useRef<HTMLElement>(null);
  // Noted while drawing: once the screen behind is inert, the browser may clear the focus at any moment.
  const [opener] = useState(findOpener);
  useEffect(() => {
    box.current?.focus({ preventScroll: true });
    return () => { setTimeout(() => { const to = opener?.isConnected && opener !== document.body ? opener : document.querySelector<HTMLElement>('[data-undo]'); to?.focus(); }); };
  }, [opener]);
  const key = (e: KeyboardEvent) => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); onClose(); }
    if (e.key === 'Tab' && box.current) {
      const all = [...box.current.querySelectorAll<HTMLElement>('a[href],button:not(:disabled),input,textarea')];
      const end = all[all.length - 1], start = all[0];
      if (e.shiftKey && (document.activeElement === start || document.activeElement === box.current)) { e.preventDefault(); end?.focus(); }
      else if (!e.shiftKey && document.activeElement === end) { e.preventDefault(); start?.focus(); }
    }
  };
  return (
    <>
      <div className="shade" onClick={onClose} />
      <section ref={box} role={alert ? 'alertdialog' : 'dialog'} aria-modal="true" aria-label={label ?? (typeof title === 'string' ? title : undefined)} tabIndex={-1} className="sheet" style={{ gap }} onKeyDown={key}>
        <span className="grab" />
        {title && (typeof title === 'string' ? <h2 className="h2 bal">{title}</h2> : title)}
        {children}
      </section>
    </>
  );
}
export const Bullets = ({ of }: { of: string[] }) => <ul className="p fc g2" style={{ padding: '0 0 0 20px', listStyle: 'disc' }}>{of.map((x) => <li key={x}>{x}</li>)}</ul>;

/* ---------- Bottom nav ---------- */

export type Tab = 'home' | 'groups' | 'activity' | 'profile';
export function Nav({ active }: { active: Tab }) {
  const item = (id: Tab, to: string, icon: IconName, name: string) => <A to={to} className="plain" aria-current={active === id ? 'page' : undefined}><Icon name={icon} /><span>{name}</span></A>;
  const { pathname } = useLocation(), g = pathname.match(/^\/g\/([^/]+)/)?.[1];
  return (
    <nav aria-label="Main" className="bottomnav">
      {item('home', '/home', 'house', 'Dash\u00adboard')}
      {item('groups', '/groups', 'users', 'Groups')}
      <A to={g ? '/add?group=' + g : '/add'} aria-label="Add expense" className="plus"><Icon name="plus" size={24} /></A>
      {item('activity', '/activity', 'history', 'Activ\u00adity')}
      {item('profile', '/profile', 'user', 'Profile')}
    </nav>
  );
}
