import { DAY, closeTimeFor, daysLeftInWeek, dateKey, nowMs, uid } from '../logic/engine';
import type { Action } from '../store/store';
import type { Activity, Bet, Drop, Goal, Iou, Member, Photo, Proof, Recap, RecapItem, Stake, State, Stats } from '../types';
import type { IconName } from '../ui/doodles';
import { supabase } from './client';

/* ---------------------------------- helpers --------------------------------- */

const ms = (iso: string | null | undefined) => (iso ? new Date(iso).getTime() : 0);

/** Postgres `date` ("2026-12-02") as a local midnight. */
function dayStart(d: string): Date {
  const [y, m, dd] = d.split('-').map(Number);
  return new Date(y, m - 1, dd);
}

const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Monday of the week containing `d`, as ymd. Weeks run Monday to Sunday. */
function weekStart(d: Date): string {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
  return ymd(x);
}

function fail(error: { message: string } | null) {
  if (error) throw new Error(error.message);
}

export const PALETTE = ['#FF7A59', '#4C8DFF', '#2EC4A0', '#B26BFF', '#FFB020', '#FF5C93', '#5B6CFF', '#00A3A3'];

/* ----------------------------- storage (photos) ----------------------------- */

const SIGN_FOR = 60 * 60 * 6;
/** Signed URLs are reused until shortly before they expire, so a refresh never makes every photo reload. */
const urlCache = new Map<string, { url: string; exp: number }>();

async function signed(bucket: 'proofs' | 'photos', paths: string[]): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  const now = Date.now();
  const missing: string[] = [];
  for (const path of new Set(paths.filter(Boolean))) {
    const hit = urlCache.get(`${bucket}/${path}`);
    if (hit && hit.exp - now > 30 * 60 * 1000) out[path] = hit.url;
    else missing.push(path);
  }
  if (missing.length === 0) return out;
  const { data } = await supabase.storage.from(bucket).createSignedUrls(missing, SIGN_FOR);
  for (const row of data ?? []) {
    if (row.path && row.signedUrl) {
      out[row.path] = row.signedUrl;
      urlCache.set(`${bucket}/${row.path}`, { url: row.signedUrl, exp: now + SIGN_FOR * 1000 });
    }
  }
  return out;
}

/** Forget cached links, for example when someone signs out. */
export function clearUrlCache() {
  urlCache.clear();
}

async function upload(bucket: 'proofs' | 'photos', path: string, uri: string): Promise<void> {
  const res = await fetch(uri);
  const body = await res.arrayBuffer();
  const { error } = await supabase.storage.from(bucket).upload(path, body, { contentType: 'image/jpeg', upsert: false });
  fail(error);
}

/* ------------------------------ crew membership ----------------------------- */

export async function myCrewId(): Promise<string | null> {
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) return null;
  const { data, error } = await supabase.from('crew_members').select('crew_id, joined_at').eq('user_id', u.user.id).order('joined_at', { ascending: true }).limit(1);
  fail(error);
  return data?.[0]?.crew_id ?? null;
}

export async function saveProfile(name: string): Promise<void> {
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) throw new Error('Sign in first');
  const color = PALETTE[Math.abs([...u.user.id].reduce((a, c) => a * 31 + c.charCodeAt(0), 7)) % PALETTE.length];
  const { error } = await supabase.from('profiles').upsert({ id: u.user.id, name: name.trim().slice(0, 20), color });
  fail(error);
}

export async function createCrew(name: string, icon: IconName, demo: boolean): Promise<string> {
  const zone = (() => {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || null;
    } catch {
      return null;
    }
  })();
  const { data, error } = await supabase.rpc('create_crew', { p_name: name.trim(), p_icon: icon, p_demo: demo, p_tz: zone });
  fail(error);
  return data as string;
}

export async function joinCrew(code: string): Promise<string> {
  const { data, error } = await supabase.rpc('join_crew', { p_code: code.trim().toUpperCase() });
  fail(error);
  return data as string;
}

/* --------------------------------- fetching -------------------------------- */

type Row = Record<string, any>;

