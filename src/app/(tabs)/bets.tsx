import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import * as E from '../../logic/engine';
import { useNow, useStore } from '../../store/store';
import { colors, radius, ui } from '../../theme';
import type { Bet, Iou } from '../../types';
import { Mascot } from '../../ui/art';
import { Doodle } from '../../ui/doodles';
import { Avatar, AvatarStack, Button, Card, Empty, Header, IconButton, Pill, Screen, Section, Segmented, tap } from '../../ui/kit';
import { T } from '../../ui/Text';
import { useToast } from '../../ui/Toast';

/** A single row of hand-drawn stake stickers with counts, e.g. [boba] 2  [coffee] 1  +3. Never wraps. */
function Tally({ ious, color }: { ious: Iou[]; color: string }) {
  if (ious.length === 0)
    return (
      <T variant="title" color={color}>
        Nothing
      </T>
    );
  const m = new Map<string, { n: number; stake: Iou['stake'] }>();
  for (const i of ious) m.set(i.stake.id, { n: (m.get(i.stake.id)?.n ?? 0) + 1, stake: i.stake });
  const list = [...m.values()].sort((x, y) => y.n - x.n);
  const shown = list.slice(0, 2);
  const hidden = list.slice(2).reduce((t, x) => t + x.n, 0);
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'nowrap', alignItems: 'center', gap: 8, overflow: 'hidden' }}>
      {shown.map(({ n, stake }) => (
        <View key={stake.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
          <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: 'rgba(255,255,255,0.92)', alignItems: 'center', justifyContent: 'center' }}>
            <Doodle name={stake.icon} size={26} />
          </View>
          <T variant="h3" color={color}>
            {n}
          </T>
        </View>
      ))}
      {hidden > 0 ? (
        <View style={{ paddingHorizontal: 8, height: 26, borderRadius: 13, backgroundColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center' }}>
          <T variant="caption" weight="bold" color={color}>
            +{hidden}
          </T>
        </View>
      ) : null}
    </View>
  );
}

