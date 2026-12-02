import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, Path, Pattern, Rect } from 'react-native-svg';
import type { Member } from '../types';
import { colors, fonts, shade, ui } from '../theme';
import { T } from './Text';

export type Mood = 'happy' | 'excited' | 'sleepy' | 'sad' | 'wow';
export type MascotKind = 'ember' | 'boba' | 'snap';

/** Outline props. Pop draws a plum outline around everything, Cozy draws none. */
function line(extra = 0) {
  const w = ui.outline > 0 ? 3.4 + extra : 0;
  return { stroke: w ? colors.ink : 'none', strokeWidth: w, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };
}

/* --------------------------------- faces --------------------------------- */

function Face({ cx, cy, w = 24, mood }: { cx: number; cy: number; w?: number; mood: Mood }) {
  const lx = cx - w / 2;
  const rx = cx + w / 2;
  const my = cy + 9;
  const big = mood === 'excited' || mood === 'wow';
  const eye = (x: number) =>
    mood === 'sleepy' ? (
      <Path key={x} d={`M${x - 4.2} ${cy} Q${x} ${cy + 4.8} ${x + 4.2} ${cy}`} stroke={colors.ink} strokeWidth={2.4} strokeLinecap="round" fill="none" />
    ) : (
      <G key={x}>
        <Ellipse cx={x} cy={cy} rx={big ? 4.4 : 3.5} ry={big ? 5.6 : 4.5} fill={colors.ink} />
        <Circle cx={x + 1.2} cy={cy - 1.7} r={big ? 1.8 : 1.25} fill="#FFFFFF" />
      </G>
    );
  const mouth = () => {
    switch (mood) {
      case 'excited':
        return (
          <G>
            <Path d={`M${cx - 6.5} ${my} Q${cx} ${my + 13} ${cx + 6.5} ${my} Z`} fill={colors.ink} stroke={colors.ink} strokeWidth={1.6} strokeLinejoin="round" />
            <Ellipse cx={cx} cy={my + 5.4} rx={3.2} ry={2} fill="#FF8FA3" />
          </G>
        );
      case 'sleepy':
        return <Ellipse cx={cx} cy={my + 1.5} rx={2} ry={2.3} fill={colors.ink} />;
      case 'sad':
        return <Path d={`M${cx - 4.5} ${my + 3.5} Q${cx} ${my - 2.5} ${cx + 4.5} ${my + 3.5}`} stroke={colors.ink} strokeWidth={2.4} strokeLinecap="round" fill="none" />;
      case 'wow':
        return <Ellipse cx={cx} cy={my + 2} rx={3.4} ry={4.4} fill={colors.ink} />;
      default:
        return <Path d={`M${cx - 5.2} ${my} Q${cx} ${my + 7} ${cx + 5.2} ${my}`} stroke={colors.ink} strokeWidth={2.4} strokeLinecap="round" fill="none" />;
    }
  };
  return (
    <G>
      <Ellipse cx={lx - 3.4} cy={cy + 6.8} rx={4.4} ry={2.7} fill="#FF7C93" opacity={0.5} />
      <Ellipse cx={rx + 3.4} cy={cy + 6.8} rx={4.4} ry={2.7} fill="#FF7C93" opacity={0.5} />
      {eye(lx)}
      {eye(rx)}
      {mouth()}
      {mood === 'sad' ? (
        <G>
          <Path d={`M${lx - 4.4} ${cy - 7} L${lx + 3.4} ${cy - 9.6}`} stroke={colors.ink} strokeWidth={2} strokeLinecap="round" />
          <Path d={`M${rx + 4.4} ${cy - 7} L${rx - 3.4} ${cy - 9.6}`} stroke={colors.ink} strokeWidth={2} strokeLinecap="round" />
          <Path d={`M${lx - 2} ${cy + 7} q-2.4 3.8 0 5.4 q2.4 -1.6 0 -5.4z`} fill="#6EC3FF" />
        </G>
      ) : null}
    </G>
  );
}

function Sparkle({ x, y, s = 9, color = '#FFE066' }: { x: number; y: number; s?: number; color?: string }) {
  const k = s / 100;
  return (
    <G transform={`translate(${x - s / 2} ${y - s / 2}) scale(${k})`}>
      <Path d="M50 0 C54 34 66 46 100 50 C66 54 54 66 50 100 C46 66 34 54 0 50 C34 46 46 34 50 0 Z" fill={color} {...line(0.2)} strokeWidth={ui.outline ? 6 : 0} />
    </G>
  );
}

