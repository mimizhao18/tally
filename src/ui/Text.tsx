import React from 'react';
import { Text as RNText, TextProps, TextStyle } from 'react-native';
import { colors, fonts, ui } from '../theme';

export type Variant = 'display' | 'title' | 'h2' | 'h3' | 'body' | 'small' | 'caption' | 'label';

function variantStyle(v: Variant): TextStyle {
  const k = ui.track;
  switch (v) {
    case 'display':
      return { fontFamily: fonts.xbold, fontSize: 64, lineHeight: 82, letterSpacing: -3 * k };
    case 'title':
      return { fontFamily: fonts.xbold, fontSize: 31, lineHeight: 35, letterSpacing: -0.9 * k };
    case 'h2':
      return { fontFamily: fonts.bold, fontSize: 20, lineHeight: 25, letterSpacing: -0.4 * k };
    case 'h3':
      return { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 21, letterSpacing: -0.15 * k };
    case 'body':
      return { fontFamily: fonts.regular, fontSize: 15, lineHeight: 21 };
    case 'small':
      return { fontFamily: fonts.medium, fontSize: 13, lineHeight: 18 };
    case 'caption':
      return { fontFamily: fonts.medium, fontSize: 11.5, lineHeight: 15 };
    case 'label':
      return { fontFamily: fonts.bold, fontSize: 11, lineHeight: 14, letterSpacing: 1.1, textTransform: 'uppercase' };
  }
}

type Weight = keyof typeof fonts;
type Props = TextProps & { variant?: Variant; color?: string; align?: TextStyle['textAlign']; weight?: Weight };

export function T({ variant = 'body', color = colors.ink, align, weight, style, ...rest }: Props) {
  return <RNText {...rest} style={[variantStyle(variant), { color, textAlign: align }, weight ? { fontFamily: fonts[weight] } : null, style]} />;
}
