import { StyleSheet, View } from 'react-native';

import { controlStyles, IconButton, PauseIcon, PlayIcon, PrimaryButton, ResetIcon } from './controls';

import { ThemedText } from '@/components/themed-text';
import { TimerRing } from '@/components/ui/timer-ring';
import { useTheme } from '@/hooks/use-theme';
import { haptics } from '@/lib/haptics';
import { formatHMS } from '@/lib/time';
import { useTimer } from '@/store/timer-store';

export function StopwatchPanel() {
  const theme = useTheme();
  const { stopwatchSeconds, todayFocusSeconds, targetMinutes, running, actions } = useTimer();

  // Halka günlük hedefe göre dolar: bugünkü toplam odak / hedef.
  const goalProgress = targetMinutes > 0 ? Math.min(1, todayFocusSeconds / (targetMinutes * 60)) : 0;
  const goalPercent = Math.floor(goalProgress * 100);
  const goalReached = goalProgress >= 1;

  const label = running ? 'Duraklat' : stopwatchSeconds > 0 ? 'Devam Et' : 'Başlat';

  function handlePrimary() {
    haptics.impact();
    if (running) actions.pause();
    else actions.start();
  }

  return (
    <>
      <TimerRing
        progress={goalProgress}
        // Hedefe ulaşınca halka turuncudan turkuaza geçer.
        tone={goalReached ? 1 : 0}
        strokeColors={[theme.accent, theme.rest]}
        glowColors={[theme.accentSoft, theme.restSoft]}
        trackColor={theme.backgroundElement}
        fillColor={theme.background}>
        <ThemedText type="eyebrow" themeColor="textSecondary">
          Bu Oturum
        </ThemedText>
        <ThemedText style={[styles.digits, { color: theme.text }]} accessibilityRole="timer">
          {formatHMS(stopwatchSeconds)}
        </ThemedText>
        <View style={styles.statusRow}>
          <View
            style={[
              styles.dot,
              { backgroundColor: running ? theme.accent : theme.textSecondary, opacity: running ? 1 : 0.4 },
            ]}
          />
          <ThemedText type="small" themeColor="textSecondary">
            {running ? 'Çalışıyor' : stopwatchSeconds > 0 ? 'Duraklatıldı' : 'Başlamaya hazır'}
          </ThemedText>
        </View>
        <ThemedText
          type="smallBold"
          style={[styles.goal, { color: goalReached ? theme.restStrong : theme.accentStrong }]}
          accessibilityLabel={`Günlük hedefin yüzde ${goalPercent} tamamlandı`}>
          {goalReached ? 'Hedef tamamlandı' : `Hedefin %${goalPercent}`}
        </ThemedText>
      </TimerRing>

      <View style={controlStyles.row}>
        <PrimaryButton label={label} icon={running ? PauseIcon : PlayIcon} onPress={handlePrimary} />
        <IconButton
          icon={ResetIcon}
          label="Oturumu sıfırla"
          disabled={stopwatchSeconds === 0 && !running}
          onPress={() => {
            haptics.tap();
            actions.reset();
          }}
        />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  digits: {
    fontSize: 38,
    lineHeight: 46,
    fontWeight: '800',
    letterSpacing: 0.5,
    fontVariant: ['tabular-nums'],
  },
  goal: {
    fontSize: 12,
    lineHeight: 16,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 7,
  },
});
