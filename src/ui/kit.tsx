import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import React from 'react';
import { Animated, Pressable, RefreshControl, ScrollView, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { useStore } from '../store/store';
import type { Member } from '../types';
import { MAX_W, colors, radius, shade, shadow, ui } from '../theme';
import { Critter, Mascot, MascotKind, Mood, PaperBg } from './art';
import { Doodle, type IconName as DoodleName } from './doodles';
import { T } from './Text';

export type IconName = React.ComponentProps<typeof Ionicons>['name'];

export function tap(kind: 'light' | 'medium' | 'success' = 'light') {
  try {
    if (kind === 'success') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    else Haptics.impactAsync(kind === 'light' ? Haptics.ImpactFeedbackStyle.Light : Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
  } catch {
    // Haptics are best-effort (web has none).
  }
}

/* -------------------------------- Surface -------------------------------- */

const OUTER_KEYS = new Set([
  'width', 'minWidth', 'maxWidth', 'height', 'minHeight', 'maxHeight', 'flex', 'flexGrow', 'flexShrink', 'flexBasis',
  'margin', 'marginTop', 'marginBottom', 'marginLeft', 'marginRight', 'marginHorizontal', 'marginVertical',
  'alignSelf', 'position', 'top', 'left', 'right', 'bottom', 'zIndex',
]);

function split(style: StyleProp<ViewStyle>) {
  const flat = (StyleSheet.flatten(style) ?? {}) as Record<string, unknown>;
  const outer: Record<string, unknown> = {};
  const inner: Record<string, unknown> = {};
  for (const k of Object.keys(flat)) (OUTER_KEYS.has(k) ? outer : inner)[k] = flat[k];
  return { outer: outer as ViewStyle, inner: inner as ViewStyle };
}

/**
 * The one container everything is built from.
 * Pop: plum outline plus a hard offset shadow that the card "presses into" when tapped.
 * Cozy: soft paper card with a gentle shadow.
 */
export function Surface({
  children,
  style,
  onPress,
  bg = colors.surface,
  offset,
  corner = radius.lg,
  border,
}: {
  children?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
  bg?: string;
  offset?: number;
  corner?: number;
  border?: string;
}) {
  const { outer, inner } = split(style);
  const off = ui.hard > 0 ? (offset ?? ui.hard) : 0;
  const draw = (pressed: boolean) => (
    <View style={[{ paddingRight: off, paddingBottom: off }, outer]}>
      {off > 0 ? <View style={{ position: 'absolute', left: off, top: off, right: 0, bottom: 0, borderRadius: corner, backgroundColor: colors.ink }} /> : null}
      <View
        style={[
          {
            backgroundColor: bg,
            borderRadius: corner,
            padding: 16,
            borderWidth: ui.outline > 0 ? ui.outline : StyleSheet.hairlineWidth,
            borderColor: ui.outline > 0 ? colors.ink : (border ?? colors.line),
          },
          ui.outline > 0 ? null : (shadow.card as ViewStyle),
          inner,
          pressed && off > 0 ? { transform: [{ translateX: off }, { translateY: off }] } : null,
          pressed && off === 0 ? { transform: [{ scale: 0.985 }] } : null,
        ]}
      >
        {children}
      </View>
    </View>
  );
  if (!onPress) return draw(false);
  return (
    <Pressable
      onPress={() => {
        tap();
        onPress();
      }}
    >
      {({ pressed }) => draw(pressed)}
    </Pressable>
  );
}

export function Card({
  children,
  style,
  onPress,
  tone = 'light',
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
  tone?: 'light' | 'dark' | 'plain';
}) {
  return (
    <Surface onPress={onPress} style={style} bg={tone === 'dark' ? colors.night : colors.surface} border={tone === 'dark' ? colors.night : undefined}>
      {children}
    </Surface>
  );
}

/* --------------------------------- Screen -------------------------------- */

export function Screen({
  children,
  bottomPad = 130,
  modal = false,
  bg = colors.bg,
}: {
  children: React.ReactNode;
  bottomPad?: number;
  modal?: boolean;
  bg?: string;
}) {
  const insets = useSafeAreaInsets();
  const { mode, refresh, phase } = useStore();
  const [refreshing, setRefreshing] = React.useState(false);
  const pull = mode === 'live' && phase === 'ready' && !modal;
  return (
    <View style={{ flex: 1, backgroundColor: bg, alignItems: 'center' }}>
      <PaperBg />
      <ScrollView
        refreshControl={
          pull ? (
            <RefreshControl
              refreshing={refreshing}
              tintColor={colors.flame}
              onRefresh={() => {
                setRefreshing(true);
                refresh(true).finally(() => setRefreshing(false));
              }}
            />
          ) : undefined
        }
        style={{ flex: 1, width: '100%', maxWidth: MAX_W }}
        contentContainerStyle={{
          paddingTop: modal ? 20 : insets.top + 14,
          paddingBottom: bottomPad + (modal ? insets.bottom : 0),
          paddingHorizontal: 20,
          gap: 20,
        }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
      >
        {children}
      </ScrollView>
    </View>
  );
}

export function Header({ title, kicker, kickerIcon, right }: { title: string; kicker?: string; kickerIcon?: DoodleName; right?: React.ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
      <View style={{ flex: 1, gap: 2 }}>
        {kicker ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            {kickerIcon ? <Doodle name={kickerIcon} size={22} /> : null}
            <T variant="label" color={colors.ink3}>
              {kicker}
            </T>
          </View>
        ) : null}
        <T variant="title">{title}</T>
      </View>
      {right}
    </View>
  );
}

/** Content eases up into place when it first appears. Springs are kept for entrances, not every tap. */
export function Rise({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) {
  const v = React.useRef(new Animated.Value(0)).current;
  React.useEffect(() => {
    Animated.spring(v, { toValue: 1, delay, friction: 8, tension: 70, useNativeDriver: true }).start();
  }, [v, delay]);
  return (
    <Animated.View style={{ opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }] }}>
      {children}
    </Animated.View>
  );
}

export function Section({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) {
  const pop = ui.name === 'pop';
  return (
    <Rise>
      <View style={{ gap: 12 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          {/* A marker swipe behind the title, like a highlighter on a paper note. */}
          <View style={{ alignSelf: 'flex-start' }}>
            {pop ? <View style={{ position: 'absolute', left: -4, right: -6, bottom: 3, height: 10, backgroundColor: '#FFCF33', borderRadius: 5, transform: [{ rotate: '-1.2deg' }] }} /> : null}
            <T variant="h2">{title}</T>
          </View>
          {action}
        </View>
        {children}
      </View>
    </Rise>
  );
}

/* --------------------------------- Button -------------------------------- */

type BtnVariant = 'ink' | 'lime' | 'soft' | 'ghost' | 'white' | 'danger';

function btnColors(v: BtnVariant): { bg: string; fg: string } {
  const pop = ui.name === 'pop';
  switch (v) {
    case 'ink':
      return pop ? { bg: colors.violet, fg: colors.white } : { bg: colors.ink, fg: colors.surface };
    case 'lime':
      return { bg: colors.lime, fg: colors.limeInk };
    case 'soft':
      return { bg: colors.soft, fg: colors.ink };
    case 'ghost':
      return { bg: pop ? colors.surface : 'transparent', fg: colors.ink2 };
    case 'white':
      return { bg: colors.white, fg: colors.ink };
    case 'danger':
      return { bg: colors.roseSoft, fg: pop ? colors.ink : colors.rose };
  }
}

export function Button({
  label,
  onPress,
  variant = 'ink',
  icon,
  size = 'md',
  disabled,
  full,
  style,
}: {
  label: string;
  onPress?: () => void;
  variant?: BtnVariant;
  icon?: IconName;
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
  full?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const c = btnColors(variant);
  const h = size === 'lg' ? 58 : size === 'sm' ? 38 : 48;
  const pop = ui.name === 'pop';
  const off = pop ? (size === 'sm' ? 2.5 : 3.5) : 0;
  const lip = pop ? 0 : size === 'sm' ? 3 : ui.lip;
  const { outer, inner } = split(style);
  const flatten = (pressed: boolean): ViewStyle => ({
    height: h,
    paddingHorizontal: size === 'sm' ? 14 : 22,
    borderRadius: radius.pill,
    backgroundColor: c.bg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    ...(pop
      ? { borderWidth: 2.5, borderColor: colors.ink, transform: pressed ? [{ translateX: off }, { translateY: off }] : [] }
      : {
          borderWidth: variant === 'ghost' ? 1.5 : 0,
          borderColor: colors.line,
          borderBottomWidth: variant === 'ghost' ? 1.5 : lip,
          borderBottomColor: variant === 'ghost' ? colors.line : shade(c.bg, -0.2),
          transform: pressed ? [{ translateY: lip - 1 }] : [],
          marginBottom: pressed ? lip - 1 : 0,
        }),
    ...inner,
  });
  return (
    <Pressable
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      onPress={() => {
        tap();
        onPress?.();
      }}
      style={[{ alignSelf: full ? 'stretch' : undefined, opacity: disabled ? 0.45 : 1 }, outer]}
    >
      {({ pressed }) => (
        <View style={{ paddingRight: off, paddingBottom: off }}>
          {pop ? <View style={{ position: 'absolute', left: off, top: off, right: 0, bottom: 0, borderRadius: radius.pill, backgroundColor: colors.ink }} /> : null}
          <View style={flatten(pressed)}>
            {icon ? <Ionicons name={icon} size={size === 'sm' ? 15 : 19} color={c.fg} /> : null}
            <T variant={size === 'sm' ? 'small' : 'h3'} color={c.fg} weight="bold">
              {label}
            </T>
          </View>
        </View>
      )}
    </Pressable>
  );
}

/* ------------------------------ Avatar, Pill ----------------------------- */

export function Avatar({ m, size = 36, ring }: { m: Member; size?: number; ring?: string }) {
  return <Critter m={m} size={size} ring={ring} />;
}

export function AvatarStack({ members, size = 28, max = 4 }: { members: Member[]; size?: number; max?: number }) {
  const shown = members.slice(0, max);
  const extra = members.length - shown.length;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      {shown.map((m, i) => (
        <View key={m.id} style={{ marginLeft: i === 0 ? 0 : -size * 0.28 }}>
          <Avatar m={m} size={size} ring={colors.surface} />
        </View>
      ))}
      {extra > 0 ? (
        <T variant="caption" color={colors.ink2} style={{ marginLeft: 6 }}>
          +{extra}
        </T>
      ) : null}
    </View>
  );
}

export function Pill({
  label,
  icon,
  doodle,
  bg = colors.soft,
  fg = colors.ink2,
  style,
}: {
  label: string;
  icon?: IconName;
  doodle?: DoodleName;
  bg?: string;
  fg?: string;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View
      style={[
        {
          flexDirection: 'row',
          alignItems: 'center',
          gap: 5,
          backgroundColor: bg,
          paddingHorizontal: 10,
          paddingVertical: 5,
          borderRadius: radius.pill,
          alignSelf: 'flex-start',
          borderWidth: ui.outline > 0 ? 2 : 0,
          borderColor: colors.ink,
        },
        style,
      ]}
    >
      {doodle ? <Doodle name={doodle} size={18} style={{ marginLeft: -3 }} /> : icon ? <Ionicons name={icon} size={12} color={fg} /> : null}
      <T variant="caption" color={fg} weight="bold">
        {label}
      </T>
    </View>
  );
}

export function Segmented<K extends string>({
  options,
  value,
  onChange,
}: {
  options: { key: K; label: string; badge?: number }[];
  value: K;
  onChange: (k: K) => void;
}) {
  const pop = ui.name === 'pop';
  return (
    <View
      style={{
        flexDirection: 'row',
        backgroundColor: pop ? colors.surface : colors.soft,
        borderRadius: radius.pill,
        padding: 4,
        borderWidth: pop ? 2.5 : 0,
        borderColor: colors.ink,
      }}
    >
      {options.map((o) => {
        const on = o.key === value;
        return (
          <Pressable
            key={o.key}
            onPress={() => {
              tap();
              onChange(o.key);
            }}
            style={{
              flex: 1,
              paddingVertical: 9,
              borderRadius: radius.pill,
              backgroundColor: on ? (pop ? colors.flame2 : colors.surface) : 'transparent',
              borderWidth: pop && on ? 2 : 0,
              borderColor: colors.ink,
              alignItems: 'center',
              flexDirection: 'row',
              justifyContent: 'center',
              gap: 6,
              ...(on && !pop ? (shadow.card as ViewStyle) : {}),
            }}
          >
            <T variant="small" color={on ? colors.ink : colors.ink2} weight="bold">
              {o.label}
            </T>
            {o.badge ? (
              <View style={{ backgroundColor: on ? colors.ink : colors.ink3, borderRadius: 9, minWidth: 18, height: 18, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5 }}>
                <T variant="caption" color={colors.white} weight="xbold" style={{ fontSize: 10.5 }}>
                  {o.badge}
                </T>
              </View>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}

/** A chunky plus with an ink outline, so it reads at a glance on any fill. */
function PlusGlyph({ size, fill, ink }: { size: number; fill: string; ink: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M9.5 3.5h5v6h6v5h-6v6h-5v-6h-6v-5h6z" fill={fill} stroke={ink} strokeWidth={2.2} strokeLinejoin="round" />
    </Svg>
  );
}

export function IconButton({ icon, onPress, dark, label }: { icon: IconName; onPress: () => void; dark?: boolean; label?: string }) {
  const pop = ui.name === 'pop';
  const bg = dark ? (pop ? colors.flame : colors.ink) : colors.surface;
  const fg = dark && !pop ? colors.white : colors.ink;
  const SIZE = 50;
  return (
    <Pressable onPress={() => { tap(); onPress(); }} accessibilityRole="button" accessibilityLabel={label ?? (icon === 'add' ? 'Add' : String(icon))} hitSlop={6}>
      {({ pressed }) => (
        <View style={{ width: SIZE + 4, height: SIZE + 4 }}>
          {pop ? <View style={{ position: 'absolute', left: 4, top: 4, width: SIZE, height: SIZE, borderRadius: SIZE / 2, backgroundColor: colors.ink }} /> : null}
          <View
            style={[
              {
                width: SIZE,
                height: SIZE,
                borderRadius: SIZE / 2,
                backgroundColor: bg,
                alignItems: 'center',
                justifyContent: 'center',
                borderWidth: pop ? 2.5 : 0,
                borderColor: colors.ink,
              },
              pop ? null : (shadow.card as ViewStyle),
              pressed && pop ? { transform: [{ translateX: 4 }, { translateY: 4 }] } : pressed ? { transform: [{ scale: 0.95 }] } : null,
            ]}
          >
            {icon === 'add' && pop ? <PlusGlyph size={30} fill={colors.white} ink={colors.ink} /> : <Ionicons name={icon} size={24} color={fg} />}
          </View>
        </View>
      )}
    </Pressable>
  );
}

export function ModalBar({ title, onClose }: { title: string; onClose: () => void }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      <T variant="h2">{title}</T>
      <Pressable
        onPress={onClose}
        hitSlop={10}
        style={{
          width: 36,
          height: 36,
          borderRadius: 18,
          backgroundColor: ui.name === 'pop' ? colors.surface : colors.soft,
          borderWidth: ui.outline > 0 ? 2.5 : 0,
          borderColor: colors.ink,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Ionicons name="close" size={18} color={colors.ink} />
      </Pressable>
    </View>
  );
}

/** A mascot with something to say. */
export function Bubble({ children, tone = colors.surface, style }: { children: React.ReactNode; tone?: string; style?: StyleProp<ViewStyle> }) {
  const pop = ui.outline > 0;
  return (
    <View style={[{ justifyContent: 'center' }, style]}>
      {pop ? (
        <Surface bg={tone} corner={radius.md} offset={3} style={{ paddingHorizontal: 14, paddingVertical: 11 }}>
          {children}
        </Surface>
      ) : (
        <View style={{ backgroundColor: tone, borderRadius: radius.md, paddingHorizontal: 14, paddingVertical: 10, ...(shadow.card as ViewStyle) }}>{children}</View>
      )}
      {/* One triangle drawn as a single shape. Its open right edge sits on the box's outline so the two read as one piece. */}
      <View pointerEvents="none" style={{ position: 'absolute', left: -13, top: '50%', marginTop: pop ? -13.5 : -12 }}>
        <Svg width={16} height={24} viewBox="0 0 16 24">
          <Path
            d="M16 3 L3.5 12 L16 21"
            fill={tone}
            stroke={pop ? colors.ink : 'none'}
            strokeWidth={2.5}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        </Svg>
      </View>
    </View>
  );
}

export function Empty({ doodle, title, body, mascot, mood = 'sleepy' }: { doodle?: DoodleName; title: string; body: string; mascot?: MascotKind; mood?: Mood }) {
  return (
    <View style={{ alignItems: 'center', paddingVertical: 24, gap: 6 }}>
      {mascot ? <Mascot kind={mascot} mood={mood} size={84} /> : doodle ? <Doodle name={doodle} size={60} /> : null}
      <T variant="h3" style={{ marginTop: 4 }}>
        {title}
      </T>
      <T variant="small" color={colors.ink3} align="center">
        {body}
      </T>
    </View>
  );
}