export default function Bets() {
  const { state } = useStore();
  const [tab, setTab] = useState<'live' | 'settle' | 'history'>('live');
  const mine = E.myTab(state);
  const open = state.bets.filter((b) => b.status === 'open');
  const past = state.bets.filter((b) => b.status !== 'open');

  return (
    <Screen>
      <Header kicker="Pledge it. Your crew has your back." title="Bets" right={<IconButton icon="add" dark onPress={() => router.push('/new-bet')} />} />

      <Card tone="dark" style={{ gap: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Mascot kind="boba" mood={mine.iOwe.length > mine.owedToMe.length ? 'sad' : mine.owedToMe.length > 0 ? 'excited' : 'happy'} size={72} />
          <T variant="h3" color={colors.white} style={{ flex: 1 }}>
            {mine.iOwe.length > mine.owedToMe.length
              ? `You owe more than you're owed. Time to pay up!`
              : mine.owedToMe.length > 0
                ? `Friends owe you ${mine.owedToMe.length}! Go collect.`
                : 'All square. Got a pledge?'}
          </T>
        </View>
        <View style={{ flexDirection: 'row', gap: 16 }}>
          <View style={{ flex: 1, gap: 4 }}>
            <T variant="label" color={colors.mute}>
              Owed to you
            </T>
            <Tally ious={mine.owedToMe} color={colors.lime} />
          </View>
          <View style={{ width: 2, backgroundColor: colors.night2 }} />
          <View style={{ flex: 1, gap: 4 }}>
            <T variant="label" color={colors.mute}>
              You owe
            </T>
            <Tally ious={mine.iOwe} color={mine.iOwe.length ? colors.roseSoft : colors.white} />
          </View>
        </View>
      </Card>

      <Segmented
        value={tab}
        onChange={setTab}
        options={[
          { key: 'live', label: 'Live', badge: open.length || undefined },
          { key: 'settle', label: 'Settle up', badge: E.openIous(state).length || undefined },
          { key: 'history', label: 'History' },
        ]}
      />

      {tab === 'live' ? (
        open.length === 0 ? (
          <Empty mascot="boba" mood="sleepy" title="No live pledges" body="Say what you'll do. Your friends back you, or bet you can't." />
        ) : (
          open.map((b) => <BetCard key={b.id} bet={b} />)
        )
      ) : null}

      {tab === 'settle' ? <Settle /> : null}

      {tab === 'history' ? (
        past.length === 0 ? (
          <Empty mascot="boba" mood="sleepy" title="No history yet" body="Resolved bets show up here." />
        ) : (
          past.map((b) => <BetCard key={b.id} bet={b} />)
        )
      ) : null}
    </Screen>
  );
}

function BetCard({ bet }: { bet: Bet }) {
  const { state, dispatch } = useStore();
  useNow(30000); // re-check the clock so a pledge flips from picking sides to voting when it closes
  const toast = useToast();
  const subject = E.member(state, bet.subjectId);
  const mine = bet.subjectId === state.me;
  const isOpen = bet.status === 'open';
  const taking = E.canTakeSide(state, bet);
  const voting = E.canVote(state, bet);
  const myVote = bet.votes[state.me];
  const yesV = Object.values(bet.votes).filter((v) => v === 'yes').length;
  const noV = Object.values(bet.votes).filter((v) => v === 'no').length;
  const need = E.betNeed(state, bet);
  const mem = (ids: string[]) => ids.map((id) => E.member(state, id)!).filter(Boolean);
  const myYes = bet.yes.includes(state.me);
  const myNo = bet.no.includes(state.me);
  const who = mine ? 'Your pledge' : `${subject?.name ?? 'Someone'}'s pledge`;
  const backed = E.betMode(bet) === 'backed';
  const backers = bet.yes.filter((id) => id !== bet.subjectId);
  const invited = E.betVoters(state, bet);
  const inAudience = mine || invited.includes(state.me);
  const limited = !!bet.audience;

  const Side = ({ side }: { side: 'yes' | 'no' }) => {
    const ids = side === 'yes' ? bet.yes : bet.no;
    const mineOn = side === 'yes' ? myYes : myNo;
    const won = bet.status === 'resolved' && bet.outcome === side;
    const tone = side === 'yes' ? { bg: colors.mintSoft, fg: colors.mint } : { bg: colors.roseSoft, fg: colors.rose };
    // Quiet by default so the pledge stays the focus. Colour appears only when a side has won.
    return (
      <Pressable
        disabled={!taking || !inAudience}
        onPress={() => {
          tap();
          if (mine && side === 'no') {
            toast("You can't bet against yourself");
            return;
          }
          dispatch({ t: 'joinBet', betId: bet.id, side });
          toast(mineOn ? (backed ? "You're already in their corner" : 'Already on this side') : side === 'yes' ? `You're backing ${mine ? 'yourself' : subject?.name}` : `You're doubting ${subject?.name}`);
        }}
        style={{
          flex: 1,
          backgroundColor: won ? tone.bg : colors.bg,
          borderRadius: radius.md,
          padding: 12,
          gap: 8,
          borderWidth: mineOn || won ? 2 : 1,
          borderColor: mineOn ? colors.ink : won ? tone.fg : colors.line,
          opacity: bet.status === 'resolved' && !won ? 0.55 : 1,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <T variant="label" color={won ? tone.fg : colors.ink2}>
            {backed ? 'In their corner' : side === 'yes' ? 'Believers' : 'Doubters'}
          </T>
          {won ? <Ionicons name="trophy" size={14} color={tone.fg} /> : null}
        </View>
        <View style={{ minHeight: 28, justifyContent: 'center' }}>
          {ids.length ? <AvatarStack members={mem(ids)} size={28} /> : <T variant="caption" color={colors.ink3}>{taking ? 'Tap to take this side' : 'No takers'}</T>}
        </View>
      </Pressable>
    );
  };

  return (
    <Card style={{ gap: 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        {subject ? <Avatar m={subject} size={34} /> : null}
        <View style={{ flex: 1 }}>
          <T variant="small" weight="bold">
            {who}
          </T>
          <T variant="caption" color={colors.ink3}>
            {isOpen ? (taking ? `Closes ${bet.closesLabel}` : 'Closed. Time to vote') : bet.status === 'void' ? 'Void' : 'Settled'}
          </T>
        </View>
        <Pill label={bet.stake.label} doodle={bet.stake.icon} bg={colors.soft} fg={colors.ink} />
      </View>

      <T variant="h2">
        <T variant="h2" color={colors.flameInk}>
          I will{' '}
        </T>
        {bet.text}
      </T>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: -6 }}>
        <Ionicons name={backed ? 'heart' : 'flash'} size={13} color={colors.ink3} />
        <T variant="caption" color={colors.ink2}>
          {backed ? 'Backed' : 'Prove me wrong'}
          {limited ? ` · ${mine ? `Just ${invited.length} friend${invited.length === 1 ? '' : 's'}` : inAudience ? 'Invited' : 'Invite only'}` : ''}
        </T>
      </View>

      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Side side="yes" />
        {backed ? null : <Side side="no" />}
      </View>

      {isOpen ? (
        <View style={{ gap: 10 }}>
          {voting ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <T variant="small" color={colors.ink2}>
                Crew call: <T variant="small" weight="bold">{yesV} did it</T> · <T variant="small" weight="bold">{noV} didn't</T>
              </T>
              <T variant="caption" color={colors.ink3}>
                {need} votes settles it
              </T>
            </View>
          ) : (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Ionicons name="lock-closed" size={13} color={colors.ink3} />
              <T variant="caption" color={colors.ink2} style={{ flex: 1 }}>
                Pick a side now. Voting on whether they did it opens when it closes ({bet.closesLabel}).
              </T>
            </View>
          )}
          {!inAudience ? (
            <T variant="caption" color={colors.ink3}>
              {subject?.name ?? 'They'} picked who can weigh in on this one. You can still cheer them on in person.
            </T>
          ) : null}
          {taking && backed && !mine && !myYes && inAudience ? (
            <Button
              label={`Back ${subject?.name ?? 'them'}`}
              icon="heart"
              size="sm"
              variant="lime"
              full
              onPress={() => {
                dispatch({ t: 'joinBet', betId: bet.id, side: 'yes' });
                tap('success');
                toast(`You're in ${subject?.name}'s corner`);
              }}
            />
          ) : null}
          {mine ? (
            <T variant="caption" color={colors.ink3}>
              {voting ? `${limited ? 'The friends you picked call it.' : 'The crew calls it.'} You can't vote on your own pledge.` : 'Friends pick sides until it closes. Then they vote on whether you did it.'}
            </T>
          ) : !inAudience || !voting ? null : (
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Button
                label={backed ? 'They kept it' : 'They did it'}
                size="sm"
                variant={myVote === 'yes' ? 'ink' : 'ghost'}
                icon={myVote === 'yes' ? 'checkmark' : undefined}
                style={{ flex: 1 }}
                onPress={() => {
                  dispatch({ t: 'voteBet', betId: bet.id, vote: 'yes' });
                  toast('Vote counted');
                }}
              />
              <Button
                label={backed ? "They didn't" : 'No way'}
                size="sm"
                variant={myVote === 'no' ? 'ink' : 'ghost'}
                icon={myVote === 'no' ? 'checkmark' : undefined}
                style={{ flex: 1 }}
                onPress={() => {
                  dispatch({ t: 'voteBet', betId: bet.id, vote: 'no' });
                  toast('Vote counted');
                }}
              />
            </View>
          )}
        </View>
      ) : bet.status === 'resolved' ? (
        backed ? (
          bet.outcome === 'yes' ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Doodle name="medal" size={30} />
              <T variant="small" color={colors.ink2} style={{ flex: 1 }}>
                {mine ? 'You kept it' : `${subject?.name} kept it`}. Nobody owes anything.
              </T>
            </View>
          ) : (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Doodle name={bet.stake.icon} size={26} />
              <T variant="small" color={colors.ink2} style={{ flex: 1 }}>
                {mine ? 'You owe' : `${subject?.name} owes`} {backers.map((id) => E.firstName(state, id)).join(' & ')} {bet.stake.label}
              </T>
            </View>
          )
        ) : (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Doodle name={bet.stake.icon} size={26} />
            <T variant="small" color={colors.ink2} style={{ flex: 1 }}>
              {(bet.outcome === 'yes' ? bet.no : bet.yes).map((id) => E.firstName(state, id)).join(' & ')} owe{' '}
              {(bet.outcome === 'yes' ? bet.yes : bet.no).map((id) => E.firstName(state, id)).join(' & ')} {bet.stake.label}
            </T>
          </View>
        )
      ) : null}
    </Card>
  );
}

function Settle() {
  const { state, dispatch } = useStore();
  const toast = useToast();
  const now = useNow(60000);
  const open = E.openIous(state);
  const mine = E.myTab(state);
  const rest = open.filter((i) => i.debtorId !== state.me && i.creditorId !== state.me);
  const paid = state.ious.filter((i) => i.paidAt).slice(0, 4);
  // Anything waiting on a confirmation from me comes first.
  const owedToMe = [...mine.owedToMe].sort((x, y) => Number(!!y.claimedAt) - Number(!!x.claimedAt));

  const Row = ({ i, kind, last }: { i: Iou; kind?: 'owed' | 'owe'; last?: boolean }) => {
    const d = E.member(state, i.debtorId)!;
    const c = E.member(state, i.creditorId)!;
    const claimed = !!i.claimedAt && !i.paidAt;
    return (
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
          paddingVertical: 12,
          borderBottomWidth: last ? 0 : 1,
          borderBottomColor: colors.line,
        }}
      >
        <View style={{ flexDirection: 'row' }}>
          <Avatar m={d} size={34} ring={colors.surface} />
          <View style={{ marginLeft: -10 }}>
            <Avatar m={c} size={34} ring={colors.surface} />
          </View>
        </View>
        <View style={{ flex: 1 }}>
          <T variant="small" weight="bold">
            {E.firstName(state, i.debtorId)} → {E.firstName(state, i.creditorId)}
          </T>
          {kind === 'owed' && claimed ? (
            <T variant="caption" weight="bold" color={colors.flameInk} numberOfLines={1}>
              Says they paid. Confirm?
            </T>
          ) : (
            <T variant="caption" color={colors.ink3} numberOfLines={1}>
              {i.reason} · {E.timeAgo(i.createdAt, now)}
            </T>
          )}
        </View>
        <Doodle name={i.stake.icon} size={28} />
        {kind === 'owed' ? (
          <Button
            label="Got it"
            size="sm"
            variant={claimed ? 'lime' : 'ghost'}
            onPress={() => {
              dispatch({ t: 'settle', iouId: i.id });
              tap('success');
              toast('Marked as paid');
            }}
          />
        ) : kind === 'owe' ? (
          claimed ? (
            <T variant="caption" color={colors.ink3} style={{ maxWidth: 84, textAlign: 'right' }}>
              Waiting for {c.name}
            </T>
          ) : (
            <Button
              label="I paid"
              size="sm"
              variant="ghost"
              onPress={() => {
                dispatch({ t: 'claim', iouId: i.id });
                tap('success');
                toast(`Told ${c.name} you paid. They confirm`);
              }}
            />
          )
        ) : null}
      </View>
    );
  };

  const list = (items: Iou[], kind?: 'owed' | 'owe') => items.map((i, n) => <Row key={i.id} i={i} kind={kind} last={n === items.length - 1} />);

  return (
    <View style={{ gap: 18 }}>
      <Section title="Owed to you">
        <Card style={{ paddingVertical: 4 }}>
          {owedToMe.length === 0 ? <Empty mascot="boba" mood="happy" title="Nobody owes you" body="Win a bet or keep a streak alive." /> : list(owedToMe, 'owed')}
        </Card>
      </Section>
      <Section title="You owe">
        <Card style={{ paddingVertical: 4 }}>
          {mine.iOwe.length === 0 ? <Empty mascot="boba" mood="excited" title="You're clear" body="No debts. Keep it that way." /> : list(mine.iOwe, 'owe')}
        </Card>
      </Section>
      {rest.length > 0 ? (
        <Section title="Between friends">
          <Card style={{ paddingVertical: 4 }}>{list(rest)}</Card>
        </Section>
      ) : null}
      {paid.length > 0 ? (
        <Section title="Recently settled">
          <Card style={{ paddingVertical: 4, opacity: 0.7 }}>{list(paid)}</Card>
        </Section>
      ) : null}
    </View>
  );
}