/* -------------------------------- mascots -------------------------------- */

function EmberBody({ mood }: { mood: Mood }) {
  return (
    <G>
      <Path
        d="M50 6 C53 22 66 28 74 42 C82 56 83 70 76 80 C70 89 60 94 50 94 C40 94 30 89 24 80 C17 70 18 56 26 44 C30 38 34 33 35 24 C41 28 44 34 45 40 C48 30 49 18 50 6 Z"
        fill={mood === 'sad' ? shade(colors.flame, 0.25) : colors.flame}
        {...line()}
      />
      <Ellipse cx={50} cy={75} rx={17} ry={13} fill={shade(colors.flame2, 0.35)} />
      <Ellipse cx={34} cy={52} rx={2.8} ry={7} fill="#FFFFFF" opacity={0.45} transform="rotate(-18 34 52)" />
      <Face cx={50} cy={66} w={22} mood={mood} />
      {mood === 'excited' ? (
        <G>
          <Sparkle x={16} y={26} s={11} />
          <Sparkle x={86} y={32} s={9} />
        </G>
      ) : null}
    </G>
  );
}

function BobaBody({ mood }: { mood: Mood }) {
  return (
    <G>
      <Path d="M58 30 L67 3" stroke={colors.ink} strokeWidth={ui.outline ? 10.6 : 0} strokeLinecap="round" />
      <Path d="M58 30 L67 3" stroke={colors.violet} strokeWidth={7} strokeLinecap="round" />
      <Path d="M24 34 L76 34 L69 90 Q68 96 62 96 L38 96 Q32 96 31 90 Z" fill="#FFF8EC" {...line()} />
      <Path d="M25.4 46 L74.6 46 L69 90 Q68 96 62 96 L38 96 Q32 96 31 90 Z" fill="#E6BB8C" />
      <Path d="M24 34 L76 34 L69 90 Q68 96 62 96 L38 96 Q32 96 31 90 Z" fill="none" {...line()} />
      <Rect x={19} y={24} width={62} height={11} rx={5.5} fill={colors.white} {...line()} />
      {[
        [37, 90.5],
        [47.5, 92.2],
        [58, 90.5],
        [42, 84],
        [53, 84.4],
        [63, 85.5],
      ].map(([x, y], i) => (
        <Circle key={i} cx={x} cy={y} r={4.6} fill="#4B2E27" />
      ))}
      <Ellipse cx={34} cy={60} rx={2.4} ry={8} fill="#FFFFFF" opacity={0.5} />
      <Face cx={52} cy={62} w={20} mood={mood} />
      {mood === 'excited' ? (
        <G>
          <Sparkle x={14} y={40} s={10} />
          <Sparkle x={88} y={46} s={8} />
        </G>
      ) : null}
    </G>
  );
}

function SnapBody({ mood }: { mood: Mood }) {
  const body = colors.blue;
  return (
    <G>
      <Rect x={30} y={14} width={28} height={18} rx={7} fill={shade(body, -0.18)} {...line()} />
      <Rect x={12} y={26} width={76} height={62} rx={19} fill={body} {...line()} />
      <Path d="M12 74 H88 V69 H12 Z" fill={shade(body, -0.16)} />
      <Rect x={12} y={26} width={76} height={62} rx={19} fill="none" {...line()} />
      <Rect x={21} y={34} width={58} height={38} rx={15} fill="#FFFFFF" opacity={0.32} />
      <Circle cx={72} cy={21} r={5.2} fill="#FFD84D" {...line()} />
      <Face cx={50} cy={53} w={24} mood={mood} />
      <Ellipse cx={26} cy={44} rx={2.6} ry={6} fill="#FFFFFF" opacity={0.5} />
      {mood === 'excited' ? (
        <G>
          <Sparkle x={8} y={22} s={11} />
          <Sparkle x={93} y={48} s={9} />
        </G>
      ) : null}
    </G>
  );
}

