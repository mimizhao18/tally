import { router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { nowMs, uid } from '../logic/engine';
import { useStore } from '../store/store';
import { colors, fonts, radius, ui } from '../theme';
import { DROP_ICONS, Doodle, type IconName } from '../ui/doodles';
import { Button, ModalBar, Screen, Section, tap } from '../ui/kit';
import { T } from '../ui/Text';
import { useToast } from '../ui/Toast';

const ICONS = DROP_ICONS;

function nextAt(now: number, hour: number, daysAhead: number) {
  const d = new Date(now);
  d.setDate(d.getDate() + daysAhead);
  d.setHours(hour, 0, 0, 0);
  return d.getTime();
}

export default function NewDrop() {
  const { state, dispatch, mode } = useStore();
  const toast = useToast();
  const now = nowMs(state);
  const [title, setTitle] = useState('');
  const [icon, setIcon] = useState<IconName>(ICONS[0]);
  const [when, setWhen] = useState<'manual' | 'hour' | 'tomorrow' | 'weekend'>('tomorrow');

  const options = {
    manual: { label: "When I say so", at: null as number | null, text: 'Manual reveal' },
    hour: { label: 'In 1 hour', at: now + 3600000, text: 'In 1 hour' },
    tomorrow: { label: 'Tomorrow, 10am', at: nextAt(now, 10, 1), text: 'Tomorrow, 10am' },
    weekend: { label: 'Sunday, 10am', at: nextAt(now, 10, (7 - new Date(now).getDay()) % 7 || 7), text: 'Sunday, 10am' },
  } as const;

  function create() {
    const o = options[when];
    const id = uid();
    dispatch({ t: 'createDrop', id, title, icon, revealAt: o.at, revealLabel: o.text });
    tap('success');
    toast('Drop started. Photos stay locked until the reveal');
    if (mode === 'live') router.back();
    else router.replace({ pathname: '/drop/[id]', params: { id } });
  }

  return (
    <Screen modal bottomPad={40}>
      <ModalBar title="New drop" onClose={() => router.back()} />
      <T variant="body" color={colors.ink2}>
        Everyone adds photos. Nobody sees any of them until the reveal. Then it all lands as one collage.
      </T>

      <Section title="Name it">
        <TextInput
          value={title}
          onChangeText={setTitle}
          placeholder="Taco Tuesday, Tahoe trip..."
          placeholderTextColor={colors.ink3}
          style={{
            backgroundColor: colors.white,
            borderRadius: radius.md,
            paddingHorizontal: 16,
            height: 54,
            fontFamily: fonts.semibold,
            fontSize: 16,
            color: colors.ink,
            borderWidth: ui.outline || 1,
            borderColor: ui.outline ? colors.ink : colors.line,
          }}
        />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {ICONS.map((e) => (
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

      <Section title="Reveal">
        <View style={{ gap: 8 }}>
          {(Object.keys(options) as (keyof typeof options)[]).map((k) => {
            const on = when === k;
            return (
              <Pressable
                key={k}
                onPress={() => {
                  tap();
                  setWhen(k);
                }}
                style={{
                  height: 54,
                  borderRadius: radius.md,
                  paddingHorizontal: 16,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  backgroundColor: on ? colors.ink : colors.white,
                  borderWidth: ui.outline || 1,
                  borderColor: on || ui.outline ? colors.ink : colors.line,
                }}
              >
                <T variant="h3" color={on ? colors.white : colors.ink}>
                  {options[k].label}
                </T>
                {on ? <T color={colors.lime}>✓</T> : null}
              </Pressable>
            );
          })}
        </View>
      </Section>

      <Button label="Start the drop" icon="lock-closed" size="lg" full disabled={title.trim().length < 2} onPress={create} />
      <T variant="caption" color={colors.ink3} align="center">
        The whole crew is added automatically.
      </T>
    </Screen>
  );
}
