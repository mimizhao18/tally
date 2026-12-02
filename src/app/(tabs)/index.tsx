import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, Share, TextInput, View } from 'react-native';
import * as E from '../../logic/engine';
import { useNow, useStore } from '../../store/store';
import { colors, fonts, radius, ui } from '../../theme';
import type { Activity } from '../../types';
import { Mascot, Mood } from '../../ui/art';
import { Doodle } from '../../ui/doodles';
import { Avatar, Bubble, Button, Card, Empty, Header, IconName, Pill, Screen, Section, Surface, tap } from '../../ui/kit';
import { Photo } from '../../ui/Photo';
import { StreakRing } from '../../ui/StreakRing';
import { DoubleTap } from '../../ui/DoubleTap';
import { PageDots, Swipe } from '../../ui/Swipe';
import { T } from '../../ui/Text';
import { useToast } from '../../ui/Toast';

function kindIcon(k: Activity['kind']): { icon: IconName; bg: string; fg: string } {
  switch (k) {
    case 'checkin':
      return { icon: 'checkmark', bg: colors.mintSoft, fg: colors.mint };
    case 'break':
      return { icon: 'flame', bg: colors.roseSoft, fg: colors.rose };
    case 'freeze':
      return { icon: 'snow', bg: colors.blueSoft, fg: colors.blue };
    case 'bet':
    case 'iou':
      return { icon: 'swap-horizontal', bg: colors.violetSoft, fg: colors.violet };
    case 'drop':
      return { icon: 'images', bg: colors.flameSoft, fg: colors.flame };
    case 'nudge':
      return { icon: 'notifications', bg: colors.sunSoft, fg: colors.sun };
    default:
      return { icon: 'trophy', bg: colors.flameSoft, fg: colors.flame };
  }
}

/** Big white numbers sit on the orange card with a hard ink shadow so they stay readable. */
const shadowText = (o = 3) => ({ textShadowColor: colors.ink, textShadowOffset: { width: o, height: o }, textShadowRadius: 0 });

