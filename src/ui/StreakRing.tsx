import React from 'react';
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { colors, ui } from '../theme';

function arc(cx: number, cy: number, r: number, a0: number, a1: number) {
  const x0 = cx + r * Math.cos(a0);
  const y0 = cy + r * Math.sin(a0);
  const x1 = cx + r * Math.cos(a1);
  const y1 = cy + r * Math.sin(a1);
  const large = a1 - a0 > Math.PI ? 1 : 0;
  return `M ${x0.toFixed(2)} ${y0.toFixed(2)} A ${r} ${r} 0 ${large} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
}

/** One arc per crew member. Filled arcs are people who already checked in. */
export function StreakRing({
  flags,
  size = 232,
  stroke = 16,
  children,
}: {
  flags: boolean[];
  size?: number;
  stroke?: number;
  children?: React.ReactNode;
}) {
  const n = flags.length;
  const pop = ui.outline > 0;
  const r = (size - stroke - (pop ? 8 : 0)) / 2;
  const gap = n > 1 ? (pop ? 0.26 : 0.2) : 0;
  const seg = (Math.PI * 2) / n;
  const on = pop ? colors.lime : '#FFFFFF';
  const off = pop ? '#FFFFFF' : 'rgba(255,255,255,0.32)';
  const paths = flags.map((done, i) => {
    const a0 = -Math.PI / 2 + i * seg + gap / 2;
    const a1 = -Math.PI / 2 + (i + 1) * seg - gap / 2;
    return { d: arc(size / 2, size / 2, r, a0, a1), done };
  });
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute' }}>
        {pop
          ? paths.map((p, i) => <Path key={`o${i}`} d={p.d} stroke={colors.ink} strokeWidth={stroke + 7} strokeLinecap="round" fill="none" />)
          : null}
        {paths.map((p, i) => (
          <Path key={i} d={p.d} stroke={p.done ? on : off} strokeWidth={stroke} strokeLinecap="round" fill="none" opacity={pop && !p.done ? 0.55 : 1} />
        ))}
      </Svg>
      {children}
    </View>
  );
}
