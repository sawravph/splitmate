export type PersonId = string;
/** Whole paise. ₹1 = 100. Never a fraction. */
export type Paise = number;
/** A calendar day, such as 2026-12-22. */
export type Day = string;
/** Milliseconds since 1970. */
export type Time = number;

export type Pronoun = 'he' | 'she' | 'they';
export type SplitKind = 'Equally' | 'Amounts' | 'Percent';
export type Method = 'UPI' | 'Cash' | 'Bank';
export type Shares = Record<PersonId, Paise>;

export interface Person {
  id: PersonId;
  name: string;
  pronoun: Pronoun;
  /** Key into the picture list, such as "arun" or "c03". */
  face: string;
  upi: string | null;
  email?: string;
  phone?: string;
}

export interface Member { id: PersonId; joined: Time }

export interface OwnCategory { name: string; mark: string }

export interface Group {
  id: string;
  name: string;
  about: string;
  /** Key into the photo list, a data URL, or null for no photo. */
  photo: string | null;
  owner: PersonId;
  members: Member[];
  /** People who left or were removed. Their past expenses stay. */
  past: PersonId[];
  invited: PersonId[];
  created: Time;
  code: string;
  linkEnds: Time;
  /** What the group shares: Home, Trip, Meals or your own word. */
  kind?: string;
  categories: OwnCategory[];
}

export interface Expense {
  id: string;
  group: string;
  title: string;
  category: string;
  note: string;
  amount: Paise;
  paidBy: PersonId;
  split: SplitKind;
  shares: Shares;
  /** What was typed for Amounts or Percent, so it can be edited later. */
  typed: Record<PersonId, string> | null;
  date: Day;
  addedBy: PersonId;
  at: Time;
  edit: { by: PersonId; at: Time; was: Paise; wasShares: Shares } | null;
}

/**
 * waiting: the payer says they paid, and the receiver has not answered yet.
 * settled: the receiver recorded it, or said it arrived.
 * reopened: the receiver said it did not arrive, so the money is still owed.
 */
export type PaymentStatus = 'waiting' | 'settled' | 'reopened';

export interface Payment {
  /** The receiver was reminded to check it. This happens once. */
  reminded?: boolean;
  id: string;
  group: string;
  from: PersonId;
  to: PersonId;
  amount: Paise;
  method: Method;
  date: Day;
  at: Time;
  status: PaymentStatus;
  /** What was owed just before this payment. */
  owed: Paise;
}

export interface Debt { from: PersonId; to: PersonId; amount: Paise; group: string }

export type EventKind =
  | 'added' | 'edited' | 'deleted' | 'paid' | 'arrived' | 'notArrived'
  | 'created' | 'joined' | 'left' | 'removed' | 'groupEdited' | 'owner';

export interface LogEvent {
  id: string;
  group: string;
  kind: EventKind;
  by: PersonId;
  at: Time;
  title?: string;
  expense?: string;
  payment?: string;
  amount?: Paise;
  from?: Paise;
  to?: Paise;
  shareWas?: Shares;
  shareNow?: Shares;
  detail?: string;
  other?: PersonId;
  /** Everyone who joined together. */
  people?: PersonId[];
  /** Set when the last invited person joined: how many are in now. */
  count?: number;
  method?: Method;
  left?: Paise;
}

export type NoticeKind = 'claim' | 'arrived' | 'notArrived' | 'paid' | 'added' | 'edited' | 'deleted' | 'nudge' | 'invite' | 'joined' | 'left' | 'askUpi' | 'removed' | 'owner';

export interface Notice {
  id: string;
  for: PersonId;
  kind: NoticeKind;
  by: PersonId;
  group: string;
  at: Time;
  read: boolean;
  payment?: string;
  expense?: string;
  title?: string;
  amount?: Paise;
  from?: Paise;
  share?: Paise;
  method?: Method;
  joinedAt?: Time;
  count?: number;
}

export interface Message { id: string; from: PersonId; text: string; at: Time }
export interface Thread { id: string; people: [PersonId, PersonId]; messages: Message[]; seen: Record<PersonId, Time> }