function HeroCard({ children }: { children: React.ReactNode }) {
  if (ui.bold) {
    return (
      <Surface bg={colors.flame} corner={radius.xl} offset={5} style={{ padding: 18, alignItems: 'center', gap: 14 }}>
        {children}
      </Surface>
    );
  }
  return (
    <LinearGradient
      colors={[colors.flame, colors.flame2]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={{ borderRadius: radius.xl, padding: 20, alignItems: 'center', gap: 14, borderBottomWidth: 5, borderBottomColor: '#D9774A' }}
    >
      {children}
    </LinearGradient>
  );
}

/** Your own commitment for a personal goal: set it once, tweak it any time. */
function MyTask({ goalId, task, dark }: { goalId: string; task?: string; dark?: boolean }) {
  const { dispatch } = useStore();
  const toast = useToast();
  const [editing, setEditing] = useState(!task);
  const [text, setText] = useState(task ?? '');
  const pop = ui.bold;
  if (!editing && task) {
    const row = (
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={{ flex: 1 }}>
          <T variant="label" color={pop ? colors.ink2 : 'rgba(255,255,255,0.85)'}>
            Your goal
          </T>
          <T variant="h3" color={pop ? colors.ink : colors.white}>
            {task}
          </T>
        </View>
        <Pressable
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Edit your goal"
          onPress={() => {
            tap();
            setText(task);
            setEditing(true);
          }}
          style={{ width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: pop ? colors.white : 'rgba(255,255,255,0.25)', borderWidth: pop ? 2 : 0, borderColor: colors.ink }}
        >
          <Ionicons name="pencil" size={16} color={pop ? colors.ink : colors.white} />
        </Pressable>
      </View>
    );
    // In Pop it reads as a sticky note stuck onto the card.
    return pop ? (
      <View style={{ width: '100%', transform: [{ rotate: '-0.8deg' }] }}>
        <Surface bg="#FFE680" corner={radius.md} offset={3} style={{ paddingVertical: 10, paddingHorizontal: 14 }}>
          {row}
        </Surface>
      </View>
    ) : (
      <View style={{ width: '100%', backgroundColor: dark ? 'rgba(255,255,255,0.22)' : colors.surface, borderRadius: radius.md, paddingVertical: 10, paddingHorizontal: 14 }}>{row}</View>
    );
  }
  const save = () => {
    if (text.trim().length < 2) return;
    dispatch({ t: 'setTask', goalId, text });
    tap('success');
    toast(task ? 'Goal updated' : "You're in. Check in when it's done");
    setEditing(false);
  };
  return (
    <View style={{ width: '100%', gap: 8 }}>
      <T variant="label" color={pop ? colors.white : 'rgba(255,255,255,0.9)'}>
        {task ? 'Change your goal' : 'What is your goal?'}
      </T>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder="Read 20 pages, gym, call home"
          placeholderTextColor={colors.ink3}
          maxLength={60}
          onSubmitEditing={save}
          style={
            {
              flex: 1,
              height: 48,
              borderRadius: radius.md,
              backgroundColor: colors.surface,
              paddingHorizontal: 14,
              fontFamily: fonts.semibold,
              fontSize: 15,
              color: colors.ink,
              borderWidth: pop ? ui.outline : 0,
              borderColor: colors.ink,
              outlineStyle: 'none',
            } as object
          }
        />
        <Button label="Save" size="sm" variant="ink" disabled={text.trim().length < 2} onPress={save} />
      </View>
    </View>
  );
}

export default function Home() {
  const { state, dispatch } = useStore();
  const toast = useToast();
  const now = useNow(30000);
  const [goalId, setGoalId] = useState(state.goals[0]?.id ?? '');
  const goal = state.goals.find((g) => g.id === goalId) ?? state.goals[0];
  const chips = useRef<{ scrollTo: (o: { x: number; animated?: boolean }) => void } | null>(null);
  const chipX = useRef<Record<string, number>>({});
  const at = Math.max(0, state.goals.findIndex((g) => g.id === goal?.id));
  useEffect(() => {
    const x = chipX.current[goal?.id ?? ''];
    if (x !== undefined) chips.current?.scrollTo({ x: Math.max(0, x - 40), animated: true });
  }, [goal?.id]);
  const me = E.member(state, state.me)!;
  if (!goal) {
    return (
      <Screen>
        <Header kicker={state.crew.name} kickerIcon={state.crew.icon} title="Today" right={<Avatar m={me} size={46} />} />
        <Empty mascot="ember" title="No streaks yet" body="Start one and your crew has to show up for it every day." />
        <Button label="Start a streak" icon="flame" size="lg" full onPress={() => router.push('/new-goal')} />
      </Screen>
    );
  }
  const pop = ui.bold;
  const personal = goal.kind === 'personal';
  const weekly = goal.cadence === 'weekly';
  const unit = E.unitOf(goal);

  const people = E.participants(state, goal).map((id) => E.member(state, id)!);
  const flags = people.map((m) => !!goal.done[m.id]);
  const doneCount = flags.filter(Boolean).length;
  const pending = people.filter((m) => !goal.done[m.id]);
  const joined = people.some((m) => m.id === state.me);
  const iDone = !!goal.done[state.me];
  const others = pending.filter((m) => m.id !== state.me);
  // Two photos are free to look at before you check in; the rest unblur once you are in.
  const withPhotos = people.filter((m) => m.id !== state.me && goal.done[m.id]?.uri);
  const peeks = new Set(withPhotos.slice(0, 2).map((m) => m.id));
  const lockedCount = joined && !iDone ? withPhotos.length - peeks.size : 0;
  const peekNote =
    lockedCount > 0 ? (
      <T variant="small" color={colors.ink2}>
        {`${peeks.size} free peek${peeks.size === 1 ? '' : 's'}. Check in to unblur the other ${lockedCount}.`}
      </T>
    ) : null;
  const msLeft = E.msUntilMidnight(now);
  const lastDay = !weekly || E.daysLeftInWeek(now) === 1;
  const left = E.deadlineLabel(goal, now).replace(' left', '');
  const mine = E.myTab(state);
  const notIn = state.members.filter((m) => !people.includes(m));

  let mood: Mood = 'happy';
  let line = 'Fresh start. Let us build it back!';
  if (personal && !joined) {
    mood = 'wow';
    line = 'Pick your own goal and join the streak!';
  } else if (people.length > 0 && doneCount === people.length) {
    mood = 'excited';
    line = weekly ? "Everyone's in! Week is safe." : "Everyone's in! Streak is safe.";
  } else if (!iDone && others.length === 0) {
    mood = 'wow';
    line = "You're the last one. No pressure!";
  } else if (!iDone && lastDay && msLeft < 3 * 3600000) {
    mood = 'sad';
    line = `Only ${E.countdown(msLeft)} left. Check in!`;
  } else if (!iDone) {
    line = `${pending.length} to go. Your turn!`;
  } else if (others.length > 0) {
    line = `Nice! Waiting on ${others.map((o) => o.name).join(' & ')}.`;
  }

  return (
    <Screen>
      <Header kicker={state.crew.name} kickerIcon={state.crew.icon} title="Today" right={<Avatar m={me} size={46} />} />

      {state.members.length < 2 ? (
        <Card style={{ gap: 10, borderStyle: 'dashed', borderColor: colors.dash }}>
          <T variant="h3">Streaks need friends</T>
          <T variant="small" color={colors.ink2}>
            Share your code {state.crew.code} so your crew can join. Everything here updates for all of you.
          </T>
          <Button
            label="Invite friends"
            icon="share-outline"
            size="sm"
            variant="lime"
            onPress={() => {
              Share.share({ message: `Join ${state.crew.name} on Tally. Code: ${state.crew.code}` }).catch(() => toast('Sharing is not available here'));
            }}
          />
        </Card>
      ) : null}

      {state.recap ? <RecapCard /> : null}

      <ScrollView ref={(r) => { chips.current = r as unknown as typeof chips.current; }} horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 6, gap: 10 }}>
        {state.goals.map((g) => {
          const on = g.id === goal.id;
          return (
            <Pressable
              key={g.id}
              onLayout={(e) => {
                chipX.current[g.id] = e.nativeEvent.layout.x;
              }}
              onPress={() => {
                tap();
                setGoalId(g.id);
              }}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 8,
                paddingHorizontal: 14,
                height: 44,
                borderRadius: radius.pill,
                backgroundColor: on ? (pop ? colors.flame2 : colors.ink) : colors.surface,
                borderWidth: pop ? 2.5 : 1,
                borderColor: pop ? colors.ink : on ? colors.ink : colors.line,
                transform: on && pop ? [{ translateY: 1 }] : [],
              }}
            >
              <View style={{ width: 30, height: 30, borderRadius: 15, marginLeft: -6, alignItems: 'center', justifyContent: 'center', backgroundColor: on && !pop ? colors.white : 'transparent' }}>
                <Doodle name={g.icon} size={26} />
              </View>
              <T variant="small" weight="bold" color={on && !pop ? colors.surface : colors.ink}>
                {g.title}
              </T>
              <View style={{ backgroundColor: on && !pop ? colors.lime : colors.flame, borderRadius: 10, minWidth: 22, height: 20, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6, borderWidth: pop ? 2 : 0, borderColor: colors.ink }}>
                <T variant="caption" weight="xbold" color={on && !pop ? colors.limeInk : colors.white} style={{ fontSize: 11 }}>
                  {g.streak}
                  {g.cadence === 'weekly' ? 'w' : ''}
                </T>
              </View>
            </Pressable>
          );
        })}
        <Pressable
          onPress={() => {
            tap();
            router.push('/new-goal');
          }}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 6,
            paddingHorizontal: 14,
            height: 44,
            borderRadius: radius.pill,
            borderWidth: 2.5,
            borderStyle: 'dashed',
            borderColor: colors.dash,
          }}
        >
          <Ionicons name="add" size={18} color={colors.ink2} />
          <T variant="small" weight="bold" color={colors.ink2}>
            New goal
          </T>
        </Pressable>
      </ScrollView>

      <PageDots count={state.goals.length} index={at} active={pop ? colors.ink : colors.ink2} idle={colors.line} />

      <Swipe
        hasPrev={at > 0}
        hasNext={at < state.goals.length - 1}
        onPage={(dir) => setGoalId(state.goals[Math.min(state.goals.length - 1, Math.max(0, at + dir))].id)}
      >
      <HeroCard>
        <View style={{ flexDirection: 'row', width: '100%', alignItems: 'center', justifyContent: 'space-between' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 }}>
            <Doodle name={goal.icon} size={30} />
            <View style={{ flex: 1 }}>
              <T variant="label" color={pop ? colors.white : 'rgba(255,255,255,0.95)'} numberOfLines={1}>
                {goal.title}
              </T>
              <T variant="caption" color={pop ? colors.white : 'rgba(255,255,255,0.85)'} weight="bold">
                {personal ? 'Everyone has their own' : 'Everyone does the same'} · {weekly ? 'weekly' : 'daily'}
              </T>
            </View>
          </View>
          <Pill label={`Best ${goal.best}`} icon="trophy" bg={pop ? colors.sunSoft : 'rgba(255,255,255,0.28)'} fg={pop ? colors.ink : colors.white} />
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, width: '100%', paddingLeft: 4 }}>
          <Mascot kind="ember" mood={mood} size={88} />
          <Bubble style={{ flex: 1 }}>
            <T variant="small" weight="bold" color={colors.ink}>
              {line}
            </T>
          </Bubble>
        </View>

        <StreakRing flags={flags.length ? flags : [false]} size={216} stroke={16}>
          <T variant="display" color={colors.white} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.55} style={[{ width: 150, textAlign: 'center', paddingTop: 4 }, shadowText()]}>
            {goal.streak}
          </T>
          <T variant="small" color={colors.white} weight="bold" style={pop ? { textShadowColor: colors.ink, textShadowOffset: { width: 1.5, height: 1.5 }, textShadowRadius: 0 } : undefined}>
            {unit} streak
          </T>
        </StreakRing>

        <View style={{ flexDirection: 'row', gap: 10 }}>
          {people.map((m) => {
            const done = !!goal.done[m.id];
            return (
              <View key={m.id} style={{ alignItems: 'center', gap: 4 }}>
                <View style={{ opacity: done ? 1 : 0.55 }}>
                  <Avatar m={m} size={46} ring={done ? colors.white : 'transparent'} />
                  {done ? (
                    <View style={{ position: 'absolute', right: -3, bottom: -3, width: 20, height: 20, borderRadius: 10, backgroundColor: colors.lime, alignItems: 'center', justifyContent: 'center', borderWidth: pop ? 2 : 0, borderColor: colors.ink }}>
                      <Ionicons name="checkmark" size={12} color={colors.ink} />
                    </View>
                  ) : null}
                </View>
                <T variant="caption" color={colors.white} weight="bold">
                  {m.id === state.me ? 'You' : m.name}
                </T>
              </View>
            );
          })}
        </View>

        {people.length > 0 ? (
          <T variant="h3" color={colors.white} align="center" style={shadowText(1.5)}>
            {doneCount === people.length ? `Locked in for ${weekly ? 'the week' : 'today'}` : `${people.length - doneCount} to go · ${left} left`}
          </T>
        ) : null}

        {personal ? <MyTask key={`${goal.id}-${goal.tasks[state.me] ?? ''}`} goalId={goal.id} task={goal.tasks[state.me]} dark={!pop} /> : null}

        {personal && !joined ? null : !iDone ? (
          <Button label={personal ? `Check in: ${goal.tasks[state.me]}` : 'Check in'} icon="camera" size="lg" full variant="white" onPress={() => router.push({ pathname: '/check-in', params: { goalId: goal.id } })} />
        ) : others.length > 0 ? (
          <Button
            label={others.length === 1 ? `Nudge ${others[0].name}` : `Nudge ${others.length} friends`}
            icon="notifications"
            size="lg"
            full
            variant="ink"
            onPress={() => {
              others.forEach((o) => dispatch({ t: 'nudge', goalId: goal.id, targetId: o.id }));
              toast(others.length === 1 ? `Nudged ${others[0].name}. A real friend keeps the streak` : `Nudged ${others.length} friends. Real friends keep the streak`);
            }}
          />
        ) : null}

        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
          <Pill label={`Break it: owe ${goal.stake.label}`} doodle={goal.stake.icon} bg={pop ? colors.white : 'rgba(255,255,255,0.28)'} fg={pop ? colors.ink : colors.white} />
          <Pill label={`${goal.freezes} freeze${goal.freezes === 1 ? '' : 's'}`} icon="snow" bg={pop ? colors.blueSoft : 'rgba(255,255,255,0.28)'} fg={pop ? colors.ink : colors.white} />
          {[7, 14, 30, 50, 100, 365].includes(goal.streak) ? <Pill label={`${goal.streak}-day milestone`} icon="trophy" bg={colors.sunSoft} fg={colors.ink} /> : null}
          {weekly ? <Pill label={`Closes Sunday · ${left} left`} icon="calendar" bg={pop ? colors.sunSoft : 'rgba(255,255,255,0.28)'} fg={pop ? colors.ink : colors.white} /> : null}
        </View>
      </HeroCard>

      {personal ? (
        <Section title="Who is doing what">
          <Card style={{ paddingVertical: 4 }}>
            {people.map((m, i) => {
              const done = !!goal.done[m.id];
              return (
                <View key={m.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 11, borderTopWidth: i === 0 ? 0 : 1.5, borderTopColor: colors.line }}>
                  <Avatar m={m} size={36} />
                  <View style={{ flex: 1 }}>
                    <T variant="small" weight="bold">
                      {m.id === state.me ? 'You' : m.name}
                    </T>
                    <T variant="small" color={colors.ink2} numberOfLines={1}>
                      {goal.tasks[m.id]}
                    </T>
                  </View>
                  {done ? <Pill label="Done" icon="checkmark" bg={colors.mintSoft} fg={colors.mint} /> : <Pill label="Not yet" bg={colors.soft} fg={colors.ink3} />}
                </View>
              );
            })}
            {notIn.map((m) => (
              <View key={m.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 11, borderTopWidth: 1.5, borderTopColor: colors.line, opacity: 0.55 }}>
                <Avatar m={m} size={36} />
                <T variant="small" weight="bold" style={{ flex: 1 }}>
                  {m.id === state.me ? 'You' : m.name}
                </T>
                <T variant="caption" color={colors.ink3}>
                  Hasn't joined yet
                </T>
              </View>
            ))}
          </Card>
        </Section>
      ) : null}

      <Section title={weekly ? "This week's proof" : "Today's proof"}>
        {peekNote}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ paddingHorizontal: 20, paddingVertical: 8, gap: 14 }}>
          {people.map((m, i) => {
            const p = goal.done[m.id];
            // Like BeReal: friends' photos stay blurred until you have posted yours, apart from a couple of free peeks.
            const locked = !!p?.uri && m.id !== state.me && joined && !iDone && !peeks.has(m.id);
            const tilt = (i % 2 ? 1 : -1) * (pop ? 1.2 : ui.rotate);
            if (p) {
              return (
                <View key={m.id} style={{ transform: [{ rotate: `${tilt}deg` }] }}>
                  <Surface bg={colors.surface} corner={radius.md} offset={3} style={{ padding: 7, width: 142, gap: 7 }}>
                    <DoubleTap
                      disabled={m.id === state.me || locked}
                      onDouble={() => {
                        if (!p.cheers?.includes(state.me)) dispatch({ t: 'cheer', goalId: goal.id, targetId: m.id });
                      }}
                    >
                    {p.uri ? (
                      <View>
                        <Photo uri={p.uri} radius={radius.sm} tint={m.color} blur={locked ? 40 : undefined} style={{ width: '100%', height: 148 }} />
                        {locked ? (
                          <Pressable
                            onPress={() => router.push({ pathname: '/check-in', params: { goalId: goal.id } })}
                            style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', padding: 8 }}
                          >
                            <View style={{ backgroundColor: colors.white, borderWidth: ui.outline || 1, borderColor: colors.ink, borderRadius: 14, paddingHorizontal: 10, paddingVertical: 6 }}>
                              <T variant="caption" weight="bold" align="center">
                                Check in to see
                              </T>
                            </View>
                          </Pressable>
                        ) : null}
                      </View>
                    ) : (
                      <View style={{ height: 148, borderRadius: radius.sm, backgroundColor: m.color, alignItems: 'center', justifyContent: 'center' }}>
                        <Ionicons name="checkmark-circle" size={44} color={colors.ink} />
                      </View>
                    )}
                    </DoubleTap>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 2 }}>
                      <Avatar m={m} size={22} />
                      <T variant="caption" weight="bold" style={{ flex: 1 }} numberOfLines={1}>
                        {m.id === state.me ? 'You' : m.name}
                      </T>
                    </View>
                    {personal || p.note ? (
                      <T variant="caption" color={colors.ink2} numberOfLines={1} style={{ paddingHorizontal: 2, marginTop: -3 }}>
                        {personal ? goal.tasks[m.id] : p.note}
                      </T>
                    ) : null}
                    {m.id !== state.me && !locked ? (
                      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 2, paddingTop: 2 }}>
                      <Pressable
                        onPress={() => {
                          tap('success');
                          dispatch({ t: 'cheer', goalId: goal.id, targetId: m.id });
                        }}
                        hitSlop={8}
                        style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}
                      >
                        <Doodle name="heart" size={p.cheers?.includes(state.me) ? 22 : 18} />
                        <T variant="caption" weight="bold" color={p.cheers?.includes(state.me) ? colors.flameInk : colors.ink3}>
                          {p.cheers && p.cheers.length > 0 ? p.cheers.length : 'Be first'}
                        </T>
                      </Pressable>
                      <Pressable
                        onPress={() => {
                          tap();
                          dispatch({ t: 'flag', goalId: goal.id, targetId: m.id });
                          const more = E.flagNeed(state) - (p.flags?.length ?? 0) - 1;
                          toast(p.flags?.includes(state.me) ? 'Took it back' : more <= 0 ? 'Thrown out. They can try again' : `Called BS. ${more} more and it is thrown out`);
                        }}
                        hitSlop={8}
                        style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}
                      >
                        <Ionicons name="flag" size={12} color={p.flags?.includes(state.me) ? colors.rose : colors.ink3} />
                        <T variant="caption" weight="bold" color={p.flags?.includes(state.me) ? colors.rose : colors.ink3}>
                          {p.flags && p.flags.length > 0 ? `BS ${p.flags.length}/${E.flagNeed(state)}` : 'BS'}
                        </T>
                      </Pressable>
                      </View>
                    ) : (p.flags && p.flags.length > 0) || (p.cheers && p.cheers.length > 0) ? (
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 2, paddingTop: 2 }}>
                        {p.cheers && p.cheers.length > 0 ? (
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                            <Doodle name="heart" size={20} />
                            <T variant="caption" weight="bold" color={colors.flameInk}>
                              {p.cheers.length}
                            </T>
                          </View>
                        ) : null}
                        {p.flags && p.flags.length > 0 ? (
                          <T variant="caption" weight="bold" color={colors.rose}>
                            {p.flags.length} called BS
                          </T>
                        ) : null}
                      </View>
                    ) : null}
                  </Surface>
                </View>
              );
            }
            return (
              <View
                key={m.id}
                style={{ width: 128, height: 206, borderRadius: radius.md, borderWidth: 2.5, borderStyle: 'dashed', borderColor: colors.dash, alignItems: 'center', justifyContent: 'center', gap: 8, marginRight: 4 }}
              >
                <Avatar m={m} size={48} />
                <T variant="small" color={colors.ink3} weight="bold">
                  {m.id === state.me ? 'Your turn' : `${m.name}...`}
                </T>
                {personal ? (
                  <T variant="caption" color={colors.ink3} align="center" numberOfLines={2} style={{ paddingHorizontal: 8 }}>
                    {goal.tasks[m.id]}
                  </T>
                ) : null}
              </View>
            );
          })}
        </ScrollView>
      </Section>
      </Swipe>

      <Card onPress={() => router.push('/bets')} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Mascot kind="boba" mood={mine.iOwe.length > mine.owedToMe.length ? 'sad' : 'happy'} size={52} />
        <View style={{ flex: 1, gap: 2 }}>
          <T variant="label" color={colors.ink3}>
            Your tab
          </T>
          <T variant="h3">
            {mine.owedToMe.length === 0 && mine.iOwe.length === 0 ? 'All square' : `${mine.owedToMe.length} owed to you · ${mine.iOwe.length} you owe`}
          </T>
          <T variant="small" color={colors.ink2}>
            From broken streaks and lost bets
          </T>
        </View>
        <Ionicons name="chevron-forward" size={20} color={colors.ink3} />
      </Card>

      <Section title="Latest">
        <Card style={{ paddingVertical: 6 }}>
          {state.activity.slice(0, 7).map((a, i) => {
            const k = kindIcon(a.kind);
            const m = a.memberId ? E.member(state, a.memberId) : undefined;
            return (
              <View key={a.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 11, borderTopWidth: i === 0 ? 0 : 1.5, borderTopColor: colors.line }}>
                {m ? (
                  <Avatar m={m} size={36} />
                ) : (
                  <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: k.bg, alignItems: 'center', justifyContent: 'center', borderWidth: pop ? 2 : 0, borderColor: colors.ink }}>
                    <Ionicons name={k.icon} size={16} color={pop ? colors.ink : k.fg} />
                  </View>
                )}
                <View style={{ flex: 1 }}>
                  <T variant="small" weight="bold" numberOfLines={2}>
                    {a.text}
                  </T>
                  <T variant="caption" color={colors.ink3}>
                    {E.timeAgo(a.at, now)}
                  </T>
                </View>
              </View>
            );
          })}
        </Card>
      </Section>
    </Screen>
  );
}

