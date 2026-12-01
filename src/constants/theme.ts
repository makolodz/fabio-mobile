/**
 * Thème unique de l'app (identité Pop : couleurs, rayons, bordures, ombres, espacements).
 */

import '@/global.css';

import { Platform, StyleSheet } from 'react-native';

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

/** Identité « Pop » (voir landing/src/styles/pop.css). Seul fichier où vivent les couleurs. */
export const Pop = {
  ink: '#1b1535',
  violet: '#6741d9',
  bg: '#fff8ee',
  pink: '#ff6b6b',
  blue: '#4dabf7',
  yellow: '#ffd43b',
  green: '#69db7c',
  white: '#ffffff',
  soft: '#efe9ff',
  muted: '#6b6785',
  grey: '#c9c4db',
} as const;

export const Radius = { card: 26, input: 16, pill: 999, small: 12 } as const;
export const BorderWidth = 3;
export const Shadow = {
  small: '3px 3px 0 #1b1535',
  card: '5px 5px 0 #1b1535',
  big: '6px 6px 0 #1b1535',
} as const;

// L'app est uniquement en mode clair (le thème Pop est crème) : dark = light.
const palette = {
  text: Pop.ink,
  background: Pop.bg,
  backgroundElement: Pop.white,
  backgroundSelected: Pop.soft,
  textSecondary: Pop.muted,
} as const;

export const Colors = { light: palette, dark: palette } as const;

/** Styles Pop partagés par tous les écrans. */
export const PopStyles = StyleSheet.create({
  card: {
    backgroundColor: Pop.white,
    borderWidth: BorderWidth,
    borderColor: Pop.ink,
    borderRadius: Radius.card,
    boxShadow: Shadow.card,
  },
  input: {
    backgroundColor: Pop.white,
    borderWidth: BorderWidth,
    borderColor: Pop.ink,
    borderRadius: Radius.input,
    color: Pop.ink,
    fontWeight: '600',
  },
  button: {
    backgroundColor: Pop.violet,
    borderWidth: BorderWidth,
    borderColor: Pop.ink,
    borderRadius: Radius.pill,
    paddingVertical: Spacing.three,
    paddingHorizontal: Spacing.four,
    alignItems: 'center',
    boxShadow: Shadow.small,
  },
  buttonText: { color: Pop.white, fontWeight: '800', fontSize: 16 },
  buttonSecondary: { backgroundColor: Pop.soft },
  buttonSecondaryText: { color: Pop.ink, fontWeight: '800', fontSize: 16 },
  chip: {
    borderWidth: BorderWidth,
    borderColor: Pop.ink,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
  error: { color: Pop.ink, backgroundColor: Pop.pink, borderWidth: 2, borderColor: Pop.ink, borderRadius: Radius.small, padding: Spacing.two, overflow: 'hidden' },
  notice: { color: Pop.ink, backgroundColor: Pop.yellow, borderWidth: 2, borderColor: Pop.ink, borderRadius: Radius.small, padding: Spacing.two, overflow: 'hidden' },
});

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const BottomTabInset = Platform.select({ ios: 50, android: 80, web: 110 }) ?? 0;
export const MaxContentWidth = 800;
