import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { liveConfigured, supabase } from '../backend/client';
import * as L from '../backend/live';
import { seed } from '../data/seed';
import * as E from '../logic/engine';
import type { BetMode, Cadence, GoalKind, Stake, State } from '../types';
import type { IconName } from '../ui/doodles';

const KEY = 'tally:state:v5';

export type Action =
  | { t: 'hydrate'; state: State }
  | { t: 'reset' }
  | { t: 'checkIn'; goalId: string; uri?: string; note?: string }
  | { t: 'nudge'; goalId: string; targetId: string }
  | { t: 'flag'; goalId: string; targetId: string }
  | { t: 'cheer'; goalId: string; targetId: string }
  | { t: 'friendsCheckIn'; goalId: string }
  | { t: 'advanceDay' }
  | { t: 'advanceWeek' }
  | { t: 'createGoal'; id: string; title: string; icon: IconName; kind: GoalKind; cadence: Cadence; stake: Stake; myTask?: string }
  | { t: 'setTask'; goalId: string; text: string }
  | { t: 'dismissRecap' }
  | { t: 'createBet'; text: string; stake: Stake; closesLabel: string; closesAt?: number; mode: BetMode; audience?: string[] }
  | { t: 'joinBet'; betId: string; side: 'yes' | 'no' }
  | { t: 'voteBet'; betId: string; vote: 'yes' | 'no' }
  | { t: 'rally'; betId: string; vote: 'yes' | 'no' }
  | { t: 'claim'; iouId: string }
  | { t: 'settle'; iouId: string }
  | { t: 'createDrop'; title: string; icon: IconName; revealAt: number | null; revealLabel: string; id: string }
  | { t: 'addPhotos'; dropId: string; items: { uri: string; ratio: number }[] }
  | { t: 'reveal'; dropId: string }
  | { t: 'seen'; dropId: string }
  | { t: 'heart'; dropId: string; photoId: string };

function reducer(s: State, a: Action): State {
  switch (a.t) {
    case 'hydrate':
      return a.state;
    case 'reset':
      return seed();
    case 'checkIn':
      return E.checkIn(s, a.goalId, s.me, { uri: a.uri, note: a.note });
    case 'nudge':
      return E.nudge(s, a.goalId, a.targetId);
    case 'flag':
      return E.flagProof(s, a.goalId, a.targetId, s.me);
    case 'cheer':
      return E.cheerProof(s, a.goalId, a.targetId, s.me);
    case 'friendsCheckIn':
      return E.demoEveryoneChecksIn(s, a.goalId);
    case 'advanceDay':
      return E.advanceDay(s);
    case 'advanceWeek':
      return E.advanceWeek(s);
    case 'createGoal':
      return E.createGoal(s, a);
    case 'setTask':
      return E.setTask(s, a.goalId, s.me, a.text);
    case 'dismissRecap':
      return { ...s, recap: null };
    case 'createBet':
      return E.createBet(s, a);
    case 'joinBet':
      return E.joinBet(s, a.betId, s.me, a.side);
    case 'voteBet':
      return E.voteBet(s, a.betId, s.me, a.vote);
    case 'rally':
      return E.demoRally(s, a.betId, a.vote);
    case 'claim':
      return E.claimIou(s, a.iouId, s.me);
    case 'settle':
      return E.settleIou(s, a.iouId);
    case 'createDrop': {
      const n = E.createDrop(s, a);
      n.drops[0].id = a.id;
      return n;
    }
    case 'addPhotos':
      return E.addPhotos(s, a.dropId, s.me, a.items);
    case 'reveal':
      return E.revealDrop(s, a.dropId);
    case 'seen':
      return { ...s, seenReveal: { ...s.seenReveal, [a.dropId]: true } };
    case 'heart':
      return E.heartPhoto(s, a.dropId, a.photoId, s.me);
  }
}

export type Mode = 'demo' | 'live';
/** welcome: pick demo or crew. auth: sign in. crew: create or join. ready: the app. */
export type Phase = 'loading' | 'welcome' | 'auth' | 'crew' | 'ready';

