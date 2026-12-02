import type { Activity, Bet, BetMode, Cadence, Drop, Goal, GoalKind, Iou, Recap, RecapItem, Stake, State } from '../types';
import type { IconName } from '../ui/doodles';

export const DAY = 24 * 60 * 60 * 1000;

export const STAKES: Stake[] = [
  { id: 'boba', label: 'Boba', icon: 'boba' },
  { id: 'coffee', label: 'Coffee', icon: 'coffee' },
  { id: 'dinner', label: 'Dinner', icon: 'ramen' },
  { id: 'playlist', label: 'Pick the playlist', icon: 'headphones' },
  { id: 'dishes', label: 'Do the dishes', icon: 'sponge' },
  { id: 'dd', label: 'Be the DD', icon: 'car' },
  { id: 'post', label: 'Embarrassing post', icon: 'megaphone' },
  { id: 'bags', label: 'Carry the bags', icon: 'backpack' },
  { id: 'pizza', label: 'Pizza', icon: 'pizza' },
  { id: 'snacks', label: 'Bring snacks', icon: 'apple' },
  { id: 'dessert', label: 'Dessert', icon: 'cake' },
  { id: 'clean', label: 'Clean the room', icon: 'house' },
  { id: 'plants', label: 'Water the plants', icon: 'plant' },
  { id: 'game', label: 'They pick the game', icon: 'game' },
  { id: 'selfie', label: 'Cringe selfie', icon: 'camera' },
  { id: 'costume', label: 'Wear a costume', icon: 'ghost' },
  { id: 'karaoke', label: 'Sing karaoke', icon: 'music' },
  { id: 'pushups', label: 'Do 20 pushups', icon: 'dumbbell' },
  { id: 'dare', label: 'Truth or dare', icon: 'dice' },
  { id: 'nophone', label: 'Phone-free dinner', icon: 'phone' },
  { id: 'compliments', label: 'Compliment everyone', icon: 'star' },
];

/** Anything people type themselves. The id carries the text so different custom stakes never merge. */
export function customStake(label: string): Stake {
  const clean = label.trim().replace(/\s+/g, ' ').slice(0, 28);
  return { id: `custom-${clean.toLowerCase()}`, label: clean, icon: 'star' };
}

export const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-3);

export const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

