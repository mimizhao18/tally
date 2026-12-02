import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { View } from 'react-native';
import { colors, radius, ui } from '../theme';
import { Mascot } from './art';

/** Blank polaroids tucked behind a sleeping camera. Nothing from the real photos is shown while sealed. */
export function SealedArt({ height = 168 }: { height?: number }) {
  const pop = ui.bold;
  const card = (rot: number, left: string, top: number, tint: string) => (
    <View
      style={{
        position: 'absolute',
        left: left as `${number}%`,
        top,
        width: 62,
        height: 74,
        borderRadius: 10,
        backgroundColor: colors.white,
        borderWidth: pop ? ui.outline : 0,
        borderColor: colors.ink,
        padding: 5,
        transform: [{ rotate: `${rot}deg` }],
      }}
    >
      <View style={{ flex: 1, borderRadius: 5, backgroundColor: tint, opacity: 0.8 }} />
    </View>
  );
  return (
    <View style={{ height, alignItems: 'center', justifyContent: 'center', backgroundColor: pop ? colors.blue : colors.blueSoft, borderTopLeftRadius: radius.lg - 3, borderTopRightRadius: radius.lg - 3 }}>
      {card(-14, '12%', 22, colors.rose)}
      {card(10, '72%', 18, colors.flame2)}
      {card(-7, '2%', height - 100, colors.mint)}
      {card(13, '80%', height - 96, colors.violet)}
      <Mascot kind="snap" mood="sleepy" size={Math.min(124, height - 24)} />
      <View
        style={{
          position: 'absolute',
          right: 16,
          top: 14,
          width: 40,
          height: 40,
          borderRadius: 20,
          backgroundColor: colors.lime,
          alignItems: 'center',
          justifyContent: 'center',
          borderWidth: pop ? ui.outline : 0,
          borderColor: colors.ink,
        }}
      >
        <Ionicons name="lock-closed" size={19} color={colors.limeInk} />
      </View>
    </View>
  );
}