export function Mascot({
  kind,
  mood = 'happy',
  size = 96,
  bob = true,
  dim = false,
  style,
}: {
  kind: MascotKind;
  mood?: Mood;
  size?: number;
  bob?: boolean;
  dim?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const y = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!bob) return;
    const d = mood === 'excited' ? 420 : mood === 'sleepy' ? 1800 : 1100;
    const amp = mood === 'excited' ? -size * 0.09 : mood === 'sleepy' ? -size * 0.02 : -size * 0.04;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(y, { toValue: amp, duration: d, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(y, { toValue: 0, duration: d, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [bob, mood, size, y]);

  const Body = kind === 'ember' ? EmberBody : kind === 'boba' ? BobaBody : SnapBody;
  return (
    <View style={[{ width: size, height: size, opacity: dim ? 0.5 : 1 }, style]}>
      <Svg width={size} height={size} viewBox="0 0 100 100" style={StyleSheet.absoluteFill}>
        <Ellipse cx={50} cy={97} rx={27} ry={2.8} fill="#000" opacity={0.12} />
      </Svg>
      <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ translateY: y }] }]}>
        <Svg width={size} height={size} viewBox="0 0 100 100">
          <Body mood={mood} />
        </Svg>
      </Animated.View>
      {mood === 'sleepy' ? (
        <View pointerEvents="none" style={{ position: 'absolute', right: -size * 0.04, top: -size * 0.02 }}>
          <T variant="h3" color={colors.ink2} style={{ fontSize: size * 0.2, lineHeight: size * 0.24, fontFamily: fonts.bold }}>
            z
          </T>
          <T variant="h3" color={colors.ink3} style={{ fontSize: size * 0.14, lineHeight: size * 0.18, fontFamily: fonts.bold, marginLeft: size * 0.1 }}>
            z
          </T>
        </View>
      ) : null}
    </View>
  );
}

/* ------------------------------ animal avatars ---------------------------- */

const ANIMALS = ['bear', 'cat', 'bunny', 'frog', 'chick', 'fox'] as const;
type Animal = (typeof ANIMALS)[number];

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

export function animalOf(id: string): Animal {
  return ANIMALS[hash(id) % ANIMALS.length];
}

function Ears({ animal, color }: { animal: Animal; color: string }) {
  const inner = shade(color, 0.55);
  const pink = '#FFB3C4';
  const l = line(-0.2);
  switch (animal) {
    case 'bear':
      return (
        <G>
          <Circle cx={22} cy={24} r={14} fill={color} {...l} />
          <Circle cx={78} cy={24} r={14} fill={color} {...l} />
          <Circle cx={22} cy={25} r={7} fill={inner} />
          <Circle cx={78} cy={25} r={7} fill={inner} />
        </G>
      );
    case 'cat':
      return (
        <G>
          <Path d="M15 42 L21 8 L46 22 Z" fill={color} {...l} />
          <Path d="M85 42 L79 8 L54 22 Z" fill={color} {...l} />
          <Path d="M23 30 L25 17 L36 24 Z" fill={pink} />
          <Path d="M77 30 L75 17 L64 24 Z" fill={pink} />
        </G>
      );
    case 'bunny':
      return (
        <G>
          <Ellipse cx={34} cy={19} rx={9} ry={22} fill={color} {...l} />
          <Ellipse cx={66} cy={19} rx={9} ry={22} fill={color} {...l} />
          <Ellipse cx={34} cy={21} rx={4.2} ry={14} fill={pink} />
          <Ellipse cx={66} cy={21} rx={4.2} ry={14} fill={pink} />
        </G>
      );
    case 'frog':
      return (
        <G>
          <Circle cx={29} cy={26} r={14} fill={color} {...l} />
          <Circle cx={71} cy={26} r={14} fill={color} {...l} />
          <Circle cx={29} cy={26} r={9.4} fill="#FFFFFF" />
          <Circle cx={71} cy={26} r={9.4} fill="#FFFFFF" />
          <Circle cx={30} cy={27} r={4.8} fill={colors.ink} />
          <Circle cx={70} cy={27} r={4.8} fill={colors.ink} />
        </G>
      );
    case 'chick':
      return (
        <G>
          <Ellipse cx={44} cy={16} rx={5} ry={9} fill={color} {...l} transform="rotate(-18 44 16)" />
          <Ellipse cx={52} cy={13} rx={5} ry={10} fill={color} {...l} />
          <Ellipse cx={60} cy={16} rx={5} ry={9} fill={color} {...l} transform="rotate(18 60 16)" />
        </G>
      );
    default:
      return (
        <G>
          <Path d="M14 44 L20 4 L46 22 Z" fill={color} {...l} />
          <Path d="M86 44 L80 4 L54 22 Z" fill={color} {...l} />
          <Path d="M22 32 L24 14 L36 24 Z" fill={colors.ink} opacity={0.75} />
          <Path d="M78 32 L76 14 L64 24 Z" fill={colors.ink} opacity={0.75} />
        </G>
      );
  }
}

