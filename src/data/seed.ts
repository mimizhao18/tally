import { DAY, STAKES, dateKey, uid } from '../logic/engine';
import type { Drop, Photo, State } from '../types';

const stake = (id: string) => STAKES.find((s) => s.id === id)!;

/** Remote placeholder photos. The UI draws a colour behind them so offline still looks fine. */
export const pic = (seed: string, w = 600, h = 800) => `https://picsum.photos/seed/${seed}/${w}/${h}`;

const RATIOS = [0.75, 1, 1.33, 0.8, 1.25, 0.66, 1, 1.5];

function photos(prefix: string, who: string[], at: number): Photo[] {
  return who.map((memberId, i) => {
    const ratio = RATIOS[i % RATIOS.length];
    const w = 600;
    const h = Math.round(w / ratio);
    return {
      id: `${prefix}-${i}`,
      memberId,
      uri: pic(`${prefix}${i}`, w, h),
      ratio,
      at: at + i * 60000,
      hearts: i % 3 === 0 ? ['maya', 'sam'] : i % 4 === 0 ? ['me'] : [],
    };
  });
}

export function seed(): State {
  const now = Date.now();
  const h = 3600000;

  const palmSprings: Drop = {
    id: 'd-palm',
    title: 'Palm Springs Weekend',
    icon: 'palm',
    status: 'revealed',
    startedAt: now - 11 * DAY,
    revealAt: now - 9 * DAY,
    revealLabel: 'Revealed',
    photos: photos('palm', ['maya', 'me', 'jordan', 'priya', 'sam', 'maya', 'me', 'jordan', 'sam', 'priya', 'maya', 'jordan'], now - 11 * DAY),
  };
  const bday: Drop = {
    id: 'd-bday',
    title: "Priya's Birthday Dinner",
    icon: 'cake',
    status: 'revealed',
    startedAt: now - 20 * DAY,
    revealAt: now - 19 * DAY,
    revealLabel: 'Revealed',
    photos: photos('bday', ['priya', 'sam', 'me', 'maya', 'jordan', 'priya', 'sam', 'me'], now - 20 * DAY),
  };
  const beach: Drop = {
    id: 'd-beach',
    title: 'Sunday at Pacific Beach',
    icon: 'umbrella',
    status: 'live',
    startedAt: now - 5 * h,
    revealAt: now + 19 * h,
    revealLabel: 'Tomorrow, 10am',
    photos: photos('beach', ['maya', 'maya', 'jordan', 'me', 'maya', 'sam', 'jordan', 'me', 'maya', 'jordan', 'sam', 'me', 'maya', 'jordan'], now - 5 * h),
  };

  return {
    me: 'me',
    crew: { name: 'Dorm 4B', icon: 'house', code: 'TALLY-4B7K' },
    members: [
      { id: 'me', name: 'Alex', color: '#BFD7FF' },
      { id: 'maya', name: 'Maya', color: '#FFC9DE' },
      { id: 'jordan', name: 'Jordan', color: '#FFD9A0' },
      { id: 'sam', name: 'Sam', color: '#C2EFCF' },
      { id: 'priya', name: 'Priya', color: '#DCC8FF' },
    ],
    goals: [
      {
        id: 'g-study',
        title: 'Study 1 hour',
        icon: 'books',
        kind: 'group',
        cadence: 'daily',
        tasks: {},
        stake: stake('coffee'),
        streak: 5,
        best: 14,
        freezes: 2,
        done: {
          maya: { memberId: 'maya', at: now - 6 * h, uri: pic('studymaya', 500, 640) },
          jordan: { memberId: 'jordan', at: now - 3 * h, uri: pic('studyjordan', 500, 640), note: 'Library 3rd floor' },
          sam: { memberId: 'sam', at: now - 2 * h, uri: pic('studysam', 500, 640) },
          priya: { memberId: 'priya', at: now - 1 * h, uri: pic('studypriya', 500, 640) },
        },
      },
      {
        id: 'g-sleep',
        title: 'Lights out by 1am',
        icon: 'moon',
        kind: 'group',
        cadence: 'daily',
        tasks: {},
        stake: stake('playlist'),
        streak: 31,
        best: 31,
        freezes: 0,
        done: {},
      },
      {
        id: 'g-daily',
        title: 'Daily personal',
        icon: 'sun',
        kind: 'personal',
        cadence: 'daily',
        tasks: { me: 'Gym', maya: 'Read 20 pages', jordan: 'Practice guitar', sam: 'Drink 2L of water', priya: '5k run' },
        stake: stake('boba'),
        streak: 12,
        best: 19,
        freezes: 0,
        done: {
          maya: { memberId: 'maya', at: now - 7 * h, uri: pic('readmaya', 500, 640), note: 'Chapter 9 done' },
          sam: { memberId: 'sam', at: now - 4 * h, uri: pic('watersam', 500, 640) },
          priya: { memberId: 'priya', at: now - 2 * h, uri: pic('runpriya', 500, 640), note: '5k before class' },
        },
      },
      {
        id: 'g-weekly',
        title: 'Weekly personal',
        icon: 'star',
        kind: 'personal',
        cadence: 'weekly',
        tasks: { me: 'Meal prep on Sunday', maya: 'Call home', jordan: 'Do laundry', sam: 'Go on a hike', priya: 'Finish a painting' },
        stake: stake('dinner'),
        streak: 3,
        best: 6,
        freezes: 1,
        done: {
          maya: { memberId: 'maya', at: now - 26 * h, note: 'Mom says hi' },
          priya: { memberId: 'priya', at: now - 20 * h, uri: pic('paintpriya', 500, 640) },
        },
      },
    ],
    bets: [
      {
        id: 'b1',
        mode: 'versus',
        text: 'make every 8am this week',
        stake: stake('boba'),
        creatorId: 'jordan',
        subjectId: 'jordan',
        yes: ['jordan', 'priya'],
        no: ['maya', 'sam'],
        votes: { maya: 'no' },
        status: 'open',
        createdAt: now - 2 * DAY,
        closesLabel: 'Friday night',
        closesAt: now + 2 * DAY,
      },
      {
        id: 'b2',
        mode: 'backed',
        text: 'finish the lab report before midnight',
        stake: stake('dinner'),
        creatorId: 'me',
        subjectId: 'me',
        yes: ['me', 'priya', 'maya'],
        no: [],
        votes: {},
        status: 'open',
        createdAt: now - 6 * h,
        closesLabel: 'Tonight, 11:59pm',
        closesAt: (() => {
          const d = new Date(now);
          d.setHours(23, 59, 0, 0);
          return d.getTime();
        })(),
      },
      {
        id: 'b3',
        mode: 'versus',
        text: 'run a 5k on Saturday',
        stake: stake('boba'),
        creatorId: 'priya',
        subjectId: 'priya',
        yes: ['priya', 'me'],
        no: ['jordan', 'sam'],
        votes: { me: 'yes', maya: 'yes', sam: 'yes' },
        status: 'resolved',
        outcome: 'yes',
        createdAt: now - 6 * DAY,
        closesLabel: 'Saturday',
        closesAt: now - 5 * DAY,
      },
    ],
    ious: [
      { id: 'i1', debtorId: 'jordan', creditorId: 'me', stake: stake('boba'), reason: "Lost: Priya's pledge: run a 5k on Saturday", createdAt: now - 4 * DAY },
      { id: 'i2', debtorId: 'jordan', creditorId: 'priya', stake: stake('boba'), reason: "Lost: Priya's pledge: run a 5k on Saturday", createdAt: now - 4 * DAY },
      { id: 'i3', debtorId: 'sam', creditorId: 'priya', stake: stake('boba'), reason: "Lost: Priya's pledge: run a 5k on Saturday", createdAt: now - 4 * DAY },
      { id: 'i4', debtorId: 'sam', creditorId: 'me', stake: stake('boba'), reason: "Lost: Priya's pledge: run a 5k on Saturday", createdAt: now - 4 * DAY, paidAt: now - 2 * DAY },
      { id: 'i5', debtorId: 'me', creditorId: 'maya', stake: stake('coffee'), reason: 'Broke the Study streak', createdAt: now - 8 * DAY },
    ],
    drops: [beach, palmSprings, bday],
    activity: [
      { id: uid(), at: now - 1 * h, kind: 'checkin', text: 'Priya checked in for Study 1 hour', memberId: 'priya' },
      { id: uid(), at: now - 2 * h, kind: 'checkin', text: 'Priya did "5k run"', memberId: 'priya' },
      { id: uid(), at: now - 3 * h, kind: 'checkin', text: 'Jordan checked in for Study 1 hour', memberId: 'jordan' },
      { id: uid(), at: now - 5 * h, kind: 'drop', text: 'Maya started a drop: Sunday at Pacific Beach', memberId: 'maya' },
      { id: uid(), at: now - 6 * h, kind: 'bet', text: 'You pledged "I will finish the lab report before midnight"', memberId: 'me' },
      { id: uid(), at: now - 1 * DAY, kind: 'streak', text: 'Lights out by 1am hit a 28-day streak' },
    ],
    stats: {
      me: { checkins: 41, misses: 3, betsWon: 4, betsLost: 2, photos: 18 },
      maya: { checkins: 58, misses: 1, betsWon: 5, betsLost: 3, photos: 34 },
      jordan: { checkins: 36, misses: 7, betsWon: 2, betsLost: 6, photos: 21 },
      sam: { checkins: 44, misses: 4, betsWon: 3, betsLost: 4, photos: 12 },
      priya: { checkins: 52, misses: 2, betsWon: 6, betsLost: 1, photos: 16 },
    },
    seenReveal: { 'd-palm': true, 'd-bday': true },
    dayOffset: 0,
    lastDayKey: dateKey(now),
    recap: null,
  };
}
