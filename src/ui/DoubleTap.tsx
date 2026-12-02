import React, { useRef } from 'react';
import { Animated, Easing, Pressable, StyleProp, View, ViewStyle } from 'react-native';
import { Doodle } from './doodles';
import { tap } from './kit';

/**
 * Instagram-style double tap. A quick second tap fires `onDouble` and pops a big heart over the content.
 * A single tap fires `onSingle` right away (no waiting), so use it only for harmless things.
 */
export function DoubleTap({
  children,
  onDouble,
  onSingle,
  style,
  disabled,
}: {
  children: React.ReactNode;
  onDouble: () => void;
  onSingle?: () => void;
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
}) {
  const last = useRef(0);
  const v = useRef(new Animated.Value(0)).current;

  function burst() {
    v.setValue(0);
    Animated.sequence([
      Animated.spring(v, { toValue: 1, friction: 4, tension: 160, useNativeDriver: true }),
      Animated.delay(260),
      Animated.timing(v, { toValue: 2, duration: 240, easing: Easing.in(Easing.quad), useNativeDriver: true }),
    ]).start();
  }

  return (
    <Pressable
      disabled={disabled}
      accessibilityHint="Double tap to cheer"
      onPress={() => {
        const now = Date.now();
        if (now - last.current < 320) {
          last.current = 0;
          tap('success');
          burst();
          onDouble();
        } else {
          last.current = now;
          onSingle?.();
        }
      }}
      style={style}
    >
      {children}
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' }}>
        <Animated.View
          style={{
            opacity: v.interpolate({ inputRange: [0, 0.2, 1, 2], outputRange: [0, 1, 1, 0] }),
            transform: [
              { scale: v.interpolate({ inputRange: [0, 1, 2], outputRange: [0.2, 1.15, 1.5] }) },
              { rotate: '-8deg' },
              { translateY: v.interpolate({ inputRange: [0, 1, 2], outputRange: [0, 0, -18] }) },
            ],
          }}
        >
          <Doodle name="heart" size={84} />
        </Animated.View>
      </View>
    </Pressable>
  );
}
