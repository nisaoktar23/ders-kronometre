import { LinearGradient } from 'expo-linear-gradient';
import type { AndroidSymbol, SFSymbol } from 'expo-symbols';
import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Icon } from './icon';
import { ThemedText } from './themed-text';

import {
  AccentGradient,
  AccentGradientSoft,
  cardShadow,
  MaxContentWidth,
  Radius,
  ScreenBottomPadding,
  Spacing,
  TopTabInset,
} from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type SymbolPair = { ios: SFSymbol; android: AndroidSymbol };

/** Tüm ekranlarda ortak, dekoratif turuncu arka plan lekeleri. */
export function ScreenBackdrop() {
  return (
    <>
      <View style={styles.blobTopRight} pointerEvents="none">
        <LinearGradient
          colors={AccentGradientSoft}
          start={{ x: 0.2, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.blobFill}
        />
      </View>
      <View style={styles.blobBottomLeft} pointerEvents="none">
        <LinearGradient
          colors={[AccentGradient[1], AccentGradient[2]]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.blobFill}
        />
      </View>
    </>
  );
}

type ScreenProps = {
  children: ReactNode;
  /** false ise içerik kaydırılmaz ve kalan yüksekliği doldurur (boş durum ekranları). */
  scroll?: boolean;
};

/**
 * Güvenli alanları ve sekme çubuğu boşluklarını tek yerde yöneten ekran iskeleti.
 *
 * - Üst: SafeAreaView (çentik / durum çubuğu). Web'de yüzen sekme çubuğu için ek boşluk.
 * - Alt: NativeTabs iOS'ta ilk ScrollView'a, Android'de ekran sarmalayıcısına sekme
 *   çubuğu boşluğunu otomatik ekler; burada yalnızca nefes payı bırakılır.
 */
export function Screen({ children, scroll = true }: ScreenProps) {
  const theme = useTheme();

  return (
    <View style={[styles.root, { backgroundColor: theme.background }]}>
      <ScreenBackdrop />
      <SafeAreaView style={styles.root} edges={['top', 'left', 'right']}>
        {scroll ? (
          <ScrollView
            style={styles.root}
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            automaticallyAdjustKeyboardInsets
            showsVerticalScrollIndicator={false}>
            {children}
          </ScrollView>
        ) : (
          <View style={[styles.content, styles.fill]}>{children}</View>
        )}
      </SafeAreaView>
    </View>
  );
}

type ScreenHeaderProps = {
  icon: SymbolPair;
  title: string;
  subtitle: string;
  accessory?: ReactNode;
};

export function ScreenHeader({ icon, title, subtitle, accessory }: ScreenHeaderProps) {
  const theme = useTheme();
  return (
    <View style={styles.header}>
      <LinearGradient colors={AccentGradient} style={styles.iconWrap}>
        <Icon ios={icon.ios} android={icon.android} size={20} color={theme.onAccent} />
      </LinearGradient>
      <View style={styles.headerText}>
        <ThemedText type="headline" accessibilityRole="header">
          {title}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={2}>
          {subtitle}
        </ThemedText>
      </View>
      {accessory}
    </View>
  );
}

type EmptyStateCardProps = {
  icon: SymbolPair;
  title: string;
  subtitle: string;
  /** true ise kart kalan alanı doldurur. */
  fill?: boolean;
};

export function EmptyStateCard({ icon, title, subtitle, fill = true }: EmptyStateCardProps) {
  const theme = useTheme();

  return (
    <View
      style={[
        styles.emptyCard,
        fill && styles.fill,
        { backgroundColor: theme.surface, borderColor: theme.border },
        cardShadow(theme.shadow, 'soft'),
      ]}>
      <View style={[styles.emptyIconWrap, { backgroundColor: theme.accentSoft }]}>
        <Icon ios={icon.ios} android={icon.android} size={26} color={theme.accent} />
      </View>
      <ThemedText type="headline" style={styles.centerText}>
        {title}
      </ThemedText>
      <ThemedText type="small" themeColor="textSecondary" style={[styles.centerText, styles.emptySubtitle]}>
        {subtitle}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  fill: { flex: 1 },
  blobTopRight: {
    position: 'absolute',
    top: -90,
    right: -70,
    width: 240,
    height: 240,
    borderRadius: 240,
    overflow: 'hidden',
    opacity: 0.45,
  },
  blobBottomLeft: {
    position: 'absolute',
    bottom: -110,
    left: -90,
    width: 260,
    height: 260,
    borderRadius: 260,
    overflow: 'hidden',
    opacity: 0.14,
  },
  blobFill: { flex: 1 },
  content: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.two + TopTabInset,
    paddingBottom: ScreenBottomPadding,
    gap: Spacing.three,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingVertical: Spacing.two,
  },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: {
    flex: 1,
    gap: 2,
  },
  emptyCard: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.five,
    paddingHorizontal: Spacing.four,
    gap: Spacing.one,
  },
  emptyIconWrap: {
    width: 64,
    height: 64,
    borderRadius: Radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.two,
  },
  centerText: {
    textAlign: 'center',
  },
  emptySubtitle: {
    maxWidth: 280,
  },
});
