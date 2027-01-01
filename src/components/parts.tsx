/** Larger pieces used by several screens: date picker, amount input, categories and the before-and-now balance. */
import { useRef, useState, type ReactNode } from 'react';
import { MONTHS, WEEKDAYS, addDays, fromDay, longDay, toDay } from '../domain/dates';
import { dig, ink, sign, typedRupees } from '../domain/money';
import { BASIC, SHELVES, findPictures, quickPictures, type Picture } from '../domain/pictures';
import type { Day, Group, Paise, Person } from '../domain/types';
import { addCategory } from '../store/actions';
import { now } from '../store/clock';
import { Icon } from './Icon';
import { Btn, Face, Money, Sheet } from './ui';

/** A field that looks like an input and opens a sheet. */
export function PickField({ label, value, icon = 'chevD', onOpen, before }: { label: string; value: string; icon?: 'chevD' | 'calendar'; onOpen: () => void; before?: ReactNode }) {
  return <div className="fc g1"><span className="label" aria-hidden="true">{label}</span><button type="button" aria-haspopup="dialog" aria-label={`${label}, ${value}`} onClick={onOpen} className="input f ac g2" style={{ textAlign: 'left', height: 'auto', minHeight: 48 }}>{before}<span className="grow" >{value}</span><Icon name={icon} /></button></div>;
}
export const DateField = ({ value, onOpen }: { value: Day; onOpen: () => void }) => <PickField label="Date" icon="calendar" value={longDay(value)} onOpen={onOpen} />;

/** Later days cannot be picked. */
export function DateSheet({ title = 'When was it?', value, onPick, onClose }: { title?: string; value: Day; onPick: (d: Day) => void; onClose: () => void }) {
  const today = toDay(now()), at = fromDay(value), [month, setMonth] = useState({ y: at.getFullYear(), m: at.getMonth() });
  const first = new Date(month.y, month.m, 1), count = new Date(month.y, month.m + 1, 0).getDate(), t = fromDay(today), last = month.y * 12 + month.m >= t.getFullYear() * 12 + t.getMonth();
  const move = (n: number) => { const d = new Date(month.y, month.m + n, 1); setMonth({ y: d.getFullYear(), m: d.getMonth() }); };
  const pick = (d: Day) => { onPick(d); onClose(); };
  return (
    <Sheet title={title} onClose={onClose}>
      <div className="f g2"><Btn small look="line" onClick={() => pick(today)}>Today</Btn><Btn small look="line" onClick={() => pick(addDays(today, -1))}>Yesterday</Btn></div>
      <div className="f ac">
        <button type="button" className="tool" style={{ margin: 0 }} aria-label="Month before" onClick={() => move(-1)}><Icon name="back" size={22} /></button>
        <span aria-live="polite" className="p b7 grow center">{MONTHS[month.m]} {month.y}</span>
        <button type="button" className="tool" style={{ margin: 0, color: last ? 'var(--border)' : undefined }} aria-label="Month after" disabled={last} onClick={() => move(1)}><Icon name="chevR" size={22} /></button>
      </div>
      <div>
        <div className="week mut b6 center" style={{ fontSize: 13, lineHeight: 1.8462 }} aria-hidden="true">{WEEKDAYS.map((d) => <span key={d}>{d.slice(0, 3)}</span>)}</div>
        <div className="week" style={{ minHeight: 264, alignContent: 'start' }}>
          {Array.from({ length: first.getDay() }, (_, i) => <span key={'gap' + i} />)}
          {Array.from({ length: count }, (_, i) => { const x = new Date(month.y, month.m, i + 1), d = toDay(x), on = d === value, is = d === today; return (
            <button key={d} type="button" className="day num" aria-pressed={on} aria-current={is ? 'date' : undefined} disabled={d > today} aria-label={`${WEEKDAYS[x.getDay()]} ${i + 1} ${MONTHS[month.m]} ${month.y}`} onClick={() => pick(d)} style={{ fontWeight: on || is ? 700 : 500 }}>{i + 1}{is && <span className="now" />}</button>); })}
        </div>
      </div>
      <Btn look="text" onClick={onClose}>Cancel</Btn>
    </Sheet>
  );
}

/** The large amount at the top of a form. */
export function AmountInput({ value, onText, error, autoFocus }: { value: string; onText: (t: string) => void; error?: string; autoFocus?: boolean }) {
  return (
    <>
      <label htmlFor="amt" className="label mut">Amount</label>
      <input id="amt" className="num big center" inputMode="decimal" autoComplete="off" autoFocus={autoFocus} value={value} placeholder="₹0" aria-invalid={error ? true : undefined} aria-describedby={error ? 'amtm' : undefined} onChange={(e) => onText(typedRupees(e.target.value))}
        style={{ width: '4.6429em', maxWidth: '100%', height: '1.2857em', padding: 0, border: 0, borderBottom: `2px solid ${error ? 'var(--owe)' : 'var(--action)'}`, borderRadius: 0, background: 'none', fontSize: value.length > 10 ? 40 : 56, color: error ? 'var(--owe)' : 'var(--text)' }} />
      {error && <p id="amtm" role="alert" className="err t13"><Icon name="alert" size={16} /><span>{error}</span></p>}
    </>
  );
}

