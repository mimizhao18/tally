import { router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { STAKES, uid } from '../logic/engine';
import { useStore } from '../store/store';
import { colors, fonts, radius, ui } from '../theme';
import type { Cadence, GoalKind } from '../types';
import { GOAL_ICONS, Doodle, type IconName } from '../ui/doodles';
import { Button, ModalBar, Screen, Section, Segmented, Surface, tap } from '../ui/kit';
import { T } from '../ui/Text';
import { useConfetti } from '../ui/Confetti';
import { useToast } from '../ui/Toast';

const NAMES: Record<GoalKind, Record<Cadence, string[]>> = {
  group: {
    daily: ['Study 1 hour', 'Lights out by 1am', 'Walk 8k steps', 'No phone at dinner'],
    weekly: ['Family dinner', 'Long run together', 'Clean the apartment', 'Game night'],
  },
  personal: {
    daily: ['Daily personal', 'Self care', 'Glow up'],
    weekly: ['Weekly personal', 'Life admin', 'Sunday reset'],
  },
};

const OWN: Record<Cadence, string[]> = {
  daily: ['Gym', 'Read 20 pages', 'Practice guitar', 'Drink 2L of water'],
  weekly: ['Meal prep on Sunday', 'Call home', 'Do laundry', 'Go on a hike'],
};

const field = {
  backgroundColor: colors.white,
  borderRadius: radius.md,
  paddingHorizontal: 16,
  height: 54,
  fontFamily: fonts.semibold,
  fontSize: 16,
  color: colors.ink,
  borderWidth: ui.outline || 1,
  borderColor: ui.outline ? colors.ink : colors.line,
  outlineStyle: 'none',
} as object;

function Chip({ on, onPress, children }: { on: boolean; onPress: () => void; children: React.ReactNode }) {
  return (
    <Pressable
      onPress={() => {
        tap();
        onPress();
      }}
      style={{
        paddingHorizontal: 14,
        height: 38,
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

function KindCard({ on, icon, title, body, onPress }: { on: boolean; icon: IconName; title: string; body: string; onPress: () => void }) {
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
        <Doodle name={icon} size={44} />
        <T variant="h3">{title}</T>
        <T variant="caption" color={colors.ink2}>
          {body}
        </T>
      </Surface>
    </View>
  );
}

export default function NewGoal() {
  const { dispatch } = useStore();
  const toast = useToast();
  const confetti = useConfetti();
  const [kind, setKind] = useState<GoalKind>('group');
  const [cadence, setCadence] = useState<Cadence>('daily');
  const [title, setTitle] = useState('');
  const [myTask, setMyTask] = useState('');
  const [icon, setIcon] = useState<IconName>('books');
  const [stakeId, setStakeId] = useState('boba');
  const personal = kind === 'personal';
  const valid = title.trim().length >= 3 && (!personal || myTask.trim().length >= 2);

  function create() {
    const stake = STAKES.find((s) => s.id === stakeId)!;
    dispatch({ t: 'createGoal', id: uid(), title, icon, kind, cadence, stake, myTask: personal ? myTask : undefined });
    tap('success');
    confetti();
    toast(personal ? 'Streak started. Friends can join with their own goal' : 'Streak started. Everyone has to show up');
    router.back();
  }

  return (
    <Screen modal bottomPad={40}>
      <ModalBar title="New streak" onClose={() => router.back()} />

      <Section title="Who does it?">
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <KindCard on={!personal} icon="books" title="Group goal" body="Everyone does the same thing. Like studying together." onPress={() => setKind('group')} />
          <KindCard on={personal} icon="sun" title="Personal goals" body="Everyone picks their own. One shared streak." onPress={() => setKind('personal')} />
        </View>
      </Section>

      <Section title="How often?">
        <Segmented
          value={cadence}
          onChange={setCadence}
          options={[
            { key: 'daily', label: 'Every day' },
            { key: 'weekly', label: 'Every week' },
          ]}
        />
        <T variant="caption" color={colors.ink3}>
          {cadence === 'daily' ? 'Closes at midnight. One miss and the streak is at risk.' : 'Closes Sunday night. Get it done any day that week.'}
        </T>
      </Section>

      <Section title={personal ? 'Name the streak' : "What's the goal?"}>
        <TextInput value={title} onChangeText={setTitle} placeholder={personal ? 'Daily personal' : 'Study 1 hour'} placeholderTextColor={colors.ink3} maxLength={32} style={field} />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {NAMES[kind][cadence].map((n) => (
            <Chip key={n} on={title === n} onPress={() => setTitle(n)}>
              <T variant="small" weight="semibold" color={title === n ? colors.white : colors.ink2}>
                {n}
              </T>
            </Chip>
          ))}
        </View>
      </Section>

      {personal ? (
        <Section title="Your own goal">
          <TextInput value={myTask} onChangeText={setMyTask} placeholder={OWN[cadence][0]} placeholderTextColor={colors.ink3} maxLength={60} style={field} />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {OWN[cadence].map((n) => (
              <Chip key={n} on={myTask === n} onPress={() => setMyTask(n)}>
                <T variant="small" weight="semibold" color={myTask === n ? colors.white : colors.ink2}>
                  {n}
                </T>
              </Chip>
            ))}
          </View>
          <T variant="caption" color={colors.ink3}>
            Each friend sets their own when they open the streak. It only counts once everyone who joined has done theirs.
          </T>
        </Section>
      ) : null}

      <Section title="Pick a sticker">
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {GOAL_ICONS.map((e) => (
            <Pressable
              key={e}
              onPress={() => {
                tap();
                setIcon(e);
              }}
              style={{
                width: 54,
                height: 54,
                borderRadius: 27,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: e === icon ? colors.lime : colors.white,
                borderWidth: ui.outline || 1,
                borderColor: ui.outline ? colors.ink : e === icon ? colors.lime : colors.line,
              }}
            >
              <Doodle name={e} size={34} />
            </Pressable>
          ))}
        </View>
      </Section>

      <Section title="If it breaks, everyone who missed owes">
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
          Starts with 1 freeze. IOUs only, no money moves in the app.
        </T>
      </Section>

      <Button label="Start the streak" icon="flame" size="lg" full disabled={!valid} onPress={create} />
    </Screen>
  );
}
