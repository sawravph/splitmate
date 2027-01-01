import { useState } from 'react';
import { Navigate, useParams, useSearchParams } from 'react-router-dom';
import { Icon, type IconName } from '../components/Icon';
import { A, useBack, useGo, useOrigin } from '../components/nav';
import { PHOTOS, photoUrl } from '../components/pictures';
import { Amount, Btn, Chip, Face, Faces, Field, Go, PhotoHead, Screen, Sheet, Top } from '../components/ui';
import { shareWithFriends } from '../demo/friends';
import { shortDay, toDay } from '../domain/dates';
import { memberIds } from '../domain/ledger';
import type { Group } from '../domain/types';
import { list, words } from '../domain/words';
import { checkLink, createGroup, editGroup, joinGroup, linkOf, renewLink } from '../store/actions';
import { now } from '../store/clock';
import { useWorld } from '../store/store';
import { say } from '../store/toast';
import { findGroup, inOrder, myGroups, names, person, stand, who } from '../store/view';
import { pendingInvite, setPendingInvite } from './start';

export async function copyText(text: string) {
  try { await navigator.clipboard.writeText(text); return true; } catch {
    // Older phones, and pages opened over Wi-Fi without https, need this older way.
    const box = document.createElement('textarea');
    box.value = text; box.style.position = 'fixed'; box.style.opacity = '0';
    document.body.append(box); box.select();
    const ok = document.execCommand('copy'); box.remove();
    return ok;
  }
}

/* ---------- Create and edit ---------- */

const KINDS = ['Home', 'Trip', 'Meals'];
interface GroupForm { name: string; about: string; photo: string; kind: string }
function GroupFields({ form, set, error }: { form: GroupForm; set: (p: Partial<GroupForm>) => void; error?: string }) {
  const [picking, setPicking] = useState(false), [adding, setAdding] = useState(false), [draft, setDraft] = useState('');
  const [own, setOwn] = useState<string[]>(KINDS.includes(form.kind) ? [] : [form.kind]);
  const pic = PHOTOS.find((p) => p.key === form.photo) ?? PHOTOS[0];
  const add = () => {
    const name = draft.trim(); if (!name) return;
    const known = [...KINDS, ...own].find((x) => x.toLowerCase() === name.toLowerCase());
    if (!known) setOwn([...own, name]);
    set({ kind: known ?? name }); setAdding(false); setDraft('');
  };
  return (
    <>
      <div style={{ position: 'relative' }}>
        <img src={photoUrl(form.photo)} alt={pic.alt} style={{ width: '100%', height: 176, borderRadius: 'var(--r-card)' }} />
        <button type="button" aria-expanded={picking} onClick={() => setPicking(!picking)} className="f ac g2 t14 b7" style={{ position: 'absolute', right: 'var(--s3)', bottom: 'var(--s3)', minHeight: 44, padding: '0 var(--s4)', borderRadius: 'var(--r-pill)', background: 'var(--surface)', color: 'var(--action)' }}><Icon name="camera" size={18} /><span>Change picture</span></button>
      </div>
      {picking && <div role="group" aria-label="Group picture" className="g2" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
        {PHOTOS.map((p) => <button key={p.key} type="button" aria-label={p.name} aria-pressed={form.photo === p.key} onClick={() => { set({ photo: p.key }); setPicking(false); }} style={{ height: 72, padding: 3, border: `3px solid ${form.photo === p.key ? 'var(--action)' : 'transparent'}`, borderRadius: 'var(--r-card)', background: 'var(--surface)' }}><img src={photoUrl(p.key)} alt="" style={{ width: '100%', height: '100%', borderRadius: 'var(--r-input)' }} /></button>)}
      </div>}
      <Field label="Group name" maxLength={40} value={form.name} onText={(name) => set({ name })} error={error} />
      <Field label="Description" optional maxLength={60} placeholder="Rent, food and bills" value={form.about} onText={(about) => set({ about })} />
      <fieldset>
        <legend className="label" style={{ padding: '0 0 var(--s2)' }}>What are you sharing?</legend>
        <div className="f wrap g2">
          {[...KINDS, ...own].map((k) => <Chip key={k} on={form.kind === k} onClick={() => set({ kind: k })}>{k}</Chip>)}
          {!adding && <button type="button" className="chip add" onClick={() => setAdding(true)}><Icon name="plus" size={16} /><span>Add your own</span></button>}
        </div>
        {adding && <div className="f g2" style={{ paddingTop: 'var(--s3)' }}>
          <input aria-label="Your own option" autoFocus value={draft} maxLength={18} placeholder="Gym, office lunch, pets" className="input grow" onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } }} />
          <button type="button" className="btn main1 fn" style={{ minHeight: 48 }} onClick={add}>Add</button>
        </div>}
      </fieldset>
    </>
  );
}
const NAME_ERROR = 'Give the group a name.';

