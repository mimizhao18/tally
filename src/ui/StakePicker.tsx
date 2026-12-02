import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { STAKES, customStake } from '../logic/engine';
import { colors, fonts, radius, ui } from '../theme';
import type { Stake } from '../types';
import { Doodle } from './doodles';
import { Surface, tap } from './kit';
import { T } from './Text';

const GROUPS: { title: string; ids: string[] }[] = [
  { title: 'Treats', ids: ['boba', 'coffee', 'dinner', 'pizza', 'snacks', 'dessert'] },
  { title: 'Favors', ids: ['playlist', 'dishes', 'clean', 'plants', 'dd', 'bags', 'game'] },
  { title: 'Dares', ids: ['post', 'selfie', 'costume', 'karaoke', 'pushups', 'dare', 'nophone', 'compliments'] },
];

function Chip({ on, onPress, children }: { on: boolean; onPress: () => void; children: React.ReactNode }) {
  return (
    <Pressable
      onPress={() => {
        tap();
        onPress();
      }}
      style={{
        paddingHorizontal: 10,
        height: 34,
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

/**
 * One tidy row that opens into grouped choices, so a long list of treats, favors and dares
 * does not take over the screen. "Your own" lets people type whatever they like.
 */
export function StakePicker({ value, onChange }: { value: Stake; onChange: (s: Stake) => void }) {
  const [open, setOpen] = useState(false);
  const isCustom = value.id.startsWith('custom-');
  const [customOn, setCustomOn] = useState(isCustom);
  const [text, setText] = useState(isCustom ? value.label : '');

  return (
    <View style={{ gap: 10 }}>
      <Surface onPress={() => setOpen((o) => !o)} corner={radius.md} offset={3} style={{ paddingVertical: 10, paddingHorizontal: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Doodle name={value.icon} size={30} />
          <T variant="h3" style={{ flex: 1 }} numberOfLines={1}>
            {value.label}
          </T>
          <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={20} color={colors.ink2} />
        </View>
      </Surface>

      {open ? (
        <View style={{ gap: 12 }}>
          {GROUPS.map((g) => (
            <View key={g.title} style={{ gap: 6 }}>
              <T variant="label" color={colors.ink2}>
                {g.title}
              </T>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                {g.ids.map((id) => {
                  const s = STAKES.find((x) => x.id === id)!;
                  const on = !customOn && value.id === s.id;
                  return (
                    <Chip
                      key={s.id}
                      on={on}
                      onPress={() => {
                        setCustomOn(false);
                        onChange(s);
                        setOpen(false);
                      }}
                    >
                      <Doodle name={s.icon} size={20} />
                      <T variant="small" weight="bold" color={on ? colors.white : colors.ink}>
                        {s.label}
                      </T>
                    </Chip>
                  );
                })}
              </View>
            </View>
          ))}
          <View style={{ gap: 6 }}>
            <T variant="label" color={colors.ink2}>
              Your own
            </T>
            <View style={{ flexDirection: 'row' }}>
              <Chip
                on={customOn}
                onPress={() => {
                  setCustomOn(true);
                  if (text.trim().length >= 2) onChange(customStake(text));
                }}
              >
                <Ionicons name="create-outline" size={16} color={customOn ? colors.white : colors.ink} />
                <T variant="small" weight="bold" color={customOn ? colors.white : colors.ink}>
                  Other
                </T>
              </Chip>
            </View>
            {customOn ? (
              <TextInput
                value={text}
                onChangeText={(t) => {
                  setText(t);
                  if (t.trim().length >= 2) onChange(customStake(t));
                }}
                placeholder="Say it: buy lunch, wear the banana suit"
                placeholderTextColor={colors.ink3}
                maxLength={28}
                autoFocus
                style={
                  {
                    height: 46,
                    borderRadius: radius.md,
                    backgroundColor: colors.white,
                    paddingHorizontal: 14,
                    fontFamily: fonts.semibold,
                    fontSize: 15,
                    color: colors.ink,
                    borderWidth: ui.outline || 1,
                    borderColor: ui.outline ? colors.ink : colors.line,
                    outlineStyle: 'none',
                  } as object
                }
              />
            ) : null}
          </View>
        </View>
      ) : null}
    </View>
  );
}
