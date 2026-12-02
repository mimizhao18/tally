import type { IconName } from './ui/doodles';

export type Member = { id: string; name: string; color: string };

export type Stake = { id: string; label: string; icon: IconName };

export type Proof = {
  memberId: string;
  at: number;
  uri?: string;
  note?: string;
  /** Live crews: the server row, needed to call BS on it. */
  id?: string;
  /** Friends who called BS. Enough of them and the check-in is thrown out. */
  flags?: string[];
  /** Friends who cheered this check-in. */
  cheers?: string[];
};

export type Cadence = 'daily' | 'weekly';
/** group: everyone does the same thing. personal: everyone brings their own, one shared streak. */
export type GoalKind = 'group' | 'personal';

export type Goal = {
  id: string;
  title: string;
  icon: IconName;
  kind: GoalKind;
  cadence: Cadence;
  /** Personal goals only: what each person committed to. Members with no entry are not in the streak yet. */
  tasks: Record<string, string>;
  /** What each person who breaks the streak owes someone who checked in. */
  stake: Stake;
  streak: number;
  best: number;
  freezes: number;
  /** Check-ins for the current day (daily goals) or week (weekly goals). */
  done: Record<string, Proof>;
};

/**
 * backed: friends back you. No doubters. If you fail you owe each backer one; if you keep it nobody owes.
 * versus ("prove me wrong"): friends can doubt you and whoever is wrong owes the winners.
 */
export type BetMode = 'backed' | 'versus';

export type Bet = {
  mode?: BetMode;
  /** Friends allowed to back, doubt and settle. Missing means the whole crew. The pledger is always in. */
  audience?: string[];
  id: string;
  /** Finishes the sentence "I will ...". */
  text: string;
  stake: Stake;
  creatorId: string;
  /** Always the creator: you can only pledge for yourself. Everyone else bets on you. */
  subjectId: string;
  yes: string[];
  no: string[];
  votes: Record<string, 'yes' | 'no'>;
  status: 'open' | 'resolved' | 'void';
  outcome?: 'yes' | 'no';
  createdAt: number;
  closesLabel: string;
  /** When sides lock and voting opens. Missing on very old bets, which allow both. */
  closesAt?: number;
};

export type Iou = {
  id: string;
  debtorId: string;
  creditorId: string;
  stake: Stake;
  reason: string;
  createdAt: number;
  /** The person who owes says they paid; the person owed confirms with paidAt. */
  claimedAt?: number;
  paidAt?: number;
};

export type Photo = {
  id: string;
  memberId: string;
  uri: string;
  ratio: number;
  at: number;
  hearts: string[];
};

export type Drop = {
  id: string;
  title: string;
  icon: IconName;
  status: 'live' | 'revealed';
  startedAt: number;
  revealAt: number | null;
  revealLabel: string;
  photos: Photo[];
};

export type Activity = {
  id: string;
  at: number;
  kind: 'checkin' | 'break' | 'freeze' | 'bet' | 'iou' | 'drop' | 'nudge' | 'streak';
  text: string;
  memberId?: string;
};

export type Stats = { checkins: number; misses: number; betsWon: number; betsLost: number; photos: number };

export type RecapItem = {
  goalId: string;
  cadence: Cadence;
  result: 'kept' | 'froze' | 'broke' | 'empty';
  breakers: string[];
  ious: number;
  streak: number;
};

export type Recap = { at: number; items: RecapItem[] };

export type State = {
  me: string;
  crew: { name: string; icon: IconName; code: string; /** Live crews only: the server lets this crew skip days. */ demo?: boolean };
  members: Member[];
  goals: Goal[];
  bets: Bet[];
  ious: Iou[];
  drops: Drop[];
  activity: Activity[];
  stats: Record<string, Stats>;
  seenReveal: Record<string, boolean>;
  dayOffset: number;
  lastDayKey: string;
  recap: Recap | null;
};