export function CreateGroup() {
  const go = useGo(), back = useOrigin(['/start', '/groups', '/home', '/messages'], '/groups');
  const [form, setForm] = useState<GroupForm>({ name: '', about: '', photo: 'room', kind: 'Home' }), [tried, setTried] = useState(false);
  const save = () => { if (!form.name.trim()) return setTried(true); go(`/g/${createGroup(form)}/invite?new=1`, { replace: true }); };
  return (
    <Screen title="Create a group" main="main g5" header={<Top back={back} title="Create a group" />} footer={<Btn onClick={save}>Create group</Btn>}>
      <GroupFields form={form} set={(p) => setForm({ ...form, ...p })} error={tried && !form.name.trim() ? NAME_ERROR : undefined} />
    </Screen>
  );
}
export function EditGroup() {
  const { id = '' } = useParams(), w = useWorld(), g = findGroup(w, id), back = useBack(), up = `/g/${id}/members`;
  const [form, setForm] = useState<GroupForm>({ name: g?.name ?? '', about: g?.about ?? '', photo: g?.photo ?? 'room', kind: g?.kind ?? 'Home' }), [tried, setTried] = useState(false);
  if (!g || g.owner !== w.me) return <Navigate to={g ? up : '/groups'} replace />;
  const save = () => { if (!form.name.trim()) return setTried(true); editGroup(id, form); say('Changes saved.'); back(up); };
  return (
    <Screen title="Edit group" main="main g5" header={<Top back={up} title="Edit group" sub={g.name} />} footer={<Btn onClick={save}>Save changes</Btn>}>
      <GroupFields form={form} set={(p) => setForm({ ...form, ...p })} error={tried && !form.name.trim() ? NAME_ERROR : undefined} />
    </Screen>
  );
}

/* ---------- Invite ---------- */

export function Invite() {
  const { id = '' } = useParams(), [q] = useSearchParams(), w = useWorld(), g = findGroup(w, id), fresh = q.has('new');
  const back = useOrigin([`/g/${id}`, `/g/${id}/members`], fresh ? '/groups' : `/g/${id}`);
  const [copied, setCopied] = useState(false), [sharing, setSharing] = useState(false);
  if (!g || !memberIds(g).includes(w.me)) return <Navigate to="/groups" replace />;
  if (g.owner !== w.me) return <Navigate to={`/g/${id}`} replace />;
  const link = linkOf(g), ended = g.linkEnds < now(), mine = g.owner === w.me;
  const copy = async () => { const ok = await copyText('https://' + link); setCopied(ok); say(ok ? 'Link copied. Paste it in any chat.' : 'Couldn’t copy. Press and hold the link to copy it.'); if (ok) shareWithFriends(id); };
  const share = () => { setSharing(false); say('Invite shared.'); shareWithFriends(id); };
  const late = g.invited.map((p) => person(w, p)), one = late.length === 1 ? words(late[0]) : null;
  const people = inOrder(w, g);
  return (
    <Screen title="Invite friends" main="main g3" mainStyle={{ paddingBottom: 0 }} header={<Top back={back} title="Invite friends" sub={g.name} />} footer={<Go to={`/g/${id}`} replace={fresh}>Go to {g.name}</Go>}
      sheet={sharing && <Sheet title="Share the invite" onClose={() => setSharing(false)}>
        <div style={{ padding: 'var(--s3) var(--s4)', borderRadius: 'var(--r-input)', background: 'var(--bg)' }}><div className="name">Join {g.name} on SplitMate</div><div className="t13 mut any">{link}</div></div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
          {([['msgSq', 'Messages'], ['mail', 'Email'], ['dots', 'More']] as [IconName, string][]).map(([icon, name]) => <button key={name} type="button" onClick={share} className="fc ac g2 t13 b6" style={{ minHeight: 92 }}><span className="f ac jc" style={{ width: 60, height: 60, borderRadius: 'var(--r-card)', background: 'var(--tint)', color: 'var(--action)' }}><Icon name={icon} size={26} /></span><span>{name}</span></button>)}
        </div>
        <Btn look="text" onClick={() => setSharing(false)}>Cancel</Btn>
      </Sheet>}>
      {ended ? <p className="p">This link stopped working on {shortDay(g.linkEnds)}. Make a new one to invite someone.</p> : <p className="p">Anyone with this link can join {g.name} until {shortDay(g.linkEnds)}.</p>}
      <div className="b6 any" style={{ minHeight: 56, padding: 'var(--s3) var(--s4)', borderRadius: 'var(--r-input)', background: 'var(--bg)', fontSize: 16, lineHeight: 2, color: ended ? 'var(--text-muted)' : undefined }}>{link}</div>
      {ended && mine ? <Btn icon="refresh" onClick={() => { renewLink(id); setCopied(false); say('New link ready.'); }}>Make a new link</Btn>
        : <div className="grid2"><Btn icon={copied ? 'check' : 'copy'} onClick={copy}>{copied ? 'Copied' : 'Copy link'}</Btn><Btn look="line" icon="share" onClick={() => setSharing(true)}>Share</Btn></div>}
      <div className="fc">
        <div className="sechead"><h2 className="h3">In the group</h2></div>
        {people.map((p, i) => <div key={p} className={'row' + (i < people.length - 1 ? ' bb' : '')}><Face of={person(w, p)} size={44} /><div className="grow"><div className="name">{person(w, p).name}</div><div className="t13 mut">{p === g.owner ? (p === w.me ? 'You own this group' : 'Owns this group') : joined(g, p)}</div></div></div>)}
      </div>
      <p className="p14 mut">{late.length ? `${list(late.map((p) => p.name))} ${late.length > 1 ? 'haven’t' : 'hasn’t'} opened the link yet. You can add ${one?.obj ?? 'them'} to expenses once ${one ? one.sub + (one.sub === 'they' ? ' join' : ' joins') : 'they join'}.`
        : people.length > 1 ? 'Everyone you invited has joined. Share the link again to add someone new.' : 'Nobody has joined yet. Share the link, and friends will show up here.'}</p>
    </Screen>
  );
}
export const joined = (g: Group, p: string) => { const at = g.members.find((m) => m.id === p)?.joined ?? g.created; return 'Joined ' + (toDay(at) === toDay(now()) ? 'today' : shortDay(at)); };

