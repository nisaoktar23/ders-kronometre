/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://reactnativeunistyles.vercel.app), etc.
 */

import '@/global.css';

import { Platform } from 'react-native';

export const Colors = {
  light: {
    text: '#15130F',
    background: '#FBF7F2',
    backgroundElement: '#F0F0F3',
    backgroundSelected: '#E0E1E6',
    textSecondary: '#7A7568',
    surface: '#FFFFFF',
    surfaceElevated: '#FFFFFF',
    border: 'rgba(21, 19, 15, 0.07)',
    borderStrong: 'rgba(21, 19, 15, 0.12)',
    accent: '#FF7A1A',
    accentStrong: '#F2570A',
    accentSoft: 'rgba(255, 122, 26, 0.12)',
    onAccent: '#FFF9F3',
    glassFill: 'rgba(255, 255, 255, 0.6)',
    glassBorder: 'rgba(255, 255, 255, 0.7)',
    shadow: '#B35A1F',
    rest: '#12A594',
    restStrong: '#0B8577',
    restSoft: 'rgba(18, 165, 148, 0.13)',
    danger: '#E5484D',
    dangerSoft: 'rgba(229, 72, 77, 0.1)',
    /** Grafik çubukları: beyaz yüzeyde 3.4:1 kontrast (WCAG grafik öğesi eşiği 3:1). */
    chartBar: '#F2570A',
  },
  dark: {
    text: '#FBF6EE',
    background: '#0E0D0C',
    backgroundElement: '#212225',
    backgroundSelected: '#2E3135',
    textSecondary: '#A8A296',
    surface: '#1B1916',
    surfaceElevated: '#221F1A',
    border: 'rgba(255, 255, 255, 0.08)',
    borderStrong: 'rgba(255, 255, 255, 0.14)',
    accent: '#FF8A33',
    accentStrong: '#FF6A1A',
    accentSoft: 'rgba(255, 138, 51, 0.16)',
    onAccent: '#1B1100',
    glassFill: 'rgba(38, 34, 28, 0.55)',
    glassBorder: 'rgba(255, 255, 255, 0.1)',
    shadow: '#000000',
    rest: '#2DD4BF',
    restStrong: '#14B8A6',
    restSoft: 'rgba(45, 212, 191, 0.16)',
    danger: '#FF6369',
    dangerSoft: 'rgba(255, 99, 105, 0.14)',
    /** Koyu yüzeyde 7.5:1 kontrast. */
    chartBar: '#FF8A33',
  },
} as const;

export const AccentGradient = ['#FFB25E', '#FF7A1A', '#F2570A'] as const;
export const AccentGradientSoft = ['#FFD9A8', '#FFB25E'] as const;
/** Mola (break) fazı için sakin turkuaz gradyan — odak turuncusundan net biçimde ayrışır. */
export const RestGradient = ['#5EEAD4', '#14B8A6', '#0D9488'] as const;

export const Radius = {
  sm: 12,
  md: 18,
  lg: 24,
  xl: 30,
  pill: 999,
} as const;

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

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

/**
 * Web'de sekme çubuğu ekranın üstünde yüzer; içerik onun altından başlamalı.
 */
export const TopTabInset = Platform.select({ web: 80, default: 0 });
/**
 * Kaydırılabilir ekranların alt boşluğu. Mobilde alt sekme çubuğu (Tab Bar) son kartın
 * üstüne binmesin ve içerik en alta kadar rahatça kaydırılabilsin diye cömert tutuldu
 * (Expo Go dahil, otomatik içerik boşluğunun uygulanmadığı durumlarda da güvenli).
 */
export const ScreenBottomPadding = Platform.select({ web: Spacing.five, default: 160 });
export const MaxContentWidth = 800;

/**
 * Soft elevation presets. `shadowColor` should come from `theme.shadow` so
 * shadows tint warm in light mode and stay neutral/black in dark mode.
 */
export function cardShadow(shadowColor: string, level: 'soft' | 'raised' | 'glow' = 'soft') {
  switch (level) {
    case 'raised':
      return Platform.select({
        web: { boxShadow: `0 18px 40px -12px ${shadowColor}` },
        default: {
          shadowColor,
          shadowOpacity: 0.22,
          shadowRadius: 24,
          shadowOffset: { width: 0, height: 14 },
          elevation: 10,
        },
      });
    case 'glow':
      return Platform.select({
        web: { boxShadow: `0 12px 32px -6px ${shadowColor}` },
        default: {
          shadowColor,
          shadowOpacity: 0.35,
          shadowRadius: 20,
          shadowOffset: { width: 0, height: 10 },
          elevation: 8,
        },
      });
    default:
      return Platform.select({
        web: { boxShadow: `0 8px 20px -8px ${shadowColor}` },
        default: {
          shadowColor,
          shadowOpacity: 0.1,
          shadowRadius: 16,
          shadowOffset: { width: 0, height: 8 },
          elevation: 4,
        },
      });
  }
}