/* ---------- Before and now ---------- */

const Pole = ({ label, x, side, wait }: { label: string; x: Paise; side?: boolean; wait?: string }) => <div className="grow" style={side ? { paddingLeft: 'var(--s3)' } : undefined}><div className="t13 mut">{label}</div><div className="num big" style={{ fontSize: dig(x).length > 11 ? 16 : dig(x).length > 7 ? 21 : 28, lineHeight: '32px', color: wait ? 'var(--pending)' : ink(x) }}>{wait ? '' : sign(x)}<Money of={x} /></div><div className="t13 b6" style={{ color: wait ? 'var(--pending)' : ink(x) }}>{wait ? 'Waiting for ' + wait : x > 0 ? 'You are owed' : x < 0 ? 'You owe' : 'All settled'}</div></div>;
export function BalanceMove({ group, was, now: after, labels = ['Before', 'Now'], sheet, wait }: { group: string; wait?: { on: string; amount: Paise }; was: Paise; now: Paise; labels?: [string, string]; sheet?: boolean }) {
  const H = sheet ? 'h3' : 'h2';
  return <div className="fc g2"><H className="label">Your {group} balance</H><div className="f ac g3"><Pole label={labels[0]} x={was} /><Icon name="arrowR" size={22} /><Pole label={labels[1]} x={wait ? wait.amount : after} wait={wait?.on} side /></div></div>;
}
export const Line = () => <div className="fn" style={{ height: 1, background: 'var(--border)' }} />;
/** Friend, arrow, friend. */
export function FromTo({ from, to }: { from: { of: Person; name: string }; to: { of: Person; name: string } }) {
  const one = (x: { of: Person; name: string }) => <div className="fc g2 ac fn" style={{ width: 80 }}><Face of={x.of} size={64} /><span className="pairname b7 center any">{x.name}</span></div>;
  return <div className="f ac g3" style={{ padding: '0 var(--s6)' }}>{one(from)}<span className="f ac jc grow mut"><Icon name="arrowR" size={28} /></span>{one(to)}</div>;
}
export const Facts = ({ of }: { of: [string, ReactNode, string?][] }) => <div className="fc">{of.map(([k, v, color], i) => <div key={k} className={'f ac g3 t14' + (i < of.length - 1 ? ' bb' : '')} style={{ minHeight: 44 }}><span className="grow mut">{k}</span><b className="num right" style={{ color }}>{v}</b></div>)}</div>;
export const bigNumber = (x: Paise): React.CSSProperties => ({ fontSize: dig(x).length > 10 ? 36 : 52, lineHeight: 1.1539 });

/* ---------- Categories ---------- */