/* ---------- Join ---------- */

export function Join() {
  const w = useWorld(), go = useGo(), [q] = useSearchParams(), back = useOrigin(['/start', '/groups', '/home'], '/home');
  const [link, setLink] = useState(q.get('link') ? 'splitmate.app/j/' + q.get('link') : ''), [open, setOpen] = useState(!!q.get('link')), [tried, setTried] = useState(false), [asked, setAsked] = useState(false);
  const check = checkLink(w, link), g = open && check.status !== 'unknown' ? check.group : null;
  const forget = () => setPendingInvite('');
  const field = <Field label="Invite link" placeholder="splitmate.app/j/goa-trip-9p4x" autoCapitalize="none" autoCorrect="off" spellCheck={false} value={link} onText={(t) => { setLink(t); setTried(false); }}
    error={tried && check.status === 'unknown' ? (link.trim() ? 'We can’t find a group with this link. Check it, or ask your friend to send it again.' : 'Paste the link your friend sent you.') : undefined} />;
  const paste = () => { if (check.status === 'unknown') setTried(true); else setOpen(true); };

  if (!g) return (
    <Screen title="Join with a link" main="main g4" header={<Top back={back} title="Join with a link" />} footer={<><Btn onClick={paste}>Continue</Btn><Go to={back} back look="text" onClick={forget}>Not now</Go></>}>
      <p className="p mut">Paste the invite link a friend sent you.</p>
      <form onSubmit={(e) => { e.preventDefault(); paste(); }}>{field}</form>
    </Screen>
  );
  const owner = person(w, g.owner), people = inOrder(w, g);
  if (check.status === 'expired') return (
    <Screen title="Invite expired" toastAt={156} main="main g2" mainStyle={{ paddingTop: 'var(--s5)' }} header={<PhotoHead photo={g.photo} height={280} back={back} faded />}
      footer={<><Btn icon={asked ? 'check' : 'send'} disabled={asked} onClick={() => { setAsked(true); say(`${owner.name} has your message.`); }}>{asked ? `Asked ${owner.name}` : 'Ask for a new link'}</Btn><Btn look="text" onClick={() => { setLink(''); setOpen(false); forget(); }}>Paste a different link</Btn></>}>
      <h1 className="h32">Invite expired</h1><p className="p mut">This link for {g.name} stopped working on {shortDay(g.linkEnds)}. Ask {owner.name} for a new one.</p>
    </Screen>
  );
  if (check.status === 'already') return (
    <Screen title={`You’re already in ${g.name}`} tone="photo" main="main g2" mainStyle={{ paddingTop: 'var(--s5)' }} header={<PhotoHead photo={g.photo} height={280} back={back} />}
      footer={<><Go to={`/g/${g.id}`} onClick={forget}>Open {g.name}</Go><Go to="/groups" look="text" onClick={forget}>Back to my groups</Go></>}>
      <h1 className="h32">You’re already in {g.name}</h1>
      <p className="p mut">{g.owner === w.me ? 'You own this group.' : `You used this link to join ${toDay(g.members.find((m) => m.id === w.me)!.joined) === toDay(now()) ? 'today' : 'on ' + shortDay(g.members.find((m) => m.id === w.me)!.joined)}.`} Nothing more to do.</p>
      <div style={{ paddingTop: 'var(--s3)' }}><Faces of={people.map((p) => person(w, p))} size={48} /></div>
    </Screen>
  );
  return (
    <Screen title={`Join ${g.name}`} tone="photo" main="main g5" mainStyle={{ paddingTop: 'var(--s5)' }} header={<PhotoHead photo={g.photo} height={280} back={back} />}
      footer={<><Btn onClick={() => { joinGroup(g.id); forget(); go(`/g/${g.id}`, { replace: true }); }}>Join {g.name}</Btn><Go to={back} back look="text" onClick={forget}>Not now</Go></>}>
      <div className="fc g1"><h1 className="h32">{g.name}</h1><p className="p mut">{owner.name} invited you. Join to see shared costs.</p></div>
      <div className="f ac g3"><Faces of={people.map((p) => person(w, p))} size={48} /><p className="p">{list(people.map((p) => who(w, p)))} {people.length > 1 ? 'are' : 'is'} already in.</p></div>
      {field}
    </Screen>
  );
}

