import { router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import { STAKES } from '../logic/engine';
import { useStore } from '../store/store';
import { colors, fonts, radius, ui } from '../theme';
import type { BetMode } from '../types';
import { Doodle, type IconName } from '../ui/doodles';
import { Avatar, Button, ModalBar, Pill, Screen, Section, Surface, tap } from '../ui/kit';
import { T } from '../ui/Text';
import { useToast } from '../ui/Toast';

const TEMPLATES = [
  'make it to class on time all week',
  'finish the assignment before midnight',
  'skip DoorDash this week',
  'hit 10k steps tomorrow',
  'leave the party before midnight',
  'wake up before 9am all week',
  'hit the gym 4 times this week',
];

const DEADLINES = ['Tonight', 'Tomorrow night', 'Friday night', 'End of the week'];

function Chip({ on, onPress, children }: { on: boolean; onPress: () => void; children: React.ReactNode }) {
  return (
    <Pressable
      onPress={() => {
        tap();
        onPress();
      }}
      style={{
        paddingHorizontal: 14,
        height: 40,
        borderRadius: radius.pill,
        backgroundColor: on ? colors.ink : colors.white,
        borderWidth: ui.outline || 1,
        borderColor: on || ui.outline ? colors.ink : colors.line,
        alignItems: 'center',
        justifyContent: 'center',
        flexDirection: 'row',
        gap: 6,
      }}
    >
      {children}
    </Pressable>
  );
}

function ModeCard({ on, icon, title, body, onPress }: { on: boolean; icon: IconName; title: string; body: string; onPress: () => void }) {
  return (
    <View style={{ width: '48%' }}>
      <Surface
        onPress={() => {
          tap();
          onPress();
        }}
        bg={on ? colors.sunSoft : colors.surface}
        corner={radius.lg}
        offset={on ? 4 : 2}
        style={{ gap: 6, padding: 14, alignItems: 'flex-start' }}
      >
        <Doodle name={icon} size={40} />
        <T variant="h3">{title}</T>
        <T variant="caption" color={colors.ink2}>
          {body}
        </T>
      </Surface>
    </View>
  );
}

export default function NewBet() {
  const { state, dispatch } = useStore();
  const toast = useToast();
  const me = state.members.find((m) => m.id === state.me)!;
  const [text, setText] = useState('');
  const [stakeId, setStakeId] = useState('boba');
  const [mode, setMode] = useState<BetMode>('backed');
  const [deadline, setDeadline] = useState(DEADLINES[0]);
  const [picked, setPicked] = useState<string[] | null>(null);
  const friends = state.members.filter((m) => m.id !== state.me);
  const stake = STAKES.find((s) => s.id === stakeId)!;
  const valid = text.trim().length >= 4;

  function create() {
    dispatch({ t: 'createBet', text, stake, closesLabel: deadline.toLowerCase(), mode, audience: picked && picked.length > 0 ? picked : undefined });
    tap('success');
    toast('Pledge is live. Your friends will pick sides');
    router.back();
  }

  return (
    <Screen modal bottomPad={40}>
      <ModalBar title="New pledge" onClose={() => router.back()} />

      <T variant="small" color={colors.ink2}>
        You can only pledge for yourself. Your crew backs you, or bets you can't.
      </T>

      <Surface corner={radius.lg} offset={4} style={{ gap: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Avatar m={me} size={36} />
          <T variant="h2" color={colors.flame}>
            I will
          </T>
        </View>
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder="hit the gym 4 times this week"
          placeholderTextColor={colors.ink3}
          multiline
          maxLength={90}
          style={{
            minHeight: 64,
            fontFamily: fonts.semibold,
            fontSize: 20,
            lineHeight: 28,
            color: colors.ink,
            textAlignVertical: 'top',
            padding: 0,
            outlineStyle: 'none',
          } as object}
        />
      </Surface>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ paddingHorizontal: 20, gap: 8 }}>
        {TEMPLATES.map((t) => (
          <Chip key={t} on={text === t} onPress={() => setText(t)}>
            <T variant="small" weight="semibold" color={text === t ? colors.white : colors.ink2}>
              {t}
            </T>
          </Chip>
        ))}
      </ScrollView>

      <Section title="How do friends play?">
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <ModeCard on={mode === 'backed'} icon="heart" title="Backed" body="Friends back you. If you fail you owe them. If you keep it, nobody owes." onPress={() => setMode('backed')} />
          <ModeCard on={mode === 'versus'} icon="megaphone" title="Prove me wrong" body="Friends can doubt you. Whoever is wrong owes the winners." onPress={() => setMode('versus')} />
        </View>
      </Section>

      <Section title={mode === 'backed' ? 'What do you owe if you fail?' : "What's on the line?"}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {STAKES.map((s) => (
            <Chip key={s.id} on={s.id === stakeId} onPress={() => setStakeId(s.id)}>
              <View style={{ width: 28, height: 28, borderRadius: 14, marginLeft: -6, alignItems: 'center', justifyContent: 'center', backgroundColor: s.id === stakeId ? colors.white : 'transparent' }}>
                <Doodle name={s.icon} size={24} />
              </View>
              <T variant="small" weight="bold" color={s.id === stakeId ? colors.white : colors.ink}>
                {s.label}
              </T>
            </Chip>
          ))}
        </View>
        <T variant="caption" color={colors.ink3}>
          {mode === 'backed' ? 'You owe each friend who backed you one. Keep it and it costs nobody anything. ' : "If you lose, you owe each friend who doubted you one. If you win, they owe you. "}No money changes hands in the app.
        </T>
      </Section>

      <Section title="Who can weigh in?">
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          <Chip on={picked === null} onPress={() => setPicked(null)}>
            <T variant="small" weight="bold" color={picked === null ? colors.white : colors.ink}>
              Whole crew
            </T>
          </Chip>
          <Chip on={picked !== null} onPress={() => setPicked(picked ?? friends.slice(0, 1).map((f) => f.id))}>
            <T variant="small" weight="bold" color={picked !== null ? colors.white : colors.ink}>
              Pick friends
            </T>
          </Chip>
        </View>
        {picked !== null ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {friends.map((f) => {
              const on = picked.includes(f.id);
              return (
                <Chip key={f.id} on={on} onPress={() => setPicked(on ? picked.filter((x) => x !== f.id) : [...picked, f.id])}>
                  <Avatar m={f} size={24} />
                  <T variant="small" weight="bold" color={on ? colors.white : colors.ink}>
                    {f.name}
                  </T>
                </Chip>
              );
            })}
          </View>
        ) : null}
        <T variant="caption" color={colors.ink3}>
          {picked === null ? 'Everyone in the crew can back you and settle it.' : 'Only the friends you pick can back you and settle it. Everyone else just sees it.'}
        </T>
      </Section>

      <Section title="Closes">
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {DEADLINES.map((d) => (
            <Chip key={d} on={d === deadline} onPress={() => setDeadline(d)}>
              <T variant="small" weight="bold" color={d === deadline ? colors.white : colors.ink}>
                {d}
              </T>
            </Chip>
          ))}
        </View>
      </Section>

      <View style={{ gap: 10 }}>
        <Pill label="You're locked in on “I will”" icon="lock-closed" bg={colors.violetSoft} fg={colors.violet} />
        <Button label="Put it out there" icon="megaphone-outline" size="lg" full disabled={!valid} onPress={create} />
      </View>
    </Screen>
  );
}
