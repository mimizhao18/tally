import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { Animated, Dimensions, Easing, StyleSheet, View } from 'react-native';
import { colors } from '../theme';

const ConfettiCtx = createContext<() => void>(() => {});
export const useConfetti = () => useContext(ConfettiCtx);

const COUNT = 34;

type Piece = { x: number; size: number; drift: number; spin: number; delay: number; color: string; round: boolean; fall: number };

function makePieces(): Piece[] {
  const palette = [colors.flame, colors.sun, colors.lime, colors.violet, colors.blue, colors.rose];
  const { width } = Dimensions.get('window');
  return Array.from({ length: COUNT }, (_, i) => ({
    x: Math.random() * Math.min(width, 520),
    size: 8 + Math.random() * 8,
    drift: (Math.random() - 0.5) * 120,
    spin: 360 + Math.random() * 720,
    delay: Math.random() * 280,
    color: palette[i % palette.length],
    round: i % 3 === 0,
    fall: 0.75 + Math.random() * 0.3,
  }));
}

/** A short burst of paper confetti. Call `useConfetti()()` after something worth celebrating. */
export function ConfettiProvider({ children }: { children: React.ReactNode }) {
  const [run, setRun] = useState(0);
  const [pieces, setPieces] = useState<Piece[]>([]);
  const v = useRef(new Animated.Value(0)).current;

  const fire = useCallback(() => {
    setPieces(makePieces());
    setRun((r) => r + 1);
    v.setValue(0);
    Animated.timing(v, { toValue: 1, duration: 1700, easing: Easing.out(Easing.quad), useNativeDriver: true }).start(() => setPieces([]));
  }, [v]);

  const height = Dimensions.get('window').height;
  const layer = useMemo(
    () =>
      pieces.map((p, i) => {
        const start = p.delay / 1700;
        const progress = v.interpolate({ inputRange: [0, Math.min(0.5, start), 1], outputRange: [0, 0, 1], extrapolate: 'clamp' });
        return (
          <Animated.View
            key={`${run}-${i}`}
            style={{
              position: 'absolute',
              top: -20,
              left: p.x,
              width: p.size,
              height: p.round ? p.size : p.size * 0.5,
              borderRadius: p.round ? p.size / 2 : 2,
              backgroundColor: p.color,
              opacity: v.interpolate({ inputRange: [0, 0.8, 1], outputRange: [1, 1, 0] }),
              transform: [
                { translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [0, height * p.fall] }) },
                { translateX: progress.interpolate({ inputRange: [0, 1], outputRange: [0, p.drift] }) },
                { rotate: progress.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${p.spin}deg`] }) },
              ],
            }}
          />
        );
      }),
    [pieces, run, v, height],
  );

  return (
    <ConfettiCtx.Provider value={fire}>
      {children}
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        {layer}
      </View>
    </ConfettiCtx.Provider>
  );
}
