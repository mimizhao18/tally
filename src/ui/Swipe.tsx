import React, { useRef } from 'react';
import { Animated, Dimensions, Easing, PanResponder, View } from 'react-native';
import { tap } from './kit';

/**
 * Swipe sideways to page through things. The content follows your finger, slides out,
 * then the next page slides in from the other side. Nested horizontal scrollers keep their own swipes.
 */
export function Swipe({
  children,
  onPage,
  hasPrev,
  hasNext,
  gap = 20,
}: {
  children: React.ReactNode;
  /** Called mid-animation, while the content is off screen. dir 1 = next, -1 = previous. */
  onPage: (dir: 1 | -1) => void;
  hasPrev: boolean;
  hasNext: boolean;
  gap?: number;
}) {
  const x = useRef(new Animated.Value(0)).current;
  const live = useRef({ onPage, hasPrev, hasNext });
  live.current = { onPage, hasPrev, hasNext };
  const W = Math.min(Dimensions.get('window').width, 560);

  const pan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_e, g) => Math.abs(g.dx) > 14 && Math.abs(g.dx) > Math.abs(g.dy) * 1.6,
      onPanResponderMove: (_e, g) => {
        const { hasPrev: p, hasNext: n } = live.current;
        // Pulling toward a page that does not exist resists.
        const blocked = (g.dx > 0 && !p) || (g.dx < 0 && !n);
        x.setValue(blocked ? g.dx * 0.18 : g.dx * 0.9);
      },
      onPanResponderRelease: (_e, g) => {
        const { onPage: go, hasPrev: p, hasNext: n } = live.current;
        const dir: 1 | -1 | 0 = g.dx < -60 || g.vx < -0.6 ? 1 : g.dx > 60 || g.vx > 0.6 ? -1 : 0;
        if (dir === 0 || (dir === 1 && !n) || (dir === -1 && !p)) {
          Animated.spring(x, { toValue: 0, useNativeDriver: true, friction: 8 }).start();
          return;
        }
        tap();
        Animated.timing(x, { toValue: -dir * W, duration: 140, easing: Easing.in(Easing.quad), useNativeDriver: true }).start(() => {
          go(dir);
          x.setValue(dir * W * 0.5);
          Animated.spring(x, { toValue: 0, useNativeDriver: true, friction: 9, tension: 70 }).start();
        });
      },
      onPanResponderTerminate: () => Animated.spring(x, { toValue: 0, useNativeDriver: true }).start(),
    }),
  ).current;

  return (
    <Animated.View
      {...pan.panHandlers}
      style={{
        ...({ userSelect: 'none' } as object),
        gap,
        transform: [{ translateX: x }],
        opacity: x.interpolate({ inputRange: [-W, 0, W], outputRange: [0.2, 1, 0.2], extrapolate: 'clamp' }),
      }}
    >
      <View style={{ gap }}>{children}</View>
    </Animated.View>
  );
}

/** Little dots showing which page you are on. */
export function PageDots({ count, index, active, idle }: { count: number; index: number; active: string; idle: string }) {
  if (count < 2) return null;
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: -8 }}>
      {Array.from({ length: count }, (_, i) => (
        <View key={i} style={{ width: i === index ? 18 : 7, height: 7, borderRadius: 4, backgroundColor: i === index ? active : idle }} />
      ))}
    </View>
  );
}
