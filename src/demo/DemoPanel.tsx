import { useId, useState, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Btn, Chip, Sheet, Switch } from '../components/ui';
import { inr, cleanAmount, toPaise } from '../domain/money';
import { memberIds } from '../domain/ledger';
import type { PersonId } from '../domain/types';
import { addExpense, answerClaim, blankForm, claimPaid, canChange, formOf, joinGroup, openFrom, saveExpense, sendMessage } from '../store/actions';
import { STORY_NOW, onStoryDate, setClock } from '../store/clock';
import type { World } from '../store/seed';
import { change, resetAll, setApp, useApp } from '../store/store';
import { say } from '../store/toast';
import { myGroups, person } from '../store/view';
import { CODE } from '../screens/start';
import { closeDemo, useDemo } from './demoStore';

/** Hidden helper for tests: plays the friends, because there is no server and no second phone. */
export function DemoPanel() {
  const open = useDemo((s) => s.open);
  return open ? <div className="demo"><Panel /></div> : null;
}
const Part = ({ title, children }: { title: string; children: ReactNode }) => <section className="fc g2"><h3 className="label">{title}</h3>{children}</section>;
function Toggle({ name, sub, on, onChange }: { name: string; sub: string; on: boolean; onChange: (on: boolean) => void }) {
  const id = useId();
  return <div className="f ac g4" style={{ minHeight: 56 }}><div className="grow"><div id={id} className="name">{name}</div><div className="t13 mut">{sub}</div></div><Switch on={on} onChange={onChange} labelledBy={id} /></div>;
}
function Panel() {
  const s = useApp(), w = s.session ? s.worlds[s.session] : null, { pathname } = useLocation(), nav = useNavigate(), [asking, setAsking] = useState(false), [story, setStory] = useState(onStoryDate());
  const done = (text: string) => { closeDemo(); say(text); };
  const reset = () => { resetAll(); nav(s.session === 'sample' ? '/home' : '/', { replace: true }); done('Everything is back to the start.'); };
  return (
    <Sheet label="Demo panel" title="Demo panel" onClose={closeDemo}>
      <p className="p14 mut">Only for testing. Friends aren’t real here, so you answer for them.</p>
      {/^\/(phone|code)/.test(pathname) && <Part title="Phone code"><p className="p">The code is <b className="num">{CODE}</b>.</p></Part>}
      {w && <Friends w={w} done={done} here={pathname.match(/^\/g\/([^/]+)/)?.[1]} />}
      <Part title="Conditions"><div className="fc">
        <Toggle name="Network off" sub="Saving shows “Couldn’t save”" on={s.demo.offline} onChange={(offline) => setApp({ demo: { ...s.demo, offline } })} />
        <Toggle name="Friends join by themselves" sub="Nikhil and Meera, after you share a new group" on={s.demo.friendsJoin} onChange={(friendsJoin) => setApp({ demo: { ...s.demo, friendsJoin } })} />
        <Toggle name="Story date" sub="The app thinks it is 22 Dec 2026, 7 pm. Restarts the sample." on={story} onChange={(on) => { setClock(on ? STORY_NOW : null); setStory(on); resetAll(); nav(s.session === 'sample' ? '/home' : '/', { replace: true }); }} />
      </div></Part>
      {asking ? <Part title="Reset everything?"><p className="p14 mut">This clears the account you made and restarts Arun’s sample.</p><Btn look="danger" onClick={reset}>Yes, reset</Btn><Btn look="text" onClick={() => setAsking(false)}>Keep my data</Btn></Part> : <Btn look="dangerline" icon="refresh" onClick={() => setAsking(true)}>Reset all data</Btn>}
      <Btn look="text" onClick={closeDemo}>Close</Btn>
    </Sheet>
  );
}
function Friends({ w, done, here }: { w: World; done: (text: string) => void; here?: string }) {
  const groups = myGroups(w), [gid, setGid] = useState(groups.find((g) => g.id === here)?.id ?? groups[0]?.id), g = groups.find((x) => x.id === gid) ?? groups[0];
  const members = g ? memberIds(g).filter((p) => p !== w.me) : [], [pid, setPid] = useState<PersonId>(''), p = members.includes(pid) ? pid : members[0], [title, setTitle] = useState('Dinner'), [amt, setAmt] = useState('600'), [text, setText] = useState('Hi! Just checking in.');
  const waiting = w.payments.filter((x) => x.from === w.me && x.status === 'waiting'), name = p ? person(w, p).name : '', owes = g && p ? openFrom(w, g.id, p) : 0;
  const latest = g && p ? w.expenses.find((x) => x.group === g.id && x.split === 'Equally' && canChange(w, x, p)) : undefined, form = g ? blankForm(w, g.id) : null;
  return (
    <>
      {waiting.length > 0 && <Part title="Answer for the person you paid">{waiting.map((x) => <div key={x.id} className="fc g2"><p className="p14">{person(w, x.to).name}: did {inr(x.amount)} arrive?</p><div className="grid2"><Btn small onClick={() => { answerClaim(x.id, true); done(`${person(w, x.to).name} says it arrived.`); }}>Arrived</Btn><Btn small look="line" onClick={() => { answerClaim(x.id, false); done(`${person(w, x.to).name} says it hasn’t arrived.`); }}>Not arrived</Btn></div></div>)}</Part>}
      {g && <Part title="Group"><div className="f wrap g2">{groups.map((x) => <Chip key={x.id} on={x.id === g.id} onClick={() => setGid(x.id)}>{x.name}</Chip>)}</div>
        {g.invited.map((q) => <Btn key={q} small look="line" icon="users" onClick={() => { joinGroup(g.id, q); done(`${person(w, q).name} joined ${g.name}.`); }}>Let {person(w, q).name} join</Btn>)}
        <Btn small look="line" icon="clock" onClick={() => { change((x) => { x.groups.find((y) => y.id === g.id)!.linkEnds = 0; }); done(`The invite link for ${g.name} has run out.`); }}>Make the invite link run out</Btn></Part>}
      {g && p && form && <Part title="Act as a friend"><div className="f wrap g2">{members.map((q) => <Chip key={q} on={q === p} onClick={() => setPid(q)}>{person(w, q).name}</Chip>)}</div>
        <div className="grid2"><input className="input" aria-label="Expense title" value={title} maxLength={50} onChange={(e) => setTitle(e.target.value)} /><input className="input num" aria-label="Expense amount in rupees" inputMode="decimal" value={amt} onChange={(e) => setAmt(cleanAmount(e.target.value))} /></div>
        <Btn small look="line" icon="plus" disabled={!title.trim() || toPaise(amt) <= 0} onClick={() => { addExpense({ ...form, title, amount: amt, paidBy: p }, p); done(`${name} added ${title.trim()}, ${inr(toPaise(amt))}.`); }}>Add this expense as {name}</Btn>
        {latest && <Btn small look="line" icon="pencil" onClick={() => { saveExpense({ ...formOf(latest), amount: String((latest.amount + 15000) / 100) }, p); done(`${name} changed ${latest.title}.`); }}>Add ₹150 to {name}’s {latest.title}</Btn>}
        {owes > 0 && <Btn small look="line" icon="wallet" onClick={() => { claimPaid({ from: p, to: w.me, group: g.id, amount: owes, method: 'UPI' }); done(`${name} says ${inr(owes)} is on its way.`); }}>{name} says {inr(owes)} is paid</Btn>}
        <Btn small look="line" icon="wallet" onClick={() => { const has = !!person(w, p).upi; change((x) => { x.people[p].upi = has ? null : p + '@examplebank'; delete x.asked[p]; }); done(has ? `${name} has no UPI ID now.` : `${name} added a UPI ID.`); }}>{person(w, p).upi ? `Remove ${name}’s UPI ID` : `${name} adds a UPI ID`}</Btn>
        <input className="input" aria-label="Message text" value={text} maxLength={300} onChange={(e) => setText(e.target.value)} />
        <Btn small look="line" icon="send" disabled={!text.trim()} onClick={() => { sendMessage(w.me, text, p); done(`${name} sent you a message.`); }}>Send this message as {name}</Btn></Part>}
    </>
  );
}