export async function fetchState(crewId: string, me: string, seenReveal: Record<string, boolean>): Promise<State> {
  const q = (t: string) => supabase.from(t).select('*').eq('crew_id', crewId);
  const [crewR, memR, goalR, taskR, ciR, betR, sideR, voteR, iouR, dropR, actR, statR, flagR, cheerR] = await Promise.all([
    supabase.from('crews').select('*').eq('id', crewId).single(),
    q('crew_members'),
    q('goals').order('sort', { ascending: true }),
    q('goal_tasks'),
    q('checkins').order('created_at', { ascending: true }),
    q('bets').order('created_at', { ascending: false }),
    q('bet_sides'),
    q('bet_votes'),
    q('ious').order('created_at', { ascending: false }),
    q('drops').order('created_at', { ascending: false }),
    q('activity').order('created_at', { ascending: false }).limit(40),
    supabase.rpc('crew_stats', { p_crew: crewId }),
    q('checkin_flags'),
    q('checkin_cheers'),
  ]);
  for (const r of [crewR, memR, goalR, taskR, ciR, betR, sideR, voteR, iouR, dropR, actR, statR, flagR, cheerR]) fail(r.error);
  const flagRows = (flagR.data ?? []) as Row[];
  const cheerRows = (cheerR.data ?? []) as Row[];

  const crew = crewR.data as Row;
  const memberRows = (memR.data ?? []) as Row[];
  const profR = await supabase.from('profiles').select('*').in('id', memberRows.map((m) => m.user_id));
  fail(profR.error);
  const profiles = new Map<string, Row>(((profR.data ?? []) as Row[]).map((p) => [p.id, p]));

  // Put yourself first so "me" stays stable, then by join order.
  const members: Member[] = memberRows
    .sort((a, b) => ms(a.joined_at) - ms(b.joined_at))
    .map((m) => ({ id: m.user_id, name: profiles.get(m.user_id)?.name || 'Friend', color: profiles.get(m.user_id)?.color || PALETTE[0] }));

  // Demo crews can skip days on the server. Mirror that as the clock offset so labels line up.
  const goalsRows = (goalR.data ?? []) as Row[];
  const openMax = goalsRows.reduce((acc, g) => (g.open_day && g.open_day > acc ? g.open_day : acc), '');
  const today = new Date();
  const today0 = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const dayOffset = openMax && crew.demo_mode ? Math.max(0, Math.round((dayStart(openMax).getTime() - today0.getTime()) / DAY)) : 0;
  const nowDate = new Date(Date.now() + dayOffset * DAY);

  // Proof photos
  const checkins = (ciR.data ?? []) as Row[];
  const proofUrls = await signed('proofs', checkins.map((c) => c.photo_path));

  const tasksByGoal = new Map<string, Record<string, string>>();
  for (const t of (taskR.data ?? []) as Row[]) {
    const m = tasksByGoal.get(t.goal_id) ?? {};
    m[t.user_id] = t.task;
    tasksByGoal.set(t.goal_id, m);
  }

  const goals: Goal[] = goalsRows.map((g) => {
    const open: string = g.open_day ?? ymd(nowDate);
    const from = g.cadence === 'weekly' ? weekStart(dayStart(open)) : open;
    const done: Record<string, Proof> = {};
    for (const c of checkins) {
      if (c.goal_id !== g.id || c.day < from || c.day > open) continue;
      done[c.user_id] = {
        memberId: c.user_id,
        at: ms(c.created_at),
        uri: c.photo_path ? proofUrls[c.photo_path] : undefined,
        note: c.note ?? undefined,
        id: c.id,
        flags: flagRows.filter((f) => f.checkin_id === c.id).map((f) => f.user_id),
        cheers: cheerRows.filter((f) => f.checkin_id === c.id).map((f) => f.user_id),
      };
    }
    return {
      id: g.id,
      title: g.title,
      icon: g.icon as IconName,
      kind: g.kind,
      cadence: g.cadence,
      tasks: tasksByGoal.get(g.id) ?? {},
      stake: { id: g.stake_label, label: g.stake_label, icon: g.stake_icon as IconName },
      streak: g.streak,
      best: g.best,
      freezes: g.freezes,
      done,
    };
  });

  const sides = (sideR.data ?? []) as Row[];
  const votes = (voteR.data ?? []) as Row[];
  const bets: Bet[] = ((betR.data ?? []) as Row[]).map((b) => {
    const vmap: Record<string, 'yes' | 'no'> = {};
    for (const v of votes) if (v.bet_id === b.id) vmap[v.user_id] = v.vote;
    return {
      id: b.id,
      mode: b.mode,
      audience: Array.isArray(b.audience) && b.audience.length > 0 ? (b.audience as string[]) : undefined,
      text: b.text,
      stake: { id: b.stake_label, label: b.stake_label, icon: b.stake_icon as IconName } as Stake,
      creatorId: b.creator_id,
      subjectId: b.subject_id,
      yes: sides.filter((x) => x.bet_id === b.id && x.side === 'yes').map((x) => x.user_id),
      no: sides.filter((x) => x.bet_id === b.id && x.side === 'no').map((x) => x.user_id),
      votes: vmap,
      status: b.status,
      outcome: b.outcome ?? undefined,
      createdAt: ms(b.created_at),
      closesLabel: b.closes_label ?? '',
      closesAt: b.closes_at ? ms(b.closes_at) : undefined,
    };
  });

  const ious: Iou[] = ((iouR.data ?? []) as Row[]).map((i) => ({
    id: i.id,
    debtorId: i.debtor_id,
    creditorId: i.creditor_id,
    stake: { id: i.stake_label, label: i.stake_label, icon: i.stake_icon as IconName },
    reason: i.reason ?? '',
    createdAt: ms(i.created_at),
    claimedAt: i.claimed_at ? ms(i.claimed_at) : undefined,
    paidAt: i.paid_at ? ms(i.paid_at) : undefined,
  }));

  // Drops: revealed ones carry real photos. Sealed ones carry anonymous placeholders so counts still show.
  const isRevealed = (d: Row) => d.status === 'revealed' || (!!d.reveal_at && ms(d.reveal_at) <= Date.now());
  const dropRows = (dropR.data ?? []) as Row[];
  const revealedIds = dropRows.filter(isRevealed).map((d) => d.id);
  const photoRows: Row[] = [];
  const heartRows: Row[] = [];
  if (revealedIds.length) {
    const p = await supabase.from('photos').select('*').in('drop_id', revealedIds).order('created_at', { ascending: true });
    fail(p.error);
    photoRows.push(...((p.data ?? []) as Row[]));
    const h = await supabase.from('photo_hearts').select('*').eq('crew_id', crewId);
    fail(h.error);
    heartRows.push(...((h.data ?? []) as Row[]));
  }
  const photoUrls = await signed('photos', photoRows.map((p) => p.path));
  const sealedCounts = new Map<string, { user_id: string; n: number }[]>();
  await Promise.all(
    dropRows
      .filter((d) => !isRevealed(d))
      .map(async (d) => {
        const r = await supabase.rpc('drop_photo_counts', { p_drop: d.id });
        if (!r.error) sealedCounts.set(d.id, (r.data ?? []) as { user_id: string; n: number }[]);
      }),
  );

  const drops: Drop[] = dropRows.map((d) => {
    let photos: Photo[];
    const revealed = isRevealed(d);
    if (revealed) {
      photos = photoRows
        .filter((p) => p.drop_id === d.id)
        .map((p) => ({
          id: p.id,
          memberId: p.user_id,
          uri: photoUrls[p.path] ?? '',
          ratio: Number(p.ratio) || 1,
          at: ms(p.created_at),
          hearts: heartRows.filter((h) => h.photo_id === p.id).map((h) => h.user_id),
        }));
    } else {
      photos = (sealedCounts.get(d.id) ?? []).flatMap((c) =>
        Array.from({ length: c.n }, (_, i) => ({ id: `sealed-${d.id}-${c.user_id}-${i}`, memberId: c.user_id, uri: '', ratio: 1, at: ms(d.created_at), hearts: [] as string[] })),
      );
    }
    return {
      id: d.id,
      title: d.title,
      icon: d.icon as IconName,
      status: revealed ? 'revealed' : 'live',
      startedAt: ms(d.created_at),
      revealAt: d.reveal_at ? ms(d.reveal_at) : null,
      revealLabel: d.reveal_label ?? 'Manual reveal',
      photos,
    };
  });

  const activity: Activity[] = ((actR.data ?? []) as Row[]).map((a) => ({
    id: a.id,
    at: ms(a.created_at),
    kind: a.kind,
    text: a.text,
    memberId: a.user_id ?? undefined,
  }));

  const stats: Record<string, Stats> = {};
  for (const m of members) stats[m.id] = { checkins: 0, misses: 0, betsWon: 0, betsLost: 0, photos: 0 };
  for (const s of (statR.data ?? []) as Row[]) {
    stats[s.user_id] = { checkins: s.checkins, misses: s.misses, betsWon: s.bets_won, betsLost: s.bets_lost, photos: s.photos };
  }

  return {
    me,
    crew: { name: crew.name, icon: crew.icon as IconName, code: crew.code, demo: !!crew.demo_mode },
    members,
    goals,
    bets,
    ious,
    drops,
    activity,
    stats,
    seenReveal,
    dayOffset,
    lastDayKey: dateKey(nowDate.getTime()),
    recap: toRecap(crew.last_recap),
  };
}