type Ctx = {
  state: State;
  dispatch: (a: Action) => void;
  ready: boolean;
  mode: Mode | null;
  phase: Phase;
  error: string | null;
  clearError: () => void;
  busy: boolean;
  /** `loud` shows errors as a toast. Background refreshes stay quiet when you are offline. */
  refresh: (loud?: boolean) => Promise<void>;
  /** Onboarding and account steps. Each throws a readable Error on failure. */
  auth: {
    useDemo: () => void;
    startLive: () => Promise<void>;
    signUp: (email: string, password: string) => Promise<'in' | 'confirm'>;
    signIn: (email: string, password: string) => Promise<void>;
    guest: () => Promise<void>;
    createCrew: (name: string, myName: string, icon: IconName, demo: boolean) => Promise<void>;
    joinCrew: (code: string, myName: string) => Promise<void>;
    signOut: () => Promise<void>;
    backToWelcome: () => void;
  };
};
const StoreCtx = createContext<Ctx | null>(null);

const MODE_KEY = 'tally:mode';
/** Actions where the local rules match the server closely enough to show instantly. */
const OPTIMISTIC = new Set<Action['t']>(['checkIn', 'nudge', 'flag', 'cheer', 'joinBet', 'voteBet', 'claim', 'settle', 'heart', 'setTask']);
const seenKey = (crewId: string) => `tally:seen:${crewId}`;

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [demo, rawDispatch] = useReducer(reducer, undefined, seed);
  const [liveState, setLiveState] = useState<State | null>(null);
  const [mode, setMode] = useState<Mode | null>(null);
  const [phase, setPhase] = useState<Phase>('loading');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const hydrated = useRef(false);
  const crewId = useRef<string | null>(null);
  const seen = useRef<Record<string, boolean>>({});
  const liveRef = useRef<State | null>(null);
  liveRef.current = liveState;

  const refreshSeq = useRef(0);
  const refresh = useCallback(async (loud = false) => {
    if (!crewId.current) return;
    const { data } = await supabase.auth.getSession();
    const uid = data.session?.user.id;
    if (!uid) return;
    // Only the newest refresh may write, so a slow older one can never overwrite fresher data.
    const mine = ++refreshSeq.current;
    try {
      await L.syncCrew(crewId.current).catch(() => {});
      const next = await L.fetchState(crewId.current, uid, seen.current);
      if (mine === refreshSeq.current) setLiveState(next);
    } catch (e) {
      if (loud) setError(e instanceof Error ? e.message : 'Could not refresh');
    }
  }, []);

  /** Load the crew the signed-in user belongs to, or move to the crew step. */
  const enterLive = useCallback(async () => {
    const id = await L.myCrewId();
    if (!id) {
      crewId.current = null;
      setPhase('crew');
      return;
    }
    crewId.current = id;
    try {
      seen.current = JSON.parse((await AsyncStorage.getItem(seenKey(id))) ?? '{}');
    } catch {
      seen.current = {};
    }
    await refresh();
    setPhase('ready');
  }, [refresh]);

  // Boot: remembered mode, then the saved demo crew or the saved live session.
  useEffect(() => {
    (async () => {
      let m: Mode | null = null;
      try {
        const v = await AsyncStorage.getItem(MODE_KEY);
        m = v === 'live' && liveConfigured ? 'live' : v === 'demo' ? 'demo' : null;
        const raw = await AsyncStorage.getItem(KEY);
        if (raw) rawDispatch({ t: 'hydrate', state: E.catchUp(JSON.parse(raw) as State) });
      } catch {
        // A corrupt save falls back to the seeded demo crew.
      }
      hydrated.current = true;
      setMode(m);
      if (m === 'demo') setPhase('ready');
      else if (m === 'live') {
        const { data } = await supabase.auth.getSession();
        if (!data.session) setPhase('auth');
        else {
          try {
            await enterLive();
          } catch (e) {
            setError(e instanceof Error ? e.message : 'Could not reach the crew');
            setPhase('auth');
          }
        }
      } else setPhase('welcome');
    })();
  }, [enterLive]);

  useEffect(() => {
    if (!hydrated.current) return;
    AsyncStorage.setItem(KEY, JSON.stringify(demo)).catch(() => {});
  }, [demo]);

  // Realtime: any change to the crew's rows re-fetches (debounced). Also on foreground and every minute.
  useEffect(() => {
    if (mode !== 'live' || phase !== 'ready' || !crewId.current) return;
    const id = crewId.current;
    let t: ReturnType<typeof setTimeout> | undefined;
    const soon = () => {
      if (t) clearTimeout(t);
      t = setTimeout(() => void refresh(false), 400);
    };
    const ch = supabase.channel(`crew:${id}`);
    for (const table of ['crew_members', 'goals', 'goal_tasks', 'checkins', 'bets', 'bet_sides', 'bet_votes', 'ious', 'drops', 'photo_hearts', 'checkin_flags', 'checkin_cheers', 'activity']) {
      ch.on('postgres_changes', { event: '*', schema: 'public', table, filter: `crew_id=eq.${id}` }, soon);
    }
    ch.subscribe();
    const sub = AppState.addEventListener('change', (st) => st === 'active' && void refresh());
    const iv = setInterval(() => void refresh(false), 60000);
    return () => {
      if (t) clearTimeout(t);
      clearInterval(iv);
      sub.remove();
      void supabase.removeChannel(ch);
    };
  }, [mode, phase, refresh]);

  const dispatch = useCallback(
    (a: Action) => {
      if (mode !== 'live') {
        rawDispatch(a);
        // In the demo the friend you owe confirms a moment later, the way a real friend would.
        if (a.t === 'claim') setTimeout(() => rawDispatch({ t: 'settle', iouId: a.iouId }), 1800);
        return;
      }
      const cur = liveRef.current;
      if (!cur || !crewId.current) return;
      // Local-only UI state.
      if (a.t === 'dismissRecap') return setLiveState({ ...cur, recap: null });
      if (a.t === 'seen') {
        seen.current = { ...seen.current, [a.dropId]: true };
        AsyncStorage.setItem(seenKey(crewId.current), JSON.stringify(seen.current)).catch(() => {});
        return setLiveState({ ...cur, seenReveal: seen.current });
      }
      if (a.t === 'friendsCheckIn' || a.t === 'rally' || a.t === 'reset' || a.t === 'hydrate') return;
      // Show the result right away using the same rules the server runs, then let the server's answer replace it.
      if (OPTIMISTIC.has(a.t)) setLiveState(reducer(cur, a));
      setBusy(true);
      L.runAction(a, { crewId: crewId.current, me: cur.me, state: cur })
        .then(() => refresh())
        .catch((e: unknown) => {
          setError(e instanceof Error ? e.message : 'That did not go through');
          void refresh();
        })
        .finally(() => setBusy(false));
    },
    [mode, refresh],
  );

  const chooseMode = useCallback((m: Mode) => {
    setMode(m);
    AsyncStorage.setItem(MODE_KEY, m).catch(() => {});
  }, []);

  const auth = useMemo<Ctx['auth']>(
    () => ({
      useDemo: () => {
        chooseMode('demo');
        setPhase('ready');
      },
      startLive: async () => {
        chooseMode('live');
        const { data } = await supabase.auth.getSession();
        if (!data.session) return setPhase('auth');
        await enterLive();
      },
      signUp: async (email, password) => {
        const r = await supabase.auth.signUp({ email: email.trim(), password });
        if (r.error) throw new Error(r.error.message);
        if (!r.data.session) return 'confirm';
        await enterLive();
        return 'in';
      },
      signIn: async (email, password) => {
        const r = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (r.error) throw new Error(r.error.message);
        await enterLive();
      },
      guest: async () => {
        const r = await supabase.auth.signInAnonymously();
        if (r.error) throw new Error(r.error.message);
        await enterLive();
      },
      createCrew: async (name, myName, icon, demoMode) => {
        await L.saveProfile(myName);
        crewId.current = await L.createCrew(name, icon, demoMode);
        seen.current = {};
        await refresh();
        setPhase('ready');
      },
      joinCrew: async (code, myName) => {
        await L.saveProfile(myName);
        crewId.current = await L.joinCrew(code);
        seen.current = {};
        await refresh();
        setPhase('ready');
      },
      signOut: async () => {
        await supabase.auth.signOut();
        L.clearUrlCache();
        crewId.current = null;
        setLiveState(null);
        setPhase('auth');
      },
      backToWelcome: () => {
        setMode(null);
        AsyncStorage.removeItem(MODE_KEY).catch(() => {});
        setLiveState(null);
        setPhase('welcome');
      },
    }),
    [chooseMode, enterLive, refresh],
  );

  const state = mode === 'live' && liveState ? liveState : demo;
  const ready = phase !== 'loading';
  const clearError = useCallback(() => setError(null), []);
  const value = useMemo(
    () => ({ state, dispatch, ready, mode, phase, error, clearError, busy, refresh, auth }),
    [state, dispatch, ready, mode, phase, error, clearError, busy, refresh, auth],
  );
  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>;
}

export function useStore() {
  const c = useContext(StoreCtx);
  if (!c) throw new Error('useStore outside StoreProvider');
  return c;
}

/** Re-renders every `ms` and returns the crew's current time (includes the demo day offset). */
export function useNow(ms = 30000) {
  const { state } = useStore();
  const [, tick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => tick((x) => x + 1), ms);
    return () => clearInterval(id);
  }, [ms]);
  return E.nowMs(state);
}
