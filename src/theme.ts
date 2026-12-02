/**
 * Design tokens in one place: `colors`, `fonts`, `radius`, `shadow` and `ui`.
 */
export type ThemeName = 'mellow';

/** Tally has one look: warm and cozy, with bold outlines and a solid peach backdrop. */
const palette = {
    bg: '#F8DFC2',
    surface: '#FFF8EE',
    ink: '#33211C',
    ink2: '#5C4338',
    ink3: '#694E41',
    line: '#E4C7A4',
    soft: '#F5D3A8',
    dash: '#B98F68',
    mute: '#BBA391',
    flame: '#E4592B',
    flameInk: '#A93A14',
    flame2: '#FFB95C',
    flameSoft: '#FBD5BC',
    lime: '#A8D97F',
    limeInk: '#1E3E1D',
    violet: '#6650C7',
    violetSoft: '#E5DCF8',
    mint: '#1F6F4B',
    mintSoft: '#CFEBD9',
    rose: '#AE3157',
    roseSoft: '#F8D2DC',
    blue: '#2A5FA8',
    blueSoft: '#D2E4F6',
    sun: '#7C5309',
    sunSoft: '#FAE3A0',
    night: '#33211C',
    night2: '#4D352D',
    white: '#FFFFFF',
} as const;

type Palette = { [K in keyof typeof palette]: string };

// Friendly Nunito all the way through, in its heavier weights so it holds up against the outlines.
const fontSet = { regular: 'Nunito_600SemiBold', medium: 'Nunito_700Bold', semibold: 'Nunito_800ExtraBold', bold: 'Nunito_800ExtraBold', xbold: 'Nunito_800ExtraBold' } as const;

/** Structural style rules that are not colours. */
const look = {
  name: 'mellow' as ThemeName,
  /** True when surfaces are drawn as outlined stickers. */
  bold: true,
  /** Outline width on cards, buttons, avatars. */
  outline: 2.5,
  /** Hard offset shadow under surfaces. */
  hard: 3,
  /** 3D lip under buttons when there is no outline. */
  lip: 0,
  /** Multiplier on negative letter spacing. */
  track: 0.5,
  rotate: 1.2,
  bgDots: false,
  paper: '#F8DFC2',
};

export const colors: Palette = { ...palette };
export const fonts: { [K in keyof typeof fontSet]: string } = { ...fontSet };
export const radius: { sm: number; md: number; lg: number; xl: number; pill: number } = { sm: 14, md: 20, lg: 28, xl: 36, pill: 999 };
export const ui = look;

/** Hard shadows are drawn by <Surface>; there is no soft shadow in this look. */
export const shadow: { card: Record<string, never>; lift: Record<string, never> } = { card: {}, lift: {} };

/** Max content width so the app also looks right in a desktop browser preview. */
export const MAX_W = 520;

/** Darken (amount < 0) or lighten (> 0) a #rrggbb colour. */
export function shade(hex: string, amount: number): string {
  const n = parseInt(hex.slice(1), 16);
  const f = (c: number) => Math.max(0, Math.min(255, Math.round(amount < 0 ? c * (1 + amount) : c + (255 - c) * amount)));
  const r = f((n >> 16) & 255);
  const g = f((n >> 8) & 255);
  const b = f(n & 255);
  return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
}
