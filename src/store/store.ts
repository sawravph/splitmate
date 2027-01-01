import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Day, Method, Paise, PersonId, SplitKind, Shares } from '../domain/types';
import { newWorld, sampleWorld, type World } from './seed';
import { now } from './clock';

export type Session = 'sample' | 'own';

export interface ExpenseForm {
  /** Set while editing. */
  id?: string;
  group: string;
  amount: string;
  title: string;
  category: string;
  date: Day;
  note: string;
  paidBy: PersonId;
  who: PersonId[];
  split: SplitKind;
  shares: Shares;
  typed: Record<PersonId, string> | null;
}
export interface PayForm { from: PersonId; to: PersonId; group: string; amount?: Paise; method?: Method; date?: Day }
/** What just happened, for the "Added", "Recorded" and "Saved" screens. */
export interface Last { kind: 'added' | 'received' | 'arrived' | 'sent' | 'notArrived' | 'left'; group: string; was: Paise; now: Paise; expense?: string; payment?: string; other?: PersonId; amount?: Paise; owed?: Paise; method?: Method; owner?: PersonId; paid?: boolean; groupName?: string }
export interface SignUp { email: string; phone: string; name: string; face: string; upi: string }

export interface Demo { offline: boolean; friendsJoin: boolean }

export interface AppState {
  session: Session | null;
  worlds: Record<Session, World | null>;
  signUp: SignUp;
  form: ExpenseForm | null;
  edit: ExpenseForm | null;
  pay: PayForm | null;
  last: Last | null;
  demo: Demo;
  /** Not saved: the short loading state after logging in. */
  loading: boolean;
}

export const EMPTY_SIGNUP: SignUp = { email: '', phone: '', name: '', face: 'c00', upi: '' };
const START: AppState = { session: null, worlds: { sample: null, own: null }, signUp: EMPTY_SIGNUP, form: null, edit: null, pay: null, last: null, demo: { offline: false, friendsJoin: true }, loading: false };

export const useApp = create<AppState>()(persist(() => START, {
  name: 'splitmate:data',
  version: 1,
  partialize: ({ loading: _loading, ...rest }) => rest as AppState,
}));

export const setApp = (part: Partial<AppState>) => useApp.setState(part);

/** The signed-in account's data. Screens inside the app always have one. */
export const useWorld = (): World => {
  const w = useApp((s) => (s.session ? s.worlds[s.session] : null));
  if (!w) throw new Error('No one is logged in');
  return w;
};
export const world = (): World => { const s = useApp.getState(); const w = s.session && s.worlds[s.session]; if (!w) throw new Error('No one is logged in'); return w; };

/** Changes a copy of the data, then saves it. Nothing is ever half done. */
export function change<T>(fn: (w: World) => T): T {
  const s = useApp.getState();
  const w = structuredClone(world());
  const result = fn(w);
  useApp.setState({ worlds: { ...s.worlds, [s.session!]: w } });
  return result;
}

function open(session: Session, w: World) {
  const s = useApp.getState();
  useApp.setState({ session, worlds: { ...s.worlds, [session]: w }, form: null, edit: null, pay: null, last: null, loading: true });
  setTimeout(() => useApp.setState({ loading: false }), 700);
}

/** Logging in opens Arun's sample account, unless the details belong to the account made here. */
export function logIn(who: { email?: string; phone?: string } = {}) {
  const { own, sample } = useApp.getState().worlds;
  const me = own?.people[own.me];
  const mine = me && ((who.email && me.email?.toLowerCase() === who.email.trim().toLowerCase()) || (who.phone && me.phone?.replace(/\s/g, '') === who.phone.replace(/\s/g, '')));
  if (own && mine) open('own', own);
  else open('sample', sample ?? sampleWorld(now()));
}
export function finishSignUp() {
  const f = useApp.getState().signUp;
  open('own', newWorld(now(), { name: f.name.trim(), pronoun: 'they', face: f.face, upi: f.upi.trim() || null, email: f.email.trim(), phone: f.phone }));
  setApp({ signUp: EMPTY_SIGNUP, loading: false });
}
export const logOut = () => setApp({ session: null, form: null, edit: null, pay: null, last: null });
export function deleteAccount() {
  const s = useApp.getState();
  if (s.session) setApp({ worlds: { ...s.worlds, [s.session]: null }, session: null, form: null, edit: null, pay: null, last: null });
}
/** Starts again. While logged in to the sample, you stay logged in. */
export function resetAll() {
  const inSample = useApp.getState().session === 'sample';
  useApp.setState({ ...START, session: inSample ? 'sample' : null, worlds: { sample: inSample ? sampleWorld(now()) : null, own: null } });
}
