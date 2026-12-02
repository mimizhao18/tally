import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { colors, radius, ui } from '../theme';
import { tap } from './kit';
import { T } from './Text';

const DOW = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const MINUTES = [0, 15, 30, 45, 59];

function Pill({ on, onPress, children }: { on: boolean; onPress: () => void; children: React.ReactNode }) {
  return (
    <Pressable
      onPress={() => {
        tap();
        onPress();
      }}
      style={{
        minWidth: 44,
        height: 34,
        paddingHorizontal: 10,
        borderRadius: radius.pill,
        backgroundColor: on ? colors.ink : colors.white,
        borderWidth: ui.outline || 1,
        borderColor: on || ui.outline ? colors.ink : colors.line,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {children}
    </Pressable>
  );
}

function Step({ icon, onPress, disabled }: { icon: 'chevron-back' | 'chevron-forward' | 'remove' | 'add'; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable
      disabled={disabled}
      hitSlop={6}
      onPress={() => {
        tap();
        onPress();
      }}
      style={{ width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.white, borderWidth: ui.outline || 1, borderColor: ui.outline ? colors.ink : colors.line, opacity: disabled ? 0.35 : 1 }}
    >
      <Ionicons name={icon} size={18} color={colors.ink} />
    </Pressable>
  );
}

/**
 * A small month calendar plus a time row. Works the same on every platform, and keeps the picker
 * inside the app's own look. `min` is "now"; dates run from today up to `maxDays` ahead.
 */
export function DateTimePick({ value, onChange, min, maxDays = 31 }: { value: number; onChange: (ms: number) => void; min: number; maxDays?: number }) {
  const v = new Date(value);
  const [view, setView] = useState(() => new Date(v.getFullYear(), v.getMonth(), 1));

  const today = new Date(min);
  today.setHours(0, 0, 0, 0);
  const last = new Date(today);
  last.setDate(last.getDate() + maxDays);

  const lead = new Date(view.getFullYear(), view.getMonth(), 1).getDay();
  const dim = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate();
  const cells: (number | null)[] = [...Array(lead).fill(null), ...Array.from({ length: dim }, (_, i) => i + 1)];
  while (cells.length % 7 !== 0) cells.push(null);

  const canPrev = view.getFullYear() * 12 + view.getMonth() > today.getFullYear() * 12 + today.getMonth();
  const canNext = view.getFullYear() * 12 + view.getMonth() < last.getFullYear() * 12 + last.getMonth();

  const setTime = (h24: number, m: number) => {
    const n = new Date(value);
    n.setHours(h24, m, 0, 0);
    onChange(n.getTime());
  };
  const pickDay = (d: number) => {
    const n = new Date(value);
    n.setFullYear(view.getFullYear(), view.getMonth(), d);
    onChange(n.getTime());
  };

  const h12 = v.getHours() % 12 || 12;
  const pm = v.getHours() >= 12;

  return (
    <View style={{ gap: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Step icon="chevron-back" disabled={!canPrev} onPress={() => setView(new Date(view.getFullYear(), view.getMonth() - 1, 1))} />
        <T variant="h3">
          {MONTHS[view.getMonth()]} {view.getFullYear()}
        </T>
        <Step icon="chevron-forward" disabled={!canNext} onPress={() => setView(new Date(view.getFullYear(), view.getMonth() + 1, 1))} />
      </View>

      <View>
        <View style={{ flexDirection: 'row' }}>
          {DOW.map((d, i) => (
            <View key={i} style={{ width: `${100 / 7}%`, alignItems: 'center', paddingBottom: 4 }}>
              <T variant="caption" weight="bold" color={colors.ink3}>
                {d}
              </T>
            </View>
          ))}
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          {cells.map((d, i) => {
            if (d === null) return <View key={i} style={{ width: `${100 / 7}%`, height: 40 }} />;
            const date = new Date(view.getFullYear(), view.getMonth(), d);
            const off = date < today || date > last;
            const sel = date.getFullYear() === v.getFullYear() && date.getMonth() === v.getMonth() && d === v.getDate();
            const isToday = date.getTime() === today.getTime();
            return (
              <View key={i} style={{ width: `${100 / 7}%`, height: 40, alignItems: 'center', justifyContent: 'center' }}>
                <Pressable
                  disabled={off}
                  onPress={() => {
                    tap();
                    pickDay(d);
                  }}
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: 17,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: sel ? colors.ink : 'transparent',
                    borderWidth: isToday && !sel ? 1.5 : 0,
                    borderColor: colors.ink,
                    opacity: off ? 0.3 : 1,
                  }}
                >
                  <T variant="small" weight="bold" color={sel ? colors.white : colors.ink}>
                    {d}
                  </T>
                </Pressable>
              </View>
            );
          })}
        </View>
      </View>

      <View style={{ height: 1, backgroundColor: colors.line }} />

      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Step icon="remove" onPress={() => setTime((v.getHours() + 23) % 24, v.getMinutes())} />
          <T variant="h2" style={{ minWidth: 30, textAlign: 'center' }}>
            {h12}
          </T>
          <Step icon="add" onPress={() => setTime((v.getHours() + 1) % 24, v.getMinutes())} />
        </View>
        <View style={{ flexDirection: 'row', gap: 6 }}>
          <Pill on={!pm} onPress={() => pm && setTime(v.getHours() - 12, v.getMinutes())}>
            <T variant="small" weight="bold" color={!pm ? colors.white : colors.ink}>
              AM
            </T>
          </Pill>
          <Pill on={pm} onPress={() => !pm && setTime(v.getHours() + 12, v.getMinutes())}>
            <T variant="small" weight="bold" color={pm ? colors.white : colors.ink}>
              PM
            </T>
          </Pill>
        </View>
      </View>
      <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
        {MINUTES.map((m) => (
          <Pill key={m} on={v.getMinutes() === m} onPress={() => setTime(v.getHours(), m)}>
            <T variant="small" weight="bold" color={v.getMinutes() === m ? colors.white : colors.ink}>
              :{String(m).padStart(2, '0')}
            </T>
          </Pill>
        ))}
      </View>
    </View>
  );
}
