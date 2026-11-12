import type { ErrorBoundaryProps } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { AccentGradient, MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/**
 * Beklenmedik bir hata olduğunda teknik kırmızı ekran yerine gösterilir.
 * Kayıtlı veriler cihazda durduğu için "Tekrar dene" çoğu zaman yeterlidir.
 */
export function ErrorScreen({ error, retry }: ErrorBoundaryProps) {
  const theme = useTheme();
  const [showDetails, setShowDetails] = useState(false);

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: theme.background }]}>
      <View style={styles.content}>
        <View style={[styles.iconWrap, { backgroundColor: theme.accentSoft }]}>
          <Icon ios="exclamationmark.triangle.fill" android="error" size={30} color={theme.accent} />
        </View>
        <ThemedText type="headline" style={styles.center} accessibilityRole="header">
          Bir şeyler ters gitti
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary" style={[styles.center, styles.subtitle]}>
          Endişelenme, çalışma geçmişin ve planın cihazında güvende. Tekrar denemek çoğu zaman
          sorunu çözer.
        </ThemedText>

        <Pressable
          onPress={retry}
          accessibilityRole="button"
          style={({ pressed }) => [styles.primaryWrap, pressed && styles.pressed]}>
          <LinearGradient colors={AccentGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.primary}>
            <Icon ios="arrow.clockwise" android="refresh" size={18} color={theme.onAccent} />
            <ThemedText type="smallBold" style={{ color: theme.onAccent }}>
              Tekrar dene
            </ThemedText>
          </LinearGradient>
        </Pressable>

        <Pressable onPress={() => setShowDetails((v) => !v)} hitSlop={8} accessibilityRole="button">
          <ThemedText type="small" themeColor="textSecondary" style={styles.center}>
            {showDetails ? 'Ayrıntıları gizle' : 'Teknik ayrıntılar'}
          </ThemedText>
        </Pressable>

        {showDetails && (
          <ScrollView style={[styles.details, { backgroundColor: theme.backgroundElement }]}>
            <ThemedText type="code" themeColor="textSecondary" selectable>
              {error.message}
            </ThemedText>
          </ScrollView>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'center',
  },
  content: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    alignItems: 'center',
    paddingHorizontal: Spacing.four,
    gap: Spacing.three,
  },
  iconWrap: {
    width: 72,
    height: 72,
    borderRadius: Radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    textAlign: 'center',
  },
  subtitle: {
    maxWidth: 320,
  },
  primaryWrap: {
    alignSelf: 'stretch',
    marginTop: Spacing.two,
  },
  primary: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
    paddingVertical: 16,
    borderRadius: Radius.pill,
  },
  details: {
    alignSelf: 'stretch',
    maxHeight: 160,
    borderRadius: Radius.md,
    padding: Spacing.three,
  },
  pressed: {
    opacity: 0.85,
  },
});
