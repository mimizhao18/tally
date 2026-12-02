import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Share, View } from 'react-native';
import { remindersOn, remindersSupported, setReminders } from '../../backend/reminders';
import * as E from '../../logic/engine';
import { useStore } from '../../store/store';
import { useTheme } from '../../store/themeCtx';
import { THEME_LIST, colors, radius, ui } from '../../theme';
import { Mascot } from '../../ui/art';
import { Doodle } from '../../ui/doodles';
import { Avatar, Button, Card, Header, Pill, Screen, Section, Surface, tap } from '../../ui/kit';
import { T } from '../../ui/Text';
import { useToast } from '../../ui/Toast';

export default function Crew() {
  const { state, dispatch, mode, auth, refresh, busy } = useStore();
  const live = mode === 'live';
  const [remind, setRemind] = useState(false);
  useEffect(() => {
    remindersOn().then(setRemind);
  }, []);
  const toast = useToast();
  const awards = E.awards(state);
  const openBet = state.bets.find((b) => b.status === 'open');
  const { name: look, setTheme } = useTheme();

  return (
    <Screen>
      <Header kicker="Small groups only" title="Crew" />

      <Card tone="dark" style={{ gap: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: colors.night2, alignItems: 'center', justifyContent: 'center' }}>
            <Doodle name={state.crew.icon} size={40} />
          </View>
          <View style={{ flex: 1 }}>
            <T variant="h2" color={colors.white}>
              {state.crew.name}
            </T>
            <T variant="small" color={colors.mute}>
              {state.members.length} of 8 spots filled
            </T>
          </View>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: colors.night2, borderRadius: radius.md, padding: 12, paddingLeft: 16 }}>
          <View>
            <T variant="label" color={colors.mute}>
              Invite code
            </T>
            <T variant="h3" color={colors.lime} style={{ letterSpacing: 1.5 }}>
              {state.crew.code}
            </T>
          </View>
          <Button
            label="Invite"
            icon="share-outline"
            size="sm"
            variant="lime"
            onPress={() => {
              Share.share({ message: `Join ${state.crew.name} on Tally. Code: ${state.crew.code}` }).catch(() => toast('Sharing is not available here'));
            }}
          />
        </View>
      </Card>

      <Section title="Look">
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          {THEME_LIST.map((t) => {
            const on = t.name === look;
            return (
              <View key={t.name} style={{ width: '31.5%' }}>
              <Surface
                onPress={() => {
                  tap('success');
                  setTheme(t.name);
                }}
                corner={radius.lg}
                offset={on ? 5 : 3}
                border={on ? colors.ink : undefined}
                style={{ alignItems: 'center', gap: 6, padding: 10, opacity: 1 }}
              >
                <Mascot kind={t.name === 'pop' ? 'ember' : t.name === 'mellow' ? 'snap' : 'boba'} mood={on ? 'excited' : 'happy'} size={56} bob={on} />
                <T variant="h3">{t.label}</T>
                <T variant="caption" color={colors.ink3} align="center">
                  {t.blurb}
                </T>
                {on ? <Pill label="Using" icon="checkmark" bg={colors.lime} fg={colors.limeInk} /> : null}
              </Surface>
              </View>
            );
          })}
        </View>
      </Section>

      <Section title="Members">
        <Card style={{ paddingVertical: 4 }}>
          {state.members.map((m, i) => {
            const s = state.stats[m.id];
            const rate = Math.round((s.checkins / Math.max(1, s.checkins + s.misses)) * 100);
            return (
              <View key={m.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderTopWidth: i === 0 ? 0 : 1, borderTopColor: colors.line }}>
                <Avatar m={m} size={42} />
                <View style={{ flex: 1, gap: 2 }}>
                  <T variant="h3">{m.id === state.me ? `${m.name} (you)` : m.name}</T>
                  <T variant="caption" color={colors.ink3}>
                    {s.checkins} check-ins · {s.betsWon}W {s.betsLost}L
                  </T>
                </View>
                <Pill label={`${rate}%`} bg={rate >= 90 ? colors.mintSoft : rate >= 80 ? colors.sunSoft : colors.roseSoft} fg={rate >= 90 ? colors.mint : rate >= 80 ? colors.sun : colors.rose} />
              </View>
            );
          })}
        </Card>
      </Section>

      <Section title="Crew awards">
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 14 }}>
          {awards.map((a) => {
            const m = E.member(state, a.memberId)!;
            return (
              <View key={a.id} style={{ width: '48%' }}>
              <Card style={{ gap: 10 }}>
                <Doodle name={a.icon} size={44} />
                <View style={{ gap: 2 }}>
                  <T variant="label" color={colors.ink3}>
                    {a.title}
                  </T>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 }}>
                    <Avatar m={m} size={26} />
                    <T variant="h3">{m.id === state.me ? 'You' : m.name}</T>
                  </View>
                  <T variant="caption" color={colors.ink2}>
                    {a.blurb}
                  </T>
                </View>
              </Card>
              </View>
            );
          })}
        </View>
      </Section>

      <Section title="Streaks" action={<Button label="New goal" icon="add" size="sm" variant="soft" onPress={() => router.push('/new-goal')} />}>
        <Card style={{ paddingVertical: 4 }}>
          {state.goals.map((g, i) => (
            <View key={g.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderTopWidth: i === 0 ? 0 : 1, borderTopColor: colors.line }}>
              <Doodle name={g.icon} size={38} />
              <View style={{ flex: 1 }}>
                <T variant="h3">{g.title}</T>
                <T variant="caption" color={colors.ink3}>
                  {g.kind === 'personal' ? 'Own goals' : 'Same goal'} · {g.cadence} · miss it and owe {g.stake.label}
                </T>
              </View>
              <Pill label={`${g.freezes}`} icon="snow" bg={colors.blueSoft} fg={colors.blue} />
            </View>
          ))}
        </Card>
      </Section>

      {!live || state.crew.demo ? (
      <Section title={live ? "Demo clock" : "Presenter tools"}>
        <Card style={{ gap: 12, borderStyle: 'dashed', borderColor: colors.dash }}>
          <T variant="small" color={colors.ink2}>
            For demos. Skips waiting for friends and for midnight.
          </T>
          <View style={{ gap: 8 }}>
            {!live ? (
            <Button
              label="Friends check in on all goals"
              icon="people"
              variant="soft"
              full
              onPress={() => {
                state.goals.forEach((g) => dispatch({ t: 'friendsCheckIn', goalId: g.id }));
                toast('Everyone else checked in');
              }}
            />
            ) : null}
            {!live ? (
            <Button
              label="Crew settles the open bet"
              icon="thumbs-up"
              variant="soft"
              full
              disabled={!openBet}
              onPress={() => {
                if (!openBet) return;
                dispatch({ t: 'rally', betId: openBet.id, vote: 'yes' });
                tap('success');
                toast('Bet settled by the crew');
              }}
            />
            ) : null}
            <Button
              label="Skip to next week (settle weekly goals)"
              icon="calendar"
              variant="soft"
              full
              onPress={() => {
                dispatch({ t: 'advanceWeek' });
                tap('success');
                toast('A new week. Check the recap on Streaks');
              }}
            />
            <Button
              label="Skip to tomorrow (close out today)"
              icon="moon"
              variant="ink"
              full
              onPress={() => {
                dispatch({ t: 'advanceDay' });
                tap('success');
                toast('New day. Check the recap on Streaks');
              }}
            />
            {!live ? (
            <Button
              label="Reset demo data"
              icon="refresh"
              variant="danger"
              full
              onPress={() => {
                dispatch({ t: 'reset' });
                toast('Demo reset');
              }}
            />
            ) : null}
          </View>
        </Card>
      </Section>
      ) : null}

      <Section title="Account">
        <Card style={{ gap: 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Pill label={live ? 'Live crew' : 'Demo on this phone'} icon={live ? 'cloud-done' : 'phone-portrait'} bg={live ? colors.mintSoft : colors.soft} fg={live ? colors.mint : colors.ink2} />
            {busy ? <Pill label="Syncing" icon="sync" bg={colors.sunSoft} fg={colors.sun} /> : null}
          </View>
          <T variant="small" color={colors.ink2}>
            {live ? 'Everything here is shared with your crew in real time.' : 'Nothing here leaves this phone. Start a real crew to play with friends.'}
          </T>
          {remindersSupported ? (
            <Button
              label={remind ? 'Evening reminder: on (8:30pm)' : 'Remind me to check in (8:30pm)'}
              icon={remind ? 'notifications' : 'notifications-outline'}
              variant={remind ? 'lime' : 'soft'}
              full
              onPress={async () => {
                const next = await setReminders(!remind);
                setRemind(next);
                tap('success');
                toast(next ? 'Reminder set for 8:30pm every day' : !remind ? 'Notifications are off for this app' : 'Reminder off');
              }}
            />
          ) : null}
          {live ? <Button label="Refresh" icon="refresh" variant="soft" full onPress={() => void refresh(true)} /> : null}
          {live ? <Button label="Sign out" icon="log-out-outline" variant="soft" full onPress={() => void auth.signOut()} /> : null}
          <Button label={live ? 'Switch to the demo' : 'Start a real crew'} icon="swap-horizontal" variant="ink" full onPress={() => (live ? auth.useDemo() : auth.backToWelcome())} />
        </Card>
      </Section>

      <View style={{ alignItems: 'center', paddingTop: 4 }}>
        <T variant="caption" color={colors.ink3}>
          <Ionicons name="shield-checkmark" size={11} color={colors.ink3} /> No money moves in Tally. IOUs are treats and favors.
        </T>
      </View>
    </Screen>
  );
}
