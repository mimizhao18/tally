import React, { createContext, useCallback, useContext, useRef, useState } from 'react';
import { Animated, Easing, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, ui } from '../theme';
import { Mascot } from './art';
import { Surface } from './kit';
import { T } from './Text';

const ToastCtx = createContext<(msg: string) => void>(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [msg, setMsg] = useState('');
  const v = useRef(new Animated.Value(0)).current;
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const insets = useSafeAreaInsets();
  const pop = ui.name === 'pop';

  const show = useCallback(
    (m: string) => {
      setMsg(m);
      if (timer.current) clearTimeout(timer.current);
      Animated.timing(v, { toValue: 1, duration: 260, easing: Easing.out(Easing.back(1.6)), useNativeDriver: true }).start();
      timer.current = setTimeout(() => {
        Animated.timing(v, { toValue: 0, duration: 220, useNativeDriver: true }).start();
      }, 2300);
    },
    [v],
  );

  return (
    <ToastCtx.Provider value={show}>
      {children}
      <Animated.View
        pointerEvents="none"
        style={{
          position: 'absolute',
          top: insets.top + 8,
          left: 0,
          right: 0,
          alignItems: 'center',
          opacity: v,
          transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [-24, 0] }) }, { scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1] }) }],
        }}
      >
        <Surface bg={pop ? colors.surface : colors.ink} corner={999} offset={3} style={{ paddingVertical: 7, paddingLeft: 8, paddingRight: 18, maxWidth: 420 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Mascot kind="ember" mood="excited" size={32} bob={false} />
            <T variant="small" color={pop ? colors.ink : colors.surface} weight="bold" style={{ flexShrink: 1 }}>
              {msg}
            </T>
          </View>
        </Surface>
      </Animated.View>
    </ToastCtx.Provider>
  );
}
