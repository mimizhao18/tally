/**
 * Optional end-to-end check of live mode against the real Supabase project.
 * Needs two confirmed email users. Run: E2E_A=a@x.test E2E_B=b@x.test E2E_PW=secret npx tsx scripts/e2e-live.ts
 * It creates one throwaway crew; delete it afterwards (crews cascade).
 */
import Module from 'node:module';

// The app's client imports React Native packages. Swap them for plain-node stand-ins before loading it.
const mem = new Map<string, string>();
const stubs: Record<string, unknown> = {
  '@react-native-async-storage/async-storage': {
    __esModule: true,
    default: {
      getItem: async (k: string) => mem.get(k) ?? null,
      setItem: async (k: string, v: string) => void mem.set(k, v),
      removeItem: async (k: string) => void mem.delete(k),
    },
  },
  'react-native-url-polyfill/auto': {},
};
const M = Module as unknown as { _load: (request: string, ...rest: unknown[]) => unknown };
const realLoad = M._load;
M._load = function (request: string, ...rest: unknown[]) {
  return request in stubs ? stubs[request] : realLoad.call(this, request, ...rest);
};
const A = process.env.E2E_A!;
const B = process.env.E2E_B!;
const PW = process.env.E2E_PW!;
const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

let failed = 0;
function check(name: string, ok: boolean, extra?: unknown) {
  if (!ok) failed++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok ? '' : ' ' + JSON.stringify(extra)}`);
}

let supabase: typeof import('../src/backend/client').supabase;
let L: typeof import('../src/backend/live');
let STAKES: typeof import('../src/logic/engine').STAKES;

async function as(email: string) {
  await supabase.auth.signOut();
  const r = await supabase.auth.signInWithPassword({ email, password: PW });
  if (r.error) throw r.error;
  return r.data.user!.id;
}

async function main() {
  supabase = (await import('../src/backend/client')).supabase;
  L = await import('../src/backend/live');
  STAKES = (await import('../src/logic/engine')).STAKES;
  const a = await as(A);
  await L.saveProfile('Alice');
  const crew = await L.createCrew('E2E Crew', 'house', true);
  let s = await L.fetchState(crew, a, {});
  check('creator is the only member', s.members.length === 1 && s.members[0].name === 'Alice', s.members);
  const code = s.crew.code;
  const ctx = (me: string, st = s) => ({ crewId: crew, me, state: st });

  await L.runAction({ t: 'createGoal', id: 'y', title: 'Own thing', icon: 'sun', kind: 'personal', cadence: 'daily', stake: STAKES[1], myTask: 'Read 20 pages' }, ctx(a));
  s = await L.fetchState(crew, a, {});
  check('create_crew seeded starter goals plus ours', s.goals.length >= 2 && s.goals.some((g) => g.title === 'Own thing'), s.goals.map((g) => g.title));
  const group = s.goals.find((g) => g.kind === 'group')!;
  const personal = s.goals.find((g) => g.title === 'Own thing')!;
  check('personal task stored', personal.tasks[a] === 'Read 20 pages', personal.tasks);

  const b = await as(B);
  await L.saveProfile('Bob');
  await L.joinCrew(code);
  s = await L.fetchState(crew, b, {});
  check('bob joined', s.members.length === 2 && s.me === b, s.members);

  await L.runAction({ t: 'checkIn', goalId: group.id, uri: PNG, note: 'done' }, ctx(b, s));
  s = await L.fetchState(crew, b, {});
  const g1 = s.goals.find((g) => g.id === group.id)!;
  check('bob check-in with photo has a signed url', !!g1.done[b]?.uri?.startsWith('http'), g1.done);

  await L.runAction({ t: 'createBet', text: 'I will hit the gym 4 times', stake: STAKES[0], closesLabel: 'tonight', mode: 'backed' }, ctx(b, s));
  s = await L.fetchState(crew, b, {});
  const bet = s.bets[0];
  check('pledge created, text without "I will"', bet?.text === 'hit the gym 4 times' && bet.subjectId === b && bet.mode === 'backed', bet);

  const a2 = await as(A);
  s = await L.fetchState(crew, a2, {});
  await L.runAction({ t: 'joinBet', betId: bet.id, side: 'yes' }, ctx(a2, s));
  await L.runAction({ t: 'checkIn', goalId: group.id }, ctx(a2, s));
  await L.runAction({ t: 'checkIn', goalId: personal.id }, ctx(a2, s));
  s = await L.fetchState(crew, a2, {});
  check('alice backs bob', s.bets[0].yes.includes(a2), s.bets[0]);

  await L.runAction({ t: 'advanceDay' }, ctx(a2, s));
  s = await L.fetchState(crew, a2, {});
  const g2 = s.goals.find((g) => g.id === group.id)!;
  check('day closed, streak counts', g2.streak === 1, g2);
  check('clock offset follows the server', s.dayOffset === 1, s.dayOffset);
  check('recap present', !!s.recap, s.recap);

  await L.runAction({ t: 'createDrop', id: 'd', title: 'Beach', icon: 'umbrella', revealAt: null, revealLabel: 'Manual reveal' }, ctx(a2, s));
  s = await L.fetchState(crew, a2, {});
  const drop = s.drops[0];
  await L.runAction({ t: 'addPhotos', dropId: drop.id, items: [{ uri: PNG, ratio: 1 }, { uri: PNG, ratio: 1.2 }] }, ctx(a2, s));
  s = await L.fetchState(crew, a2, {});
  check('sealed drop shows count placeholders without urls', s.drops[0].status === 'live' && s.drops[0].photos.length === 2 && s.drops[0].photos.every((p) => p.uri === ''), s.drops[0]);
  await L.runAction({ t: 'reveal', dropId: drop.id }, ctx(a2, s));
  s = await L.fetchState(crew, a2, {});
  check('revealed drop has real photos', s.drops[0].status === 'revealed' && s.drops[0].photos.length === 2 && s.drops[0].photos.every((p) => p.uri.startsWith('http')), s.drops[0]);
  await L.runAction({ t: 'heart', dropId: drop.id, photoId: s.drops[0].photos[0].id }, ctx(a2, s));
  s = await L.fetchState(crew, a2, {});
  check('heart saved', s.drops[0].photos.some((p) => p.hearts.includes(a2)), s.drops[0].photos);

  // Call BS: with two members one flag is a majority, so the check-in is thrown out.
  await L.runAction({ t: 'checkIn', goalId: group.id }, ctx(a2, s));
  s = await L.fetchState(crew, a2, {});
  check('alice checked in again on the new day', !!s.goals.find((g) => g.id === group.id)!.done[a2]?.id, s.goals.find((g) => g.id === group.id)!.done);
  const b2 = await as(B);
  s = await L.fetchState(crew, b2, {});
  await L.runAction({ t: 'flag', goalId: group.id, targetId: a2 }, ctx(b2, s));
  s = await L.fetchState(crew, b2, {});
  check('BS throws the check-in out', !s.goals.find((g) => g.id === group.id)!.done[a2], s.goals.find((g) => g.id === group.id)!.done);

  console.log(failed ? `\n${failed} FAILED (crew ${crew})` : `\nAll live checks passed (crew ${crew})`);
  process.exit(failed ? 1 : 0);
}

main().catch((e) => {
  console.error('ERROR', e);
  process.exit(1);
});