export function Critter({ m, size = 40, ring }: { m: Pick<Member, 'id' | 'color'>; size?: number; ring?: string }) {
  const animal = animalOf(m.id);
  const color = m.color;
  const pop = ui.outline > 0;
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: ring ? ring : 'transparent',
        padding: ring ? size * 0.05 : 0,
      }}
    >
      <Svg width="100%" height="100%" viewBox="0 0 100 100">
        <Ears animal={animal} color={color} />
        <Circle cx={50} cy={56} r={38} fill={color} {...line()} />
        {animal === 'fox' ? <Path d="M18 62 Q50 92 82 62 Q66 56 50 66 Q34 56 18 62 Z" fill="#FFF8EC" /> : null}
        {animal === 'bear' ? <Ellipse cx={50} cy={68} rx={14} ry={10.5} fill={shade(color, 0.55)} /> : null}
        {animal !== 'frog' ? (
          <G>
            <Ellipse cx={35} cy={52} rx={4.4} ry={5.6} fill={colors.ink} />
            <Ellipse cx={65} cy={52} rx={4.4} ry={5.6} fill={colors.ink} />
            <Circle cx={36.4} cy={50} r={1.5} fill="#FFFFFF" />
            <Circle cx={66.4} cy={50} r={1.5} fill="#FFFFFF" />
          </G>
        ) : (
          <G>
            <Circle cx={37} cy={58} r={3.4} fill={colors.ink} />
            <Circle cx={63} cy={58} r={3.4} fill={colors.ink} />
          </G>
        )}
        <Ellipse cx={26} cy={66} rx={6.5} ry={4} fill="#FF7C93" opacity={pop ? 0.55 : 0.5} />
        <Ellipse cx={74} cy={66} rx={6.5} ry={4} fill="#FF7C93" opacity={pop ? 0.55 : 0.5} />
        {animal === 'chick' ? (
          <Path d="M43 62 L57 62 L50 72 Z" fill="#FFA033" stroke={colors.ink} strokeWidth={pop ? 2.4 : 0} strokeLinejoin="round" />
        ) : animal === 'cat' || animal === 'fox' ? (
          <G>
            <Path d="M45 62 L55 62 L50 67.5 Z" fill={animal === 'cat' ? '#FF8FA3' : colors.ink} />
            <Path d="M50 67.5 Q50 74 44 73.5 M50 67.5 Q50 74 56 73.5" stroke={colors.ink} strokeWidth={2.2} strokeLinecap="round" fill="none" />
          </G>
        ) : animal === 'bunny' ? (
          <G>
            <Ellipse cx={50} cy={63} rx={4} ry={3} fill="#FF8FA3" />
            <Path d="M50 66 Q50 73 44 72.5 M50 66 Q50 73 56 72.5" stroke={colors.ink} strokeWidth={2.2} strokeLinecap="round" fill="none" />
          </G>
        ) : animal === 'frog' ? (
          <Path d="M36 70 Q50 82 64 70" stroke={colors.ink} strokeWidth={2.6} strokeLinecap="round" fill="none" />
        ) : (
          <G>
            <Ellipse cx={50} cy={63} rx={5.4} ry={3.8} fill={colors.ink} />
            <Path d="M50 67 Q50 74 44 73.5 M50 67 Q50 74 56 73.5" stroke={colors.ink} strokeWidth={2.2} strokeLinecap="round" fill="none" />
          </G>
        )}
      </Svg>
    </View>
  );
}

/* --------------------------------- decor --------------------------------- */

/** Polka-dot paper for the Pop look. Cozy uses plain cream. */
export function PaperBg() {
  if (!ui.bgDots) return null;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%">
        <Defs>
          <Pattern id="dots" width={26} height={26} patternUnits="userSpaceOnUse">
            <Circle cx={4} cy={4} r={1.9} fill={colors.line} />
            <Circle cx={17} cy={17} r={1.9} fill={colors.line} />
          </Pattern>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#dots)" />
      </Svg>
    </View>
  );
}

export function SparkleIcon({ size = 16, color = '#FFD84D' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Path d="M50 4 C54 34 66 46 96 50 C66 54 54 66 50 96 C46 66 34 54 4 50 C34 46 46 34 50 4 Z" fill={color} stroke={ui.outline ? colors.ink : 'none'} strokeWidth={ui.outline ? 7 : 0} strokeLinejoin="round" />
    </Svg>
  );
}
