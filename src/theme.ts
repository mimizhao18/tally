/**
 * Three looks share one set of semantic tokens. `colors`, `fonts`, `radius`, `shadow` and `ui` are
 * mutable on purpose: applyTheme() rewrites them, and the root remounts so every screen re-reads them.
 */
export type ThemeName = 'pop' | 'cozy' | 'mellow';

const palettes = {
  // Loud cartoon: butter paper, plum outlines, candy colours.
  pop: {
    bg: '#FFF1CF',
    surface: '#FFFFFF',
    ink: '#2B1B3D',
    ink2: '#6A557C',
    ink3: '#776490',
    line: '#E9D7AE',
    soft: '#FFE7A8',
    dash: '#C9B27A',
    mute: '#B9A5CC',
    flame: '#EE5522',
    flameInk: '#C93D0A',
    flame2: '#FFB020',
    flameSoft: '#FFDCC8',
    lime: '#8BE76A',
    limeInk: '#143A1A',
    violet: '#5A3FD6',
    violetSoft: '#E2D9FF',
    mint: '#0B7A47',
    mintSoft: '#C9F3DC',
    rose: '#C42250',
    roseSoft: '#FFD3E0',
    blue: '#1B5FC9',
    blueSoft: '#D3E7FF',
    sun: '#7A5200',
    sunSoft: '#FFEAA3',
    night: '#2B1B3D',
    night2: '#44295F',
    white: '#FFFFFF',
  },
  cozy: {
    bg: '#FBF4E6',
    surface: '#FFFDF8',
    ink: '#4B3B33',
    ink2: '#7E6C60',
    ink3: '#85766A',
    line: '#EBDFC8',
    soft: '#F3E9D6',
    dash: '#D8C9AE',
    mute: '#C9B9AA',
    flame: '#F28B5E',
    flameInk: '#C4623A',
    flame2: '#F7BA6B',
    flameSoft: '#FCE3D3',
    lime: '#B9DB8E',
    limeInk: '#3A5220',
    violet: '#7A68C4',
    violetSoft: '#EDE8FB',
    mint: '#3C8C6A',
    mintSoft: '#DCF0E5',
    rose: '#C45E78',
    roseSoft: '#FBDDE4',
    blue: '#4A82BE',
    blueSoft: '#DDEBF9',
    sun: '#8F6A1C',
    sunSoft: '#FBEBC0',
    night: '#5A4740',
    night2: '#705B53',
    white: '#FFFFFF',
  },
  // In between: cozy warmth and soft shapes, but with pop's strong ink-on-colour contrast and a solid tinted background.
  mellow: {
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
  },
} as const;

type Palette = { [K in keyof (typeof palettes)['pop']]: string };

const fontSets = {
  pop: { regular: 'Fredoka_400Regular', medium: 'Fredoka_500Medium', semibold: 'Fredoka_600SemiBold', bold: 'Fredoka_700Bold', xbold: 'Fredoka_700Bold' },
  cozy: { regular: 'Nunito_400Regular', medium: 'Nunito_600SemiBold', semibold: 'Nunito_700Bold', bold: 'Nunito_800ExtraBold', xbold: 'Nunito_800ExtraBold' },
  // Friendly Nunito all the way through, in its heavier weights so it holds up against the outlines.
  mellow: { regular: 'Nunito_600SemiBold', medium: 'Nunito_700Bold', semibold: 'Nunito_800ExtraBold', bold: 'Nunito_800ExtraBold', xbold: 'Nunito_800ExtraBold' },
} as const;

const radii = {
  pop: { sm: 12, md: 18, lg: 24, xl: 32, pill: 999 },
  cozy: { sm: 14, md: 20, lg: 28, xl: 36, pill: 999 },
  mellow: { sm: 14, md: 20, lg: 28, xl: 36, pill: 999 },
};

/** Structural style rules that are not colours. */
const uis = {
  pop: {
    name: 'pop' as ThemeName,
    label: 'Pop',
    /** Outline width on cards, buttons, avatars. */
    /** True when surfaces are drawn as outlined stickers (pop and mellow). */
    bold: true,
    outline: 2.5,
    /** Hard offset shadow under surfaces (0 = use soft shadow instead). */
    hard: 4,
    /** 3D lip under buttons when there is no outline. */
    lip: 0,
    /** Multiplier on negative letter spacing (Fredoka is already wide). */
    track: 0.25,
    rotate: 0,
    bgDots: true,
    paper: '#FFF1CF',
  },
  cozy: {
    name: 'cozy' as ThemeName,
    label: 'Cozy',
    bold: false,
    outline: 0,
    hard: 0,
    lip: 4,
    track: 0.5,
    rotate: 1.6,
    bgDots: false,
    paper: '#FBF4E6',
  },
  mellow: {
    name: 'mellow' as ThemeName,
    label: 'Mellow',
    bold: true,
    outline: 2.5,
    hard: 3,
    lip: 0,
    track: 0.5,
    rotate: 1.2,
    bgDots: false,
    paper: '#F8DFC2',
  },
};

export const colors: Palette = { ...palettes.pop };
export const fonts: { [K in keyof (typeof fontSets)['pop']]: string } = { ...fontSets.pop };
export const radius: { sm: number; md: number; lg: number; xl: number; pill: number } = { ...radii.pop };
export const ui: (typeof uis)['pop'] | (typeof uis)['cozy'] | (typeof uis)['mellow'] = { ...uis.pop } as (typeof uis)['pop'];

type Soft = { shadowColor: string; shadowOpacity: number; shadowRadius: number; shadowOffset: { width: number; height: number }; elevation: number };
export const shadow: { card: Soft | Record<string, never>; lift: Soft | Record<string, never> } = { card: {}, lift: {} };

export function applyTheme(name: ThemeName) {
  Object.assign(colors, palettes[name]);
  Object.assign(fonts, fontSets[name]);
  Object.assign(radius, radii[name]);
  Object.assign(ui, uis[name]);
  if (name !== 'cozy') {
    // Hard shadows are drawn by <Surface>; the soft one stays off.
    shadow.card = {};
    shadow.lift = {};
  } else {
    shadow.card = { shadowColor: '#7A5A3C', shadowOpacity: 0.12, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 2 };
    shadow.lift = { shadowColor: '#7A5A3C', shadowOpacity: 0.2, shadowRadius: 22, shadowOffset: { width: 0, height: 12 }, elevation: 6 };
  }
}
applyTheme('pop');

export const THEME_LIST: { name: ThemeName; label: string; blurb: string }[] = [
  { name: 'pop', label: 'Pop', blurb: 'Loud cartoon. Thick outlines, candy colours.' },
  { name: 'mellow', label: 'Mellow', blurb: 'Warm and cozy, with bold outlines and a solid peach backdrop.' },
  { name: 'cozy', label: 'Cozy', blurb: 'Soft and wholesome. Cream paper, pastel stickers.' },
];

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