export function dateKey(ms: number): string {
  const d = new Date(ms);
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

/** "Now" as the crew sees it, including the demo clock offset. */
export function nowMs(s: Pick<State, 'dayOffset'>): number {
  return Date.now() + s.dayOffset * DAY;
}

export function msUntilMidnight(now: number): number {
  const d = new Date(now);
  d.setHours(24, 0, 0, 0);
  return d.getTime() - now;
}

export function member(s: State, id: string) {
  return s.members.find((m) => m.id === id);
}

export function firstName(s: State, id: string): string {
  if (id === s.me) return 'You';
  return member(s, id)?.name ?? 'Someone';
}

function log(s: State, kind: Activity['kind'], text: string, memberId?: string) {
  s.activity.unshift({ id: uid(), at: nowMs(s), kind, text, memberId });
  if (s.activity.length > 40) s.activity.length = 40;
}

export function majority(s: State): number {
  return Math.floor(s.members.length / 2) + 1;
}

/** Friends who can take a side and settle a pledge: the invited audience, or the whole crew. Never the pledger. */
export function betVoters(s: State, b: Bet): string[] {
  return s.members.map((m) => m.id).filter((id) => id !== b.subjectId && (!b.audience || b.audience.includes(id)));
}

/** Votes needed to settle a bet. The person who made the pledge does not vote on their own bet. */
export function betNeed(s: State, b: Bet): number {
  return Math.floor(betVoters(s, b).length / 2) + 1;
}

export const betMode = (b: Bet): BetMode => b.mode ?? 'versus';

export function pledge(s: State, b: Bet): string {
  return `${member(s, b.subjectId)?.name ?? 'Someone'}'s pledge: ${b.text}`;
}

/* ------------------------------- goals -------------------------------- */

/** Who has to show up for the streak to survive. */
export function participants(s: State, g: Goal): string[] {
  return g.kind === 'personal' ? s.members.map((m) => m.id).filter((id) => !!g.tasks[id]) : s.members.map((m) => m.id);
}

export const unitOf = (g: Pick<Goal, 'cadence'>) => (g.cadence === 'weekly' ? 'week' : 'day');

export function streakLabel(g: Goal, n = g.streak): string {
  return `${n}-${unitOf(g)} streak`;
}

/** Weeks close on Sunday night. */
export const isWeekEnd = (ms: number) => new Date(ms).getDay() === 0;

/** Days left in the week, counting today. */
export function daysLeftInWeek(ms: number): number {
  const d = new Date(ms).getDay();
  return d === 0 ? 1 : 8 - d;
}

export function deadlineLabel(g: Goal, now: number): string {
  if (g.cadence === 'daily' || daysLeftInWeek(now) === 1) return `${countdown(msUntilMidnight(now))} left`;
  return `${daysLeftInWeek(now)} days left`;
}

export function createGoal(
  s: State,
  input: { id?: string; title: string; icon: IconName; kind: GoalKind; cadence: Cadence; stake: Stake; myTask?: string },
): State {
  const n = clone(s);
  const g: Goal = {
    id: input.id ?? uid(),
    title: input.title.trim(),
    icon: input.icon,
    kind: input.kind,
    cadence: input.cadence,
    stake: input.stake,
    streak: 0,
    best: 0,
    freezes: 1,
    tasks: input.kind === 'personal' && input.myTask?.trim() ? { [n.me]: input.myTask.trim() } : {},
    done: {},
  };
  n.goals.push(g);
  log(n, 'streak', `${firstName(n, n.me)} started ${input.kind === 'group' ? 'a group' : 'a personal'} ${input.cadence} streak: ${g.title}`, n.me);
  return n;
}

/** Set or change what you are doing for a personal goal. */
export function setTask(s: State, goalId: string, memberId: string, text: string): State {
  const n = clone(s);
  const g = n.goals.find((x) => x.id === goalId);
  const t = text.trim();
  if (!g || g.kind !== 'personal' || !t || t.length > 60) return s;
  const first = !g.tasks[memberId];
  g.tasks[memberId] = t;
  if (first) log(n, 'streak', `${firstName(n, memberId)} joined ${g.title} with "${t}"`, memberId);
  return n;
}

/* ----------------------------- check-ins ----------------------------- */

export function checkIn(s: State, goalId: string, memberId: string, proof?: { uri?: string; note?: string }): State {
  const n = clone(s);
  const g = n.goals.find((x) => x.id === goalId);
  if (!g || g.done[memberId]) return s;
  if (g.kind === 'personal' && !g.tasks[memberId]) return s;
  g.done[memberId] = { memberId, at: nowMs(n), uri: proof?.uri, note: proof?.note };
  n.stats[memberId].checkins += 1;
  const people = participants(n, g);
  const done = people.filter((id) => g.done[id]).length;
  log(n, 'checkin', g.kind === 'personal' ? `${firstName(n, memberId)} did "${g.tasks[memberId]}"` : `${firstName(n, memberId)} checked in for ${g.title}`, memberId);
  if (done === people.length) {
    log(n, 'streak', `Everyone's in for ${g.title}. Streak is safe ${g.cadence === 'weekly' ? 'this week' : 'today'}.`);
  }
  return n;
}

/** Cheer a friend's check-in (tap again to undo). You cannot cheer yourself. */
export function cheerProof(s: State, goalId: string, targetId: string, byId: string): State {
  const n = clone(s);
  const p = n.goals.find((x) => x.id === goalId)?.done[targetId];
  if (!p || byId === targetId || !n.members.some((m) => m.id === byId)) return s;
  const cheers = new Set(p.cheers ?? []);
  if (cheers.has(byId)) cheers.delete(byId);
  else cheers.add(byId);
  p.cheers = [...cheers];
  return n;
}

/** Friends needed to throw out a check-in: a majority of everyone except the person who checked in. */
export function flagNeed(s: State): number {
  return Math.floor((s.members.length - 1) / 2) + 1;
}

/** Call BS on a friend's check-in (tap again to take it back). Enough flags and it no longer counts. */
export function flagProof(s: State, goalId: string, targetId: string, byId: string): State {
  const n = clone(s);
  const g = n.goals.find((x) => x.id === goalId);
  const p = g?.done[targetId];
  if (!g || !p || byId === targetId || !n.members.some((m) => m.id === byId)) return s;
  const flags = new Set(p.flags ?? []);
  if (flags.has(byId)) flags.delete(byId);
  else flags.add(byId);
  p.flags = [...flags];
  if (p.flags.length >= flagNeed(n)) {
    delete g.done[targetId];
    n.stats[targetId].checkins = Math.max(0, n.stats[targetId].checkins - 1);
    log(n, 'break', `The crew called BS on ${firstName(n, targetId)}'s check-in. They can try again`, targetId);
  }
  return n;
}

export function nudge(s: State, goalId: string, targetId: string): State {
  const n = clone(s);
  const g = n.goals.find((x) => x.id === goalId);
  if (!g) return s;
  log(n, 'nudge', `${firstName(n, n.me)} nudged ${firstName(n, targetId)} about ${g.title}`, n.me);
  return n;
}

/** Everyone who has not checked in yet checks in (demo helper). */
export function demoEveryoneChecksIn(s: State, goalId: string, includeMe = false): State {
  let n = s;
  const g = s.goals.find((x) => x.id === goalId);
  if (!g) return s;
  for (const id of participants(s, g)) {
    if (id === s.me && !includeMe) continue;
    if (!g.done[id]) n = checkIn(n, goalId, id);
  }
  return n;
}

/* ------------------------------- day end ------------------------------ */

function addIou(n: State, debtorId: string, creditorId: string, stake: Stake, reason: string) {
  n.ious.unshift({ id: uid(), debtorId, creditorId, stake, reason, createdAt: nowMs(n) });
}

/**
 * Close out a day. Daily goals settle every day; weekly goals settle on Sunday night.
 * Each goal either keeps its streak (everyone in the streak checked in), burns a freeze, or
 * breaks. When a streak breaks, each person who missed owes one stake to someone who showed up.
 */
export function endDay(s: State, dayMs?: number): State {
  const n = clone(s);
  const closing = dayMs ?? nowMs(n);
  const items: RecapItem[] = [];
  for (const g of n.goals) {
    if (g.cadence === 'weekly' && !isWeekEnd(closing)) continue;
    const people = participants(n, g);
    const done = people.filter((id) => g.done[id]);
    const missed = people.filter((id) => !g.done[id]);
    const base = { goalId: g.id, cadence: g.cadence };
    if (done.length === 0) {
      items.push({ ...base, result: 'empty', breakers: [], ious: 0, streak: g.streak });
    } else if (missed.length === 0) {
      g.streak += 1;
      g.best = Math.max(g.best, g.streak);
      items.push({ ...base, result: 'kept', breakers: [], ious: 0, streak: g.streak });
      if (g.streak % (g.cadence === 'weekly' ? 4 : 7) === 0) log(n, 'streak', `${g.title} hit a ${streakLabel(g)}`);
    } else if (g.freezes > 0) {
      g.freezes -= 1;
      for (const id of missed) n.stats[id].misses += 1;
      items.push({ ...base, result: 'froze', breakers: missed, ious: 0, streak: g.streak });
      log(n, 'freeze', `A freeze saved the ${streakLabel(g)} on ${g.title}`);
    } else {
      let count = 0;
      missed.forEach((d, i) => {
        n.stats[d].misses += 1;
        // Each person who broke it owes one stake, handed round-robin to someone who showed up.
        addIou(n, d, done[i % done.length], g.stake, `Broke the ${g.title} streak`);
        count += 1;
      });
      const lost = g.streak;
      g.streak = 0;
      items.push({ ...base, result: 'broke', breakers: missed, ious: count, streak: lost });
      log(n, 'break', `${g.title} streak broke at ${lost}. ${missed.map((id) => firstName(n, id)).join(', ')} owe ${g.stake.label}`);
    }
    g.done = {};
  }
  n.lastDayKey = dateKey(nowMs(n));
  const recap: Recap = { at: nowMs(n), items };
  n.recap = recap;
  return n;
}

/** Demo helper: jump a day ahead and close out the day that just ended. */
export function advanceDay(s: State): State {
  const n = endDay(s);
  n.dayOffset += 1;
  n.lastDayKey = dateKey(nowMs(n));
  return n;
}

/** Demo helper: run the clock to the end of the week so weekly goals settle. */
export function advanceWeek(s: State): State {
  let n = s;
  const seen = new Map<string, RecapItem>();
  for (let i = 0; i < 7; i++) {
    const sunday = isWeekEnd(nowMs(n));
    n = advanceDay(n);
    for (const it of n.recap?.items ?? []) {
      const prev = seen.get(it.goalId);
      if (!prev || prev.result === 'empty' || it.result !== 'empty') seen.set(it.goalId, it);
    }
    if (sunday) break;
  }
  n.recap = { at: nowMs(n), items: [...seen.values()] };
  return n;
}

/** If real time moved past the stored day (app opened days later), close every missed day once. */
export function catchUp(s: State): State {
  const today = dateKey(nowMs(s));
  if (s.lastDayKey === today) return s;
  const [y, m, d] = s.lastDayKey.split('-').map(Number);
  const cursor = new Date(y, m - 1, d, 12);
  const end = nowMs(s);
  let n = s;
  let keep: Recap | null = null;
  let guard = 0;
  while (dateKey(cursor.getTime()) !== today && cursor.getTime() < end && guard++ < 21) {
    n = endDay(n, cursor.getTime());
    if (n.recap && n.recap.items.some((i) => i.result !== 'empty')) keep = n.recap;
    cursor.setDate(cursor.getDate() + 1);
  }
  if (n === s) n = clone(s);
  n.recap = keep ?? n.recap;
  n.lastDayKey = today;
  return n;
}

/* -------------------------------- bets -------------------------------- */

/** A friendly label for a closing time, like "Tonight, 11:59pm" or "Fri Dec 5, 6:00pm". */
export function closeLabel(ms: number, now: number): string {
  const d = new Date(ms);
  const h = d.getHours();
  const time = `${h % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')}${h >= 12 ? 'pm' : 'am'}`;
  const start = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const days = Math.round((start(d) - start(new Date(now))) / DAY);
  if (days === 0) return `${h >= 18 ? 'Tonight' : 'Today'}, ${time}`;
  if (days === 1) return `Tomorrow, ${time}`;
  const names = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${names[d.getDay()]} ${months[d.getMonth()]} ${d.getDate()}, ${time}`;
}

/** The moment a pledge closes for a deadline chip: the end of that day on the crew's clock. */
export function closeTimeFor(label: string, now: number): number {
  const d = new Date(now);
  d.setHours(23, 59, 0, 0);
  const l = label.toLowerCase();
  if (l.startsWith('tomorrow')) d.setDate(d.getDate() + 1);
  else if (l.startsWith('friday')) d.setDate(d.getDate() + ((5 - d.getDay() + 7) % 7));
  else if (l.startsWith('end of the week')) d.setDate(d.getDate() + ((7 - d.getDay()) % 7));
  return d.getTime();
}

/** Friends can take sides until the pledge closes. */
export function canTakeSide(s: State, b: Bet): boolean {
  return b.status === 'open' && (b.closesAt == null || nowMs(s) < b.closesAt);
}

/** Voting on whether they did it only opens once the pledge has closed. */
export function canVote(s: State, b: Bet): boolean {
  return b.status === 'open' && (b.closesAt == null || nowMs(s) >= b.closesAt);
}

export function createBet(s: State, input: { text: string; stake: Stake; closesLabel: string; closesAt?: number; mode?: BetMode; audience?: string[] }): State {
  const n = clone(s);
  const text = input.text.trim().replace(/^i will\b\s*/i, '');
  if (text.length < 4) return s;
  const bet: Bet = {
    id: uid(),
    text,
    stake: input.stake,
    mode: input.mode ?? 'backed',
    audience: input.audience && input.audience.length > 0 ? input.audience.filter((id) => id !== n.me && n.members.some((m) => m.id === id)) : undefined,
    creatorId: n.me,
    subjectId: n.me,
    yes: [n.me],
    no: [],
    votes: {},
    status: 'open',
    createdAt: nowMs(n),
    closesLabel: input.closesLabel,
    closesAt: input.closesAt ?? closeTimeFor(input.closesLabel, nowMs(n)),
  };
  n.bets.unshift(bet);
  log(n, 'bet', `${firstName(n, n.me)} pledged "I will ${text}"`, n.me);
  return n;
}

/** Take a side on someone's pledge. The person who made it is locked to "I will". */
export function joinBet(s: State, betId: string, memberId: string, side: 'yes' | 'no'): State {
  const n = clone(s);
  const b = n.bets.find((x) => x.id === betId);
  if (!b || !canTakeSide(n, b)) return s;
  if (memberId === b.subjectId && side === 'no') return s;
  if (memberId !== b.subjectId && !betVoters(n, b).includes(memberId)) return s;
  if (betMode(b) === 'backed' && side === 'no') return s;
  b.yes = b.yes.filter((id) => id !== memberId);
  b.no = b.no.filter((id) => id !== memberId);
  (side === 'yes' ? b.yes : b.no).push(memberId);
  return n;
}

export function resolveBet(n: State, b: Bet, outcome: 'yes' | 'no') {
  b.outcome = outcome;
  if (betMode(b) === 'backed') {
    const backers = b.yes.filter((id) => id !== b.subjectId);
    if (outcome === 'yes') {
      b.status = 'resolved';
      n.stats[b.subjectId].betsWon += 1;
      log(n, 'bet', `${member(n, b.subjectId)?.name ?? 'Someone'} kept it: I will ${b.text}`, b.subjectId);
      return;
    }
    if (backers.length === 0) {
      b.status = 'void';
      log(n, 'bet', `Nobody backed ${pledge(n, b)}, so no stakes`);
      return;
    }
    b.status = 'resolved';
    n.stats[b.subjectId].betsLost += 1;
    for (const w of backers) addIou(n, b.subjectId, w, b.stake, `Lost: ${pledge(n, b)}`);
    log(n, 'iou', `${firstName(n, b.subjectId)} owe${b.subjectId === n.me ? '' : 's'} ${backers.map((id) => firstName(n, id)).join(' & ')} ${b.stake.label} after ${pledge(n, b)}`);
    return;
  }
  const winners = outcome === 'yes' ? b.yes : b.no;
  const losers = outcome === 'yes' ? b.no : b.yes;
  if (winners.length === 0 || losers.length === 0) {
    b.status = 'void';
    log(n, 'bet', `Nobody took the other side, so ${pledge(n, b)} is void`);
    return;
  }
  b.status = 'resolved';
  for (const l of losers) {
    n.stats[l].betsLost += 1;
    for (const w of winners) addIou(n, l, w, b.stake, `Lost: ${pledge(n, b)}`);
  }
  for (const w of winners) n.stats[w].betsWon += 1;
  log(
    n,
    'iou',
    `${losers.map((id) => firstName(n, id)).join(', ')} owe${losers.length === 1 && losers[0] !== n.me ? 's' : ''} ${b.stake.label} after ${pledge(n, b)}`,
  );
}

export function voteBet(s: State, betId: string, memberId: string, vote: 'yes' | 'no', force = false): State {
  const n = clone(s);
  const b = n.bets.find((x) => x.id === betId);
  if (!b || b.status !== 'open' || memberId === b.subjectId || !betVoters(n, b).includes(memberId)) return s;
  if (!force && !canVote(n, b)) return s;
  b.votes[memberId] = vote;
  const yes = Object.values(b.votes).filter((v) => v === 'yes').length;
  const no = Object.values(b.votes).filter((v) => v === 'no').length;
  const need = betNeed(n, b);
  if (yes >= need) resolveBet(n, b, 'yes');
  else if (no >= need) resolveBet(n, b, 'no');
  return n;
}

/** Demo helper: the rest of the crew votes the same way as `vote`. */
export function demoRally(s: State, betId: string, vote: 'yes' | 'no'): State {
  let n = s;
  for (const m of s.members) {
    if (m.id === s.me) continue;
    n = voteBet(n, betId, m.id, vote, true);
  }
  return n;
}

/* --------------------------------- IOUs -------------------------------- */

/** The person who owes says they paid. The person owed still has to confirm. */
export function claimIou(s: State, id: string, memberId: string): State {
  const n = clone(s);
  const i = n.ious.find((x) => x.id === id);
  if (!i || i.paidAt || i.claimedAt || i.debtorId !== memberId) return s;
  i.claimedAt = nowMs(n);
  log(n, 'iou', `${firstName(n, i.debtorId)} says they paid ${firstName(n, i.creditorId)} ${i.stake.label}`, memberId);
  return n;
}

export function settleIou(s: State, id: string): State {
  const n = clone(s);
  const i = n.ious.find((x) => x.id === id);
  if (!i || i.paidAt) return s;
  i.paidAt = nowMs(n);
  log(n, 'iou', `${firstName(n, i.debtorId)} paid ${firstName(n, i.creditorId)} ${i.stake.label}`);
  return n;
}

export function openIous(s: State): Iou[] {
  return s.ious.filter((i) => !i.paidAt);
}

export function myTab(s: State) {
  const open = openIous(s);
  return {
    owedToMe: open.filter((i) => i.creditorId === s.me),
    iOwe: open.filter((i) => i.debtorId === s.me),
  };
}

/* -------------------------------- drops -------------------------------- */

export function isRevealed(d: Drop, now: number): boolean {
  return d.status === 'revealed' || (d.revealAt !== null && now >= d.revealAt);
}

export function createDrop(s: State, input: { title: string; icon: IconName; revealAt: number | null; revealLabel: string }): State {
  const n = clone(s);
  const d: Drop = {
    id: uid(),
    title: input.title.trim(),
    icon: input.icon,
    status: 'live',
    startedAt: nowMs(n),
    revealAt: input.revealAt,
    revealLabel: input.revealLabel,
    photos: [],
  };
  n.drops.unshift(d);
  log(n, 'drop', `${firstName(n, n.me)} started a drop: ${d.title}`, n.me);
  return n;
}

export function addPhotos(s: State, dropId: string, memberId: string, items: { uri: string; ratio: number }[]): State {
  const n = clone(s);
  const d = n.drops.find((x) => x.id === dropId);
  if (!d || isRevealed(d, nowMs(n))) return s;
  for (const it of items) {
    d.photos.push({ id: uid(), memberId, uri: it.uri, ratio: it.ratio, at: nowMs(n), hearts: [] });
  }
  n.stats[memberId].photos += items.length;
  return n;
}

export function revealDrop(s: State, dropId: string): State {
  const n = clone(s);
  const d = n.drops.find((x) => x.id === dropId);
  if (!d || d.status === 'revealed') return s;
  d.status = 'revealed';
  d.revealAt = nowMs(n);
  log(n, 'drop', `${d.title} was revealed (${d.photos.length} photos)`);
  return n;
}

export function heartPhoto(s: State, dropId: string, photoId: string, memberId: string): State {
  const n = clone(s);
  const p = n.drops.find((x) => x.id === dropId)?.photos.find((x) => x.id === photoId);
  if (!p) return s;
  p.hearts = p.hearts.includes(memberId) ? p.hearts.filter((i) => i !== memberId) : [...p.hearts, memberId];
  return n;
}

/* ------------------------------- awards -------------------------------- */

export type Award = { id: string; icon: IconName; title: string; memberId: string; blurb: string };

export function awards(s: State): Award[] {
  const out: Award[] = [];
  const pick = (score: (id: string) => number) => {
    let best = s.members[0].id;
    let top = -Infinity;
    for (const m of s.members) {
      const v = score(m.id);
      if (v > top) {
        top = v;
        best = m.id;
      }
    }
    return { id: best, value: top };
  };
  const rel = pick((id) => s.stats[id].checkins - s.stats[id].misses * 2);
  out.push({ id: 'rel', icon: 'medal', title: 'Most reliable', memberId: rel.id, blurb: `${s.stats[rel.id].checkins} check-ins` });
  const flake = pick((id) => s.stats[id].misses);
  out.push({ id: 'flake', icon: 'ghost', title: 'Streak breaker', memberId: flake.id, blurb: `${s.stats[flake.id].misses} misses` });
  const gambler = pick((id) => s.stats[id].betsWon);
  out.push({ id: 'bet', icon: 'dice', title: 'Sharpest bettor', memberId: gambler.id, blurb: `${s.stats[gambler.id].betsWon} bets won` });
  const photog = pick((id) => s.stats[id].photos);
  out.push({ id: 'photo', icon: 'camera', title: 'Crew photographer', memberId: photog.id, blurb: `${s.stats[photog.id].photos} photos` });
  return out;
}

export function timeAgo(at: number, now: number): string {
  const m = Math.max(0, Math.round((now - at) / 60000));
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.round(h / 24);
  return d === 1 ? 'yesterday' : `${d}d ago`;
}

export function countdown(ms: number): string {
  if (ms <= 0) return 'now';
  const m = Math.floor(ms / 60000);
  const h = Math.floor(m / 60);
  if (h >= 24) return `${Math.floor(h / 24)}d ${h % 24}h`;
  if (h >= 1) return `${h}h ${m % 60}m`;
  return `${m}m`;
}