function RecapCard() {
  const { state, dispatch } = useStore();
  const r = state.recap!;
  const broke = r.items.some((i) => i.result === 'broke');
  return (
    <Card tone="dark" style={{ gap: 12 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Mascot kind="ember" mood={broke ? 'sad' : 'excited'} size={44} />
          <T variant="label" color={colors.lime}>
            Latest recap
          </T>
        </View>
        <Pressable
          hitSlop={10}
          onPress={() => {
            tap();
            dispatch({ t: 'dismissRecap' });
          }}
        >
          <Ionicons name="close" size={20} color={colors.mute} />
        </Pressable>
      </View>
      {r.items.map((it) => {
        const g = state.goals.find((x) => x.id === it.goalId);
        if (!g) return null;
        const names = it.breakers.map((id) => E.firstName(state, id)).join(' & ');
        const line =
          it.result === 'kept'
            ? `Streak is now ${it.streak} ${it.cadence === 'weekly' ? 'week' : 'day'}${it.streak === 1 ? '' : 's'}`
            : it.result === 'froze'
              ? `A freeze covered ${names}. Streak held at ${it.streak}`
              : it.result === 'broke'
                ? `Broke at ${it.streak}. ${names} owe ${g.stake.label} (${it.ious} IOU${it.ious === 1 ? '' : 's'})`
                : 'Nobody checked in';
        const color = it.result === 'kept' ? colors.lime : it.result === 'broke' ? colors.roseSoft : colors.blueSoft;
        return (
          <View key={it.goalId} style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
            <Doodle name={g.icon} size={30} />
            <View style={{ flex: 1 }}>
              <T variant="small" color={colors.white} weight="bold">
                {g.title}
              </T>
              <T variant="small" color={color}>
                {line}
              </T>
            </View>
          </View>
        );
      })}
    </Card>
  );
}
