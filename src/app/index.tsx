import { LinearGradient } from 'expo-linear-gradient';
import { Link } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { AdBanner } from '@/components/ad-banner';
import { Icon } from '@/components/icon';
import { Screen } from '@/components/screen-shell';
import { ThemedText } from '@/components/themed-text';
import { GoalCard } from '@/components/timer/goal-card';
import { ModeSwitch } from '@/components/timer/mode-switch';
import { PomodoroPanel } from '@/components/timer/pomodoro-panel';
import { StopwatchPanel } from '@/components/timer/stopwatch-panel';
import { StreakCard } from '@/components/timer/streak-card';
import { Card } from '@/components/ui/card';
import { AccentGradient, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useTasks } from '@/store/tasks-store';
import { useTimer } from '@/store/timer-store';

function greeting(hour: number) {
  if (hour >= 5 && hour < 12) return 'Günaydın';
  if (hour >= 12 && hour < 18) return 'İyi günler';
  if (hour >= 18 && hour < 23) return 'İyi akşamlar';
  return 'İyi geceler';
}

export default function TimerScreen() {
  const theme = useTheme();
  const { mode, running, streak, actions } = useTimer();

  return (
    <Screen>
      {/* Başlık */}
      <View style={styles.header}>
        <View style={styles.brandRow}>
          <LinearGradient colors={AccentGradient} style={styles.brandMark}>
            <Icon ios="bolt.fill" android="bolt" size={18} color={theme.onAccent} />
          </LinearGradient>
          <View style={styles.brandText}>
            <ThemedText type="small" themeColor="textSecondary">
              {greeting(new Date().getHours())}
            </ThemedText>
            <ThemedText type="headline" accessibilityRole="header" numberOfLines={1}>
              Odaklanma Zamanı
            </ThemedText>
          </View>
        </View>

        <View
          accessibilityLabel={`${streak} günlük seri`}
          style={[styles.streakPill, { backgroundColor: theme.accentSoft, borderColor: theme.border }]}>
          <Icon ios="flame.fill" android="local_fire_department" size={15} color={theme.accent} />
          <ThemedText type="smallBold" style={{ color: theme.accentStrong }}>
            {streak}
          </ThemedText>
        </View>
      </View>

      <GoalCard />

      {/* Sayaç */}
      <Card elevation="raised" style={styles.timerCard}>
        <ModeSwitch mode={mode} onChange={actions.setMode} locked={running} />
        {running && (
          <Animated.View entering={FadeIn.duration(200)} style={styles.lockHint}>
            <Icon ios="lock.fill" android="lock" size={11} color={theme.textSecondary} />
            <ThemedText type="small" themeColor="textSecondary" style={styles.lockHintText}>
              Mod değiştirmek için sayacı duraklat
            </ThemedText>
          </Animated.View>
        )}

        <Animated.View key={mode} entering={FadeIn.duration(280)} style={styles.panel}>
          {mode === 'stopwatch' ? <StopwatchPanel /> : <PomodoroPanel />}
        </Animated.View>
      </Card>

      <NextTaskCard />
      <StreakCard />
      {/* İçeriğin sonunda, butonlardan uzakta; yüklenemezse hiç görünmez. */}
      <AdBanner />
    </Screen>
  );
}

/** Plan modülündeki sıradaki görevi sayaç ekranında hatırlatır. */
function NextTaskCard() {
  const theme = useTheme();
  const { tasks, doneCount, hydrated, actions } = useTasks();
  if (!hydrated) return null;

  const next = tasks.find((t) => !t.done);
  const total = tasks.length;

  return (
    <Card style={styles.nextCard}>
      {next ? (
        <Pressable
          onPress={() => actions.toggle(next.id)}
          hitSlop={8}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: false }}
          accessibilityLabel={`${next.subject ?? next.title} görevini tamamla`}
          style={[styles.check, { borderColor: theme.accent }]}
        />
      ) : (
        <View style={[styles.nextIcon, { backgroundColor: theme.accentSoft }]}>
          <Icon ios="checklist" android="checklist" size={16} color={theme.accent} />
        </View>
      )}

      <View style={styles.nextText}>
        <ThemedText type="eyebrow" themeColor="textSecondary">
          {next ? `Sıradaki görev · ${doneCount}/${total}` : 'Günün planı'}
        </ThemedText>
        <ThemedText type="smallBold" numberOfLines={1}>
          {next
            ? [next.subject, next.title].filter(Boolean).join(' · ')
            : total > 0
              ? 'Tüm görevler tamam, tebrikler!'
              : 'Bugün ne çalışacağını planla'}
        </ThemedText>
      </View>

      <Link href="/plan" asChild>
        <Pressable
          hitSlop={8}
          accessibilityRole="link"
          accessibilityLabel="Plana git"
          style={({ pressed }) => [
            styles.nextLink,
            { backgroundColor: theme.backgroundElement },
            pressed && styles.pressed,
          ]}>
          <Icon ios="chevron.right" android="chevron_right" size={14} color={theme.text} />
        </Pressable>
      </Link>
    </Card>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Spacing.two,
  },
  brandRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    marginRight: Spacing.three,
  },
  brandText: {
    flex: 1,
  },
  brandMark: {
    width: 40,
    height: 40,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  streakPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: Radius.pill,
    borderWidth: 1,
  },
  timerCard: {
    alignItems: 'center',
    gap: Spacing.three,
  },
  lockHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: -Spacing.two,
  },
  lockHintText: {
    fontSize: 12,
    lineHeight: 16,
  },
  panel: {
    alignSelf: 'stretch',
    alignItems: 'center',
    gap: Spacing.three,
  },
  nextCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingVertical: Spacing.three,
  },
  check: {
    width: 26,
    height: 26,
    borderRadius: 26,
    borderWidth: 2,
  },
  nextIcon: {
    width: 28,
    height: 28,
    borderRadius: Radius.sm - 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nextText: {
    flex: 1,
    gap: 2,
  },
  nextLink: {
    width: 32,
    height: 32,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.7,
  },
});
