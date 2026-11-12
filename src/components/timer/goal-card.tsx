import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';

import { GoalEditorSheet } from '@/components/goal-editor-sheet';
import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { Card } from '@/components/ui/card';
import { ProgressBar } from '@/components/ui/progress-bar';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { haptics } from '@/lib/haptics';
import { formatLiveDuration, formatMinutes } from '@/lib/time';
import { useTimer } from '@/store/timer-store';

export function GoalCard() {
  const theme = useTheme();
  const { hydrated, todayFocusSeconds, targetMinutes, running, actions } = useTimer();
  const [editing, setEditing] = useState(false);

  const targetSeconds = targetMinutes * 60;
  const progress = targetSeconds > 0 ? todayFocusSeconds / targetSeconds : 0;
  const percent = Math.min(100, Math.floor(progress * 100));
  const reached = todayFocusSeconds >= targetSeconds;
  const remainingMinutes = Math.ceil(Math.max(0, targetSeconds - todayFocusSeconds) / 60);

  // Hedefe çalışırken ulaşıldığı anı kutla (açılışta zaten ulaşılmışsa titretme).
  const wasReached = useRef<boolean | null>(null);
  useEffect(() => {
    if (!hydrated) return;
    if (wasReached.current === false && reached) haptics.success();
    wasReached.current = reached;
  }, [hydrated, reached]);

  return (
    <Card style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.titleRow}>
          <View style={[styles.iconWrap, { backgroundColor: theme.accentSoft }]}>
            <Icon ios="target" android="target" size={16} color={theme.accent} />
          </View>
          <ThemedText type="smallBold">Bugünkü Hedef</ThemedText>
        </View>

        {reached ? (
          <Animated.View
            entering={ZoomIn.springify()}
            style={[styles.badge, styles.badgeRow, { backgroundColor: theme.restSoft }]}>
            <Icon ios="checkmark.circle.fill" android="check_circle" size={14} color={theme.restStrong} />
            <ThemedText type="smallBold" style={{ color: theme.restStrong }}>
              Tamamlandı
            </ThemedText>
          </Animated.View>
        ) : (
          <View style={[styles.badge, { backgroundColor: theme.accentSoft }]}>
            <ThemedText type="smallBold" style={{ color: theme.accentStrong }}>
              %{percent}
            </ThemedText>
          </View>
        )}
      </View>

      <View style={styles.statsRow}>
        <View style={styles.stat}>
          <View style={styles.statLabelRow}>
            <ThemedText type="eyebrow" themeColor="textSecondary">
              Tamamlanan
            </ThemedText>
            {running && <View style={[styles.liveDot, { backgroundColor: theme.accent }]} />}
          </View>
          <ThemedText type="headline" style={styles.statValue} numberOfLines={1} adjustsFontSizeToFit>
            {formatLiveDuration(todayFocusSeconds)}
          </ThemedText>
        </View>

        <View style={[styles.divider, { backgroundColor: theme.border }]} />

        <Pressable
          onPress={() => {
            haptics.tap();
            setEditing(true);
          }}
          accessibilityRole="button"
          accessibilityLabel={`Hedef ${formatMinutes(targetMinutes)}. Düzenlemek için dokun`}
          style={({ pressed }) => [styles.stat, styles.statEnd, pressed && styles.pressed]}>
          <View style={styles.statLabelRow}>
            <ThemedText type="eyebrow" themeColor="textSecondary">
              Hedef
            </ThemedText>
            <Icon ios="pencil" android="edit" size={12} color={theme.accent} />
          </View>
          <ThemedText type="headline" style={styles.statValue} numberOfLines={1} adjustsFontSizeToFit>
            {formatMinutes(targetMinutes)}
          </ThemedText>
        </Pressable>
      </View>

      <ProgressBar progress={progress} accessibilityLabel="Günlük hedef ilerlemesi" />

      <ThemedText type="small" themeColor="textSecondary">
        {reached
          ? 'Harika! Bugünkü hedefine ulaştın.'
          : `Hedefe ${formatMinutes(remainingMinutes)} kaldı`}
      </ThemedText>

      <GoalEditorSheet
        visible={editing}
        initialMinutes={targetMinutes}
        onClose={() => setEditing(false)}
        onSave={actions.setTarget}
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: Spacing.three,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  iconWrap: {
    width: 28,
    height: 28,
    borderRadius: Radius.sm - 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: Radius.pill,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stat: {
    flex: 1,
    gap: 4,
  },
  statEnd: {
    alignItems: 'flex-end',
  },
  statLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statValue: {
    fontSize: 22,
    lineHeight: 28,
    fontVariant: ['tabular-nums'],
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 6,
  },
  divider: {
    width: 1,
    alignSelf: 'stretch',
    marginHorizontal: Spacing.three,
  },
  pressed: {
    opacity: 0.6,
  },
});
