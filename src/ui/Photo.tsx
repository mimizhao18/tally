import { Image } from 'expo-image';
import React from 'react';
import { StyleProp, View, ViewStyle } from 'react-native';

/** A photo with a soft colour behind it so slow or offline loads still look intentional. */
export function Photo({
  uri,
  style,
  blur,
  radius = 0,
  tint = '#E4E0D6',
}: {
  uri: string;
  style?: StyleProp<ViewStyle>;
  blur?: number;
  radius?: number;
  tint?: string;
}) {
  return (
    <View style={[{ backgroundColor: tint, borderRadius: radius, overflow: 'hidden' }, style]}>
      <Image source={{ uri }} style={{ width: '100%', height: '100%' }} contentFit="cover" transition={300} blurRadius={blur} />
    </View>
  );
}