function toRecap(raw: any): Recap | null {
  if (!raw || !Array.isArray(raw.items ?? raw)) return null;
  const list: Row[] = Array.isArray(raw) ? raw : raw.items;
  if (list.length === 0) return null;
  const items: RecapItem[] = list.map((i) => ({
    goalId: i.goal_id ?? i.goalId,
    cadence: i.cadence ?? 'daily',
    result: i.result,
    breakers: i.breakers ?? [],
    ious: i.ious ?? 0,
    streak: i.streak ?? 0,
  }));
  const at = raw.at ? (typeof raw.at === 'number' ? raw.at : ms(raw.at)) : Date.now();
  return { at, items };
}

/* ---------------------------------- actions --------------------------------- */

/**
 * Runs one store action against Supabase. Returns a recap when the server just closed days.
 * Demo-only actions (friends checking in, rallying votes) are ignored: real friends do those.
 */
export async function runAction(a: Action, ctx: { crewId: string; me: string; state: State }): Promise<void> {
  const { crewId, me, state } = ctx;
  const rpc = async (fn: string, args: Record<string, unknown>) => {
    const r = await supabase.rpc(fn, args);
    fail(r.error);
    return r.data;
  };
  switch (a.t) {
    case 'checkIn': {
      let path: string | null = null;
      if (a.uri) {
        path = `${crewId}/${a.goalId}/${me}/${uid()}.jpg`;
        await upload('proofs', path, a.uri);
      }
      await rpc('check_in', { p_goal: a.goalId, p_photo: path, p_note: a.note ?? null });
      return;
    }
    case 'cheer': {
      const id = state.goals.find((x) => x.id === a.goalId)?.done[a.targetId]?.id;
      if (id) await rpc('toggle_cheer', { p_checkin: id });
      return;
    }
    case 'flag': {
      const g = state.goals.find((x) => x.id === a.goalId);
      const id = g?.done[a.targetId]?.id;
      if (id) await rpc('flag_checkin', { p_checkin: id });
      return;
    }
    case 'nudge':
      await rpc('nudge', { p_goal: a.goalId, p_target: a.targetId });
      return;
    case 'createGoal':
      await rpc('add_goal', {
        p_crew: crewId,
        p_title: a.title.trim(),
        p_icon: a.icon,
        p_stake_label: a.stake.label,
        p_stake_icon: a.stake.icon,
        p_kind: a.kind,
        p_cadence: a.cadence,
        p_my_task: a.kind === 'personal' ? (a.myTask?.trim() ?? null) : null,
      });
      return;
    case 'setTask':
      await rpc('set_task', { p_goal: a.goalId, p_task: a.text.trim() });
      return;
    case 'createBet':
      await rpc('create_bet', {
        p_crew: crewId,
        p_text: a.text.trim().replace(/^i will\b\s*/i, ''),
        p_stake_label: a.stake.label,
        p_stake_icon: a.stake.icon,
        p_closes: a.closesLabel,
        p_mode: a.mode,
        p_audience: a.audience && a.audience.length > 0 ? a.audience : null,
        p_closes_at: new Date(a.closesAt ?? closeTimeFor(a.closesLabel, Date.now())).toISOString(),
      });
      return;
    case 'joinBet':
      await rpc('take_side', { p_bet: a.betId, p_side: a.side });
      return;
    case 'voteBet':
      await rpc('vote_bet', { p_bet: a.betId, p_vote: a.vote });
      return;
    case 'claim':
      await rpc('claim_iou', { p_iou: a.iouId });
      return;
    case 'settle':
      await rpc('settle_iou', { p_iou: a.iouId });
      return;
    case 'createDrop': {
      await rpc('create_drop', {
        p_crew: crewId,
        p_title: a.title.trim(),
        p_icon: a.icon,
        p_reveal_at: a.revealAt ? new Date(a.revealAt).toISOString() : null,
        p_reveal_label: a.revealLabel,
      });
      return;
    }
    case 'addPhotos': {
      for (const it of a.items) {
        const path = `${crewId}/${a.dropId}/${me}/${uid()}.jpg`;
        await upload('photos', path, it.uri);
        await rpc('add_photo', { p_drop: a.dropId, p_path: path, p_ratio: it.ratio });
      }
      return;
    }
    case 'reveal':
      await rpc('reveal_drop', { p_drop: a.dropId });
      return;
    case 'heart':
      await rpc('toggle_heart', { p_photo: a.photoId });
      return;
    case 'advanceDay':
      await rpc('close_day', { p_crew: crewId, p_force: true });
      return;
    case 'advanceWeek':
      for (let i = 0; i < daysLeftInWeek(nowMs(state)); i++) {
        await rpc('close_day', { p_crew: crewId, p_force: true });
      }
      return;
    default:
      return;
  }
}

export async function syncCrew(crewId: string): Promise<void> {
  const r = await supabase.rpc('sync_crew', { p_crew: crewId });
  fail(r.error);
}