/* ---------- My groups ---------- */

export function MyGroups() {
  const w = useWorld(), all = myGroups(w);
  if (!all.length) return (
    <Screen title="My groups" nav="groups" main="f" mainStyle={{ padding: 'var(--s2) var(--s4) var(--s4)' }} header={<Top title="My groups" />}>
      <section className="fc grow" style={{ padding: 'var(--s5)', borderRadius: 'var(--r-sheet)', background: 'var(--tint)' }}>
        <div className="f ac">{PHOTOS.map((p, i) => <img key={p.key} src={photoUrl(p.key)} alt="" style={{ flex: '0 1 auto', minWidth: 0, width: 112, height: 'auto', aspectRatio: 1, border: '4px solid var(--tint)', borderRadius: 'var(--r-sheet)', marginLeft: i ? -20 : -4 }} />)}</div>
        <div className="fc g3" style={{ marginTop: 'auto', padding: 'var(--s5) 0 var(--s6)' }}><h2 className="bal b7" style={{ fontSize: 42, lineHeight: 1.0953, letterSpacing: '-.03em' }}>No groups yet</h2><p className="p18">Make one for your flat, a trip or a regular night out. Or join a friend’s.</p></div>
        <div className="fc g2"><Go to="/groups/new" icon="plus">Create a group</Go><Go to="/join" look="line" icon="link">Join with a link</Go></div>
      </section>
    </Screen>
  );
  return (
    <Screen title="My groups" nav="groups" main="main nav" mainStyle={{ paddingTop: 0, gap: 14 }} header={<Top title="My groups"><A to="/groups/new" aria-label="Create a group" className="tool"><Icon name="plus" size={22} /></A></Top>}>
      {all.map((g) => { const s = stand(w, g.id); return (
        <A key={g.id} to={`/g/${g.id}`} className="plain fc fn" style={{ overflow: 'hidden', border: '1px solid var(--border)', borderRadius: 'var(--r-card)', color: 'var(--text)' }}>
          <img src={photoUrl(g.photo)} alt="" style={{ width: '100%', height: 100 }} />
          <span className="f ac g3" style={{ padding: 'var(--s3) var(--s4)' }}><span className="grow"><span className="h3 b7 any" style={{ display: 'block' }}>{g.name}</span><span className="t13 mut" style={{ display: 'block' }}>{names(w, g)}</span></span><Amount text={s.amount} word={s.word} ink={s.ink} /></span>
        </A>); })}
      <Go to="/join" look="line" icon="link">Join with a link</Go>
    </Screen>
  );
}
export { pendingInvite };
