// Run: npx tsx scripts/check-engine.ts
import { seed } from '../src/data/seed';
import * as E from '../src/logic/engine';

const goal = (s: ReturnType<typeof seed>, id: string) => s.goals.find((g) => g.id === id)!;
let failed = 0;
function ok(name: string, cond: boolean) {
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}`);
  if (!cond) failed += 1;
}

// 1. Everyone checks in -> streak grows, no IOUs.
{
  let s = seed();
  const before = goal(s, 'g-daily').streak;
  s = E.demoEveryoneChecksIn(s, 'g-daily', true);
  s = E.endDay(s);
  ok('full check-in grows the streak', goal(s, 'g-daily').streak === before + 1);
  ok('full check-in creates no new IOUs', s.ious.length === seed().ious.length);
  ok('done resets after the day closes', Object.keys(goal(s, 'g-daily').done).length === 0);
}

// 2. Gym has 0 freezes in the seed: missing it breaks the streak and creates one IOU per person who missed.
{
  let s = seed();
  const missed = E.participants(s, goal(s, 'g-daily')).filter((id) => !goal(s, 'g-daily').done[id]).length;
  const before = s.ious.length;
  s = E.endDay(s);
  ok('broken streak resets to 0', goal(s, 'g-daily').streak === 0);
  ok('one IOU per person who missed', s.ious.length - before === missed);
  ok('IOUs go to people who checked in', s.ious.slice(0, missed).every((i) => ['maya', 'sam', 'priya'].includes(i.creditorId)));
  ok('recap says it broke', s.recap?.items.find((i) => i.goalId === 'g-daily')?.result === 'broke');
}

// 3. Freeze protects the streak (Study has 2 freezes, 'me' missed it).
{
  let s = seed();
  const study = s.goals.find((g) => g.id === 'g-study')!;
  const before = study.streak;
  const f = study.freezes;
  s = E.endDay(s);
  const after = s.goals.find((g) => g.id === 'g-study')!;
  ok('freeze holds the streak', after.streak === before);
  ok('freeze is consumed', after.freezes === f - 1);
}

// 4. A day nobody checks in does not punish anyone.
{
  const s = E.endDay(seed());
  const sleep = s.recap!.items.find((i) => i.goalId === 'g-sleep')!;
  ok('empty day is a no-op', sleep.result === 'empty' && s.goals.find((g) => g.id === 'g-sleep')!.streak === 31);
}

// 5. Bets: majority resolves and losers owe winners.
{
  let s = seed();
  const bet = s.bets.find((b) => b.id === 'b1')!; // yes: jordan, priya. no: maya, sam
  s = E.demoRally(s, bet.id, 'yes');
  const after = s.bets.find((b) => b.id === 'b1')!;
  ok('3 of 5 votes settle the bet', after.status === 'resolved' && after.outcome === 'yes');
  const newIous = s.ious.filter((i) => i.reason.startsWith("Lost: Jordan's pledge: make every 8am"));
  ok('each loser owes each winner (2x2)', newIous.length === 4);
  ok('losers are the "no" side', newIous.every((i) => ['maya', 'sam'].includes(i.debtorId)));
}

// 6. A bet nobody took the other side of is void, not a free win.
{
  let s = seed();
  s = E.createBet(s, { text: 'I will hit the gym tomorrow', stake: E.STAKES[0], closesLabel: 'tonight', mode: 'versus' });
  const id = s.bets[0].id;
  const before = s.ious.length;
  s = E.demoRally(s, id, 'yes');
  ok('uncontested bet is void', s.bets.find((b) => b.id === id)!.status === 'void');
  ok('void bet creates no IOUs', s.ious.length === before);
}

// 6b. Pledges are self-only: you are the subject, you start on "I will", and you cannot vote on yourself.
{
  let s = seed();
  s = E.createBet(s, { text: 'I will hit the gym tomorrow', stake: E.STAKES[0], closesLabel: 'tonight' });
  const b = s.bets[0];
  ok('subject is the creator', b.subjectId === 'me' && b.creatorId === 'me');
  ok('"I will" prefix is stripped', b.text === 'hit the gym tomorrow');
  ok('creator starts on the "I will" side', b.yes.includes('me') && b.no.length === 0);
  ok('creator cannot switch to "no"', E.joinBet(s, b.id, 'me', 'no').bets[0].no.length === 0);
  ok('creator cannot vote on their own pledge', E.voteBet(s, b.id, 'me', 'yes').bets[0].votes.me === undefined);
  ok('needs a majority of the others', E.betNeed(s, b) === 3);
  ok('too-short pledge is rejected', E.createBet(seed(), { text: 'I will', stake: E.STAKES[0], closesLabel: 'x' }).bets.length === seed().bets.length);
}

// 10. Personal goals: everyone brings their own task, one shared streak.
{
  let s = seed();
  const g = goal(s, 'g-daily');
  ok('personal goal has per-person tasks', g.kind === 'personal' && g.tasks.maya === 'Read 20 pages' && g.tasks.me === 'Gym');
  s = E.setTask(s, 'g-daily', 'me', 'Swim');
  ok('you can change your own task', goal(s, 'g-daily').tasks.me === 'Swim');
  ok('group goals have no tasks to set', E.setTask(s, 'g-study', 'me', 'Nope').goals.find((x) => x.id === 'g-study')!.tasks.me === undefined);
  // A brand new personal goal where only I have joined: my check-in alone keeps the streak.
  let t = E.createGoal(seed(), { id: 'g-new', title: 'Glow up', icon: 'heart', kind: 'personal', cadence: 'daily', stake: E.STAKES[1], myTask: 'Skincare' });
  ok('only people with a task are in the streak', E.participants(t, goal(t, 'g-new')).join() === 'me');
  ok('no task, no check-in', E.checkIn(t, 'g-new', 'maya').goals.find((x) => x.id === 'g-new')!.done.maya === undefined);
  t = E.checkIn(t, 'g-new', 'me');
  t = E.endDay(t);
  ok('a solo personal streak grows', goal(t, 'g-new').streak === 1);
  // Joining later adds you to the streak.
  t = E.setTask(t, 'g-new', 'maya', 'Journal');
  ok('joining adds you to the streak', E.participants(t, goal(t, 'g-new')).length === 2);
}

// 11. Weekly goals only settle on Sunday night.
{
  let s = seed();
  const sunday = new Date(E.nowMs(s));
  sunday.setDate(sunday.getDate() + ((7 - sunday.getDay()) % 7));
  const dayMs = sunday.getTime();
  const mid = new Date(dayMs);
  mid.setDate(mid.getDate() - 2);
  const weekly = goal(s, 'g-weekly');
  const midweek = E.endDay(s, mid.getTime());
  ok('a midweek close leaves weekly goals alone', goal(midweek, 'g-weekly').streak === weekly.streak && Object.keys(goal(midweek, 'g-weekly').done).length === 2);
  ok('midweek recap skips weekly goals', !midweek.recap!.items.some((i) => i.goalId === 'g-weekly'));
  // Sunday: everyone finished -> streak grows. Otherwise the freeze is used, then it breaks.
  const done = E.demoEveryoneChecksIn(s, 'g-weekly', true);
  const kept = E.endDay(done, dayMs);
  ok('Sunday close with everyone done grows the weekly streak', goal(kept, 'g-weekly').streak === weekly.streak + 1);
  const froze = E.endDay(s, dayMs);
  ok('first miss burns the weekly freeze', goal(froze, 'g-weekly').streak === weekly.streak && goal(froze, 'g-weekly').freezes === 0);
  const again = E.checkIn(E.checkIn(froze, 'g-weekly', 'maya'), 'g-weekly', 'priya');
  const broke = E.endDay(again, dayMs);
  ok('second miss with no freeze breaks it', goal(broke, 'g-weekly').streak === 0);
  ok('weekly check-ins reset after the week closes', Object.keys(goal(froze, 'g-weekly').done).length === 0);
  ok('advanceWeek settles weekly goals', E.advanceWeek(s).recap!.items.some((i) => i.goalId === 'g-weekly'));
  ok('daysLeftInWeek counts Sunday as the last day', E.daysLeftInWeek(dayMs) === 1);
}

// 6c. Backed mode (default): friends back you, nobody can doubt you, you owe backers only if you fail.
{
  let s = seed();
  s = E.createBet(s, { text: 'I will study tonight', stake: E.STAKES[1], closesLabel: 'tonight' });
  const id = s.bets[0].id;
  ok('new pledges default to backed', E.betMode(s.bets[0]) === 'backed');
  ok('nobody can doubt a backed pledge', E.joinBet(s, id, 'maya', 'no').bets[0].no.length === 0);
  const withBackers = E.joinBet(E.joinBet(s, id, 'maya', 'yes'), id, 'sam', 'yes');
  const before = withBackers.ious.length;
  const kept = E.demoRally(withBackers, id, 'yes');
  ok('keeping a backed pledge resolves it', kept.bets.find((b) => b.id === id)!.status === 'resolved');
  ok('keeping it costs nobody anything', kept.ious.length === before);
  ok('keeping it counts as a win for you', kept.stats.me.betsWon === seed().stats.me.betsWon + 1);
  const failed = E.demoRally(withBackers, id, 'no');
  const owed = failed.ious.slice(0, failed.ious.length - before);
  ok('failing a backed pledge: you owe each backer one', owed.length === 2 && owed.every((i) => i.debtorId === 'me') && owed.map((i) => i.creditorId).sort().join() === 'maya,sam');
  ok('failing counts as a loss for you only', failed.stats.me.betsLost === seed().stats.me.betsLost + 1 && failed.stats.maya.betsLost === seed().stats.maya.betsLost);
  const lonely = E.demoRally(s, id, 'no');
  ok('failing with no backers is void, not a fine', lonely.bets.find((b) => b.id === id)!.status === 'void' && lonely.ious.length === seed().ious.length);
}

// 7. Settling an IOU marks it paid once.
{
  let s = seed();
  const id = s.ious.find((i) => !i.paidAt)!.id;
  s = E.settleIou(s, id);
  ok('IOU is marked paid', !!s.ious.find((i) => i.id === id)!.paidAt);
}

// 8. Drops: photos only while sealed; reveal flips status.
{
  let s = seed();
  const before = s.drops.find((d) => d.id === 'd-beach')!.photos.length;
  s = E.addPhotos(s, 'd-beach', 'me', [{ uri: 'x', ratio: 1 }]);
  ok('photos can be added while sealed', s.drops.find((d) => d.id === 'd-beach')!.photos.length === before + 1);
  s = E.revealDrop(s, 'd-beach');
  ok('reveal flips the drop', E.isRevealed(s.drops.find((d) => d.id === 'd-beach')!, E.nowMs(s)));
  const frozen = E.addPhotos(s, 'd-beach', 'me', [{ uri: 'y', ratio: 1 }]);
  ok('no photos after the reveal', frozen.drops.find((d) => d.id === 'd-beach')!.photos.length === before + 1);
}

// 8b. Pledge audience: only invited friends can weigh in, and the vote threshold counts only them.
{
  let s = seed();
  s = E.createBet(s, { text: 'hit the gym', stake: E.STAKES[0], closesLabel: 'tonight', mode: 'backed', audience: ['maya', 'sam'] });
  const b = s.bets[0];
  ok('audience is stored without me', JSON.stringify(b.audience) === JSON.stringify(['maya', 'sam']));
  ok('only the invited friends are voters', E.betVoters(s, b).join() === 'maya,sam');
  ok('threshold counts only the audience', E.betNeed(s, b) === 2);
  ok('outsiders cannot back it', E.joinBet(s, b.id, 'jordan', 'yes').bets[0].yes.join() === 'me');
  ok('outsiders cannot vote', Object.keys(E.voteBet(s, b.id, 'jordan', 'yes').bets[0].votes).length === 0);
  let t = E.joinBet(s, b.id, 'maya', 'yes');
  ok('voting is locked until the pledge closes', Object.keys(E.voteBet(t, b.id, 'maya', 'no').bets[0].votes).length === 0);
  ok('sides can still be taken before it closes', E.canTakeSide(t, t.bets[0]) && !E.canVote(t, t.bets[0]));
  // Move the clock past the closing time.
  t = { ...t, bets: t.bets.map((x) => ({ ...x, closesAt: E.nowMs(t) - 1000 })) };
  ok('after closing, sides are locked', E.joinBet(t, b.id, 'sam', 'yes').bets[0].yes.join() === t.bets[0].yes.join());
  ok('after closing, voting opens', E.canVote(t, t.bets[0]) && !E.canTakeSide(t, t.bets[0]));
  t = E.voteBet(t, b.id, 'maya', 'no');
  t = E.voteBet(t, b.id, 'sam', 'no');
  ok('two invited friends settle it', t.bets[0].status === 'resolved' && t.bets[0].outcome === 'no');
  ok('only the backer owes', t.ious.filter((i) => i.reason.includes('hit the gym')).length === 1 && t.ious.filter((i) => i.reason.includes('hit the gym')).every((i) => i.creditorId === 'maya' && i.debtorId === 'me'));
}

// 8c. Call BS: a majority of the others throws out a check-in; flags toggle.
{
  let s = seed();
  s = E.checkIn(s, 'g-daily', 'me');
  const need = E.flagNeed(s);
  ok('flag threshold is a majority of the others', need === 3);
  let t = E.flagProof(s, 'g-daily', 'me', 'maya');
  ok('one flag keeps it', !!t.goals.find((g) => g.id === 'g-daily')!.done.me);
  t = E.flagProof(t, 'g-daily', 'me', 'maya');
  ok('flagging twice takes it back', (t.goals.find((g) => g.id === 'g-daily')!.done.me.flags ?? []).length === 0);
  ok('cannot flag yourself', E.flagProof(s, 'g-daily', 'me', 'me') === s);
  for (const by of ['maya', 'sam', 'jordan']) t = E.flagProof(t, 'g-daily', 'me', by);
  ok('enough flags throws the check-in out', !t.goals.find((g) => g.id === 'g-daily')!.done.me);
  ok('it can be redone', !!E.checkIn(t, 'g-daily', 'me').goals.find((g) => g.id === 'g-daily')!.done.me);
}

// 8d. Cheers: toggle per friend, never on yourself.
{
  let s = seed();
  s = E.checkIn(s, 'g-daily', 'me');
  let t = E.cheerProof(s, 'g-daily', 'me', 'maya');
  t = E.cheerProof(t, 'g-daily', 'me', 'sam');
  const cheers = () => t.goals.find((g) => g.id === 'g-daily')!.done.me.cheers ?? [];
  ok('cheers add up', cheers().length === 2);
  t = E.cheerProof(t, 'g-daily', 'me', 'sam');
  ok('cheering twice undoes it', cheers().join() === 'maya');
  ok('cannot cheer yourself', E.cheerProof(s, 'g-daily', 'me', 'me') === s);
}

// 9. State is never mutated in place.
{
  const s = seed();
  const snap = JSON.stringify(s);
  E.endDay(s);
  E.checkIn(s, 'g-daily', 'me');
  ok('engine functions do not mutate their input', JSON.stringify(s) === snap);
}

console.log(failed === 0 ? '\nAll checks passed' : `\n${failed} check(s) failed`);
process.exit(failed === 0 ? 0 : 1);