export function CategoryTiles({ group, value, onPick, onAdd, keep }: { group: Group; value: string; onPick: (name: string) => void; onAdd: () => void; keep?: boolean }) {
  return (
    <div className="tiles">
      {[...BASIC, ...group.categories].map((c) => <button key={c.name} type="button" className="tile" aria-pressed={c.name === value} onClick={() => onPick(!keep && c.name === value ? '' : c.name)}><span style={{ fontSize: 24, lineHeight: 1.25 }}>{c.mark}</span><span className="any" style={{ maxWidth: '100%' }}>{c.name}</span></button>)}
      <button type="button" aria-haspopup="dialog" className="tile add" onClick={onAdd}><Icon name="plus" size={24} /><span style={{ lineHeight: '14px', marginTop: 4 }}>Add your own</span></button>
    </div>
  );
}
export function OwnCategory({ group, onDone, onClose }: { group: Group; onDone: (name: string) => void; onClose: () => void }) {
  const [name, setName] = useState(''), [pic, setPic] = useState(''), [tried, setTried] = useState(false), [more, setMore] = useState(false), [find, setFind] = useState('');
  const input = useRef<HTMLInputElement>(null), pics = useRef<HTMLDivElement>(null);
  const all = [...BASIC, ...group.categories], used = (m: string) => all.find((c) => c.mark === m)?.name;
  const save = () => {
    const n = name.trim(), same = all.find((c) => c.name.toLowerCase() === n.toLowerCase());
    if (same) return onDone(same.name);
    if (!n || !pic) { setTried(true); (n ? pics.current?.querySelector<HTMLElement>('button:not(:disabled)') : input.current)?.focus(); return; }
    addCategory(group.id, n, pic); onDone(n);
  };
  const tile = (q: Picture, height: number) => <button key={q.mark} type="button" className="pic" style={{ height }} aria-label={used(q.mark) ? `${q.name}, used for ${used(q.mark)}` : q.name} aria-pressed={q.mark === pic} disabled={!!used(q.mark)} onClick={() => { setPic(q.mark); setMore(false); setFind(''); }}><span style={{ opacity: used(q.mark) ? 0.4 : 1 }}>{q.mark}</span></button>;
  if (more) {
    const hits = findPictures(find), title = hits.length === 1 ? '1 picture' : hits.length + ' pictures', shelves = find.trim() ? (hits.length ? [{ name: title, pics: hits }] : []) : SHELVES;
    return (
      <Sheet key="more" title="Pick a picture" onClose={() => { setMore(false); setFind(''); }}>
        <div style={{ position: 'relative' }}><span style={{ position: 'absolute', left: 12, top: 14, color: 'var(--text-muted)' }}><Icon name="search" /></span><input type="text" inputMode="search" aria-label="Search pictures" autoComplete="off" value={find} placeholder="Search, such as baby or gas" className="input" style={{ paddingLeft: 42 }} onChange={(e) => setFind(e.target.value)} /></div>
        <div className="fc g4" style={{ height: 'clamp(180px, 42vh, 322px)', margin: '0 -8px', padding: '6px 8px', overflowY: 'auto', overscrollBehavior: 'contain', scrollbarWidth: 'thin' }}>
          {shelves.map((k) => <section key={k.name} aria-label={k.name} className="fn fc g2"><h3 className="label mut">{k.name}</h3><div className="pics">{k.pics.map((q) => tile(q, 48))}</div></section>)}
          {!shelves.length && <p className="p any">No picture for “{find.trim()}”. Try a simpler word, such as gift or car.</p>}
        </div>
        <p className="p14 mut">Faded pictures are already used in {group.name}.</p><span role="status" className="sr">{find.trim() ? title : ''}</span>
        <Btn look="text" onClick={() => { setMore(false); setFind(''); }}>Back</Btn>
      </Sheet>
    );
  }
  const noName = tried && !name.trim(), noPic = tried && !pic;
  return (
    <Sheet key="own" title="Add your own category" onClose={onClose}>
      <div className="fc g1"><label htmlFor="own" className="label">Name</label><input ref={input} id="own" value={name} maxLength={14} autoComplete="off" placeholder="Medicine, gifts, gym" className="input" style={noName ? { borderColor: 'var(--owe)' } : undefined} aria-invalid={noName || undefined} aria-describedby={noName ? 'ownm' : undefined} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); save(); } }} />
        <div role="alert" className="contents">{noName && <p id="ownm" className="err t13"><Icon name="alert" size={16} /><span>Give it a name, such as Medicine.</span></p>}</div></div>
      <fieldset className="fc" aria-describedby={noPic ? 'picm' : undefined}><legend className="label" style={{ padding: '0 0 var(--s1)' }}>Picture</legend>
        <div ref={pics} className="pics">{quickPictures(pic).map((q) => tile(q, 52))}<button type="button" aria-haspopup="dialog" aria-label="More pictures" className="pic t14 b7" style={{ height: 52, color: 'var(--action)', fontSize: 14 }} onClick={() => setMore(true)}>More</button></div>
        <div role="alert" className="contents">{noPic && <p id="picm" className="err t13" style={{ marginTop: 'var(--s1)' }}><Icon name="alert" size={16} /><span>Pick a picture so friends can spot it.</span></p>}</div></fieldset>
      <p className="p14 mut">Everyone in {group.name} can use it.</p>
      <div className="fc g2"><Btn onClick={save}>Add category</Btn><Btn look="text" onClick={onClose}>Cancel</Btn></div>
    </Sheet>
  );
}

/** One choice from a list, with a tick. */
export function PickSheet({ title, of, value, onPick, onClose }: { title: string; of: { id: string; name: string; face?: Person; mark?: string }[]; value: string; onPick: (id: string) => void; onClose: () => void }) {
  return (
    <Sheet title={title} onClose={onClose}>
      <div className="fc g2">{of.map((x) => <button key={x.id} type="button" className="pickrow" aria-pressed={x.id === value} onClick={() => { onPick(x.id); onClose(); }}>{x.face ? <Face of={x.face} size={40} /> : <span style={{ fontSize: 22 }}>{x.mark}</span>}<span className="grow any">{x.name}</span>{x.id === value && <Icon name="check" />}</button>)}</div>
      <Btn look="text" onClick={onClose}>Cancel</Btn>
    </Sheet>
  );
}
