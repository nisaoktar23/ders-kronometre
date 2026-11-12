import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { Card } from '@/components/ui/card';
import { AccentGradient, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useTimer } from '@/store/timer-store';

const WEEK_LABELS = ['P', 'S', 'Ç', 'P', 'C', 'C', 'P'];

export function StreakCard() {
  const theme = useTheme();
  const { streak, week } = useTimer();

  return (
    <Card style={styles.card}>
      <LinearGradient colors={AccentGradient} style={styles.iconWrap}>
        <Icon ios="flame.fill" android="local_fire_department" size={20} color={theme.onAccent} />
      </LinearGradient>
      <View style={styles.text}>
        <ThemedText type="smallBold">
          {streak > 0 ? `${streak} günlük seri` : 'Seriye bugün başla'}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {streak > 0 ? 'Bu tempoyu koru, harika gidiyorsun!' : 'Günde 1 dakika bile seriyi başlatır.'}
        </ThemedText>
      </View>
      <View style={styles.week} accessibilityLabel="Bu haftanın çalışma günleri">
        {week.map((day, i) => (
          <View key={day.key} style={styles.day}>
            <View
              style={[
                styles.dot,
                {
                  backgroundColor: day.active ? theme.accent : theme.backgroundElement,
                  borderColor: day.isToday ? theme.accent : 'transparent',
                },
              ]}
            />
            <ThemedText
              style={[
                styles.dayLabel,
                { color: day.isToday ? theme.accentStrong : theme.textSecondary },
              ]}>
              {WEEK_LABELS[i]}
            </ThemedText>
          </View>
        ))}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    flex: 1,
    gap: 2,
  },
  week: {
    flexDirection: 'row',
    gap: 5,
  },
  day: {
    alignItems: 'center',
    gap: 3,
  },
  dot: {
    width: 9,
    height: 9,
    borderRadius: 9,
    borderWidth: 1.5,
  },
  dayLabel: {
    fontSize: 9,
    lineHeight: 11,
    fontWeight: '700',
  },
});
