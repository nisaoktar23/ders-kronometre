import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  FadeInDown,
  FadeOutUp,
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import {
  controlStyles,
  IconButton,
  PauseIcon,
  PlayIcon,
  PrimaryButton,
  ResetIcon,
  SkipIcon,
} from './controls';

import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { TimerRing } from '@/components/ui/timer-ring';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { haptics } from '@/lib/haptics';
import { formatMS } from '@/lib/time';
import { POMODORO, useTimer } from '@/store/timer-store';

export function PomodoroPanel() {
  const theme = useTheme();
  const { pomodoro, phaseEvent, actions } = useTimer();
  const { phase, running, remainingSeconds, progress, completedToday, pristine } = pomodoro;
  const focusMin = pomodoro.focusMinutes;
  // Uzun moladaysa mola süresi uzun mola süresidir.
  const restMin = pomodoro.isLongBreak ? pomodoro.longBreakMinutes : pomodoro.restMinutes;
  const isLong = pomodoro.isLongBreak;

  const isRest = phase === 'rest';
  const tone: 0 | 1 = isRest ? 1 : 0;
  const phaseColor = isRest ? theme.rest : theme.accent;
  const phaseStrong = isRest ? theme.restStrong : theme.accentStrong;

  const label = running
    ? 'Duraklat'
    : pristine
      ? isRest
        ? 'Molayı Başlat'
        : 'Odağı Başlat'
      : 'Devam Et';

  const statusText = running
    ? isRest
      ? 'Nefes al, biraz esne'
      : 'Akışta kal, odaklan'
    : pristine
      ? `${Math.round(pomodoro.durationSeconds / 60)} dakika`
      : 'Duraklatıldı';

  // Bir set (4 pomodoro) içinde kaçıncı adımda olunduğu.
  const inSet = completedToday % POMODORO.setSize;
  // 4. odak bittiğinde mola boyunca seti dolu göster; sonraki odakla yeni set başlar.
  const filledDots = completedToday > 0 && inSet === 0 && isRest ? POMODORO.setSize : inSet;

  function handlePrimary() {
    haptics.impact();
    if (running) actions.pause();
    else actions.start();
  }

  return (
    <>
      <PhasePill isRest={isRest} isLong={isLong} />

      {phaseEvent && (
        <Animated.View
          key={phaseEvent.id}
          entering={FadeInDown.duration(320)}
          exiting={FadeOutUp.duration(200)}
          style={[styles.banner, { backgroundColor: isRest ? theme.restSoft : theme.accentSoft }]}>
          <Icon
            ios={phaseEvent.finished === 'focus' ? 'checkmark.seal.fill' : 'bolt.fill'}
            android={phaseEvent.finished === 'focus' ? 'verified' : 'bolt'}
            size={22}
            color={phaseStrong}
          />
          <View style={styles.bannerText}>
            <ThemedText type="smallBold" style={{ color: phaseStrong }}>
              {phaseEvent.finished === 'focus'
                ? isLong
                  ? 'Bir seti bitirdin, harika!'
                  : 'Odak seansı tamamlandı!'
                : 'Mola bitti'}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {phaseEvent.finished === 'focus'
                ? pomodoro.autoStartRest
                  ? `${restMin} dakikalık ${isLong ? 'uzun ' : ''}molan başladı. Biraz uzaklaş.`
                  : `${restMin} dakikalık ${isLong ? 'uzun ' : ''}mola zamanı. Hazır olduğunda başlat.`
                : `Yeni bir ${focusMin} dakikalık odak seansına hazır mısın?`}
            </ThemedText>
          </View>
          <Pressable
            onPress={actions.dismissPhaseEvent}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel="Bildirimi kapat">
            <Icon ios="xmark" android="close" size={16} color={theme.textSecondary} />
          </Pressable>
        </Animated.View>
      )}

      <TimerRing
        progress={progress}
        tone={tone}
        strokeColors={[theme.accent, theme.rest]}
        glowColors={[theme.accentSoft, theme.restSoft]}
        trackColor={theme.backgroundElement}
        fillColor={theme.background}>
        <ThemedText type="eyebrow" style={{ color: phaseColor }}>
          {isRest ? (isLong ? 'Uzun Mola' : 'Mola') : 'Odak'}
        </ThemedText>
        <ThemedText style={[styles.digits, { color: theme.text }]} accessibilityRole="timer">
          {formatMS(remainingSeconds)}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {statusText}
        </ThemedText>
      </TimerRing>

      <View style={styles.cycleRow} accessibilityLabel={`Bugün ${completedToday} pomodoro tamamlandı`}>
        <View style={styles.cycleDots}>
          {Array.from({ length: POMODORO.setSize }, (_, i) => {
            const filled = i < filledDots;
            const current = i === filledDots && !isRest;
            return (
              <View
                key={i}
                style={[
                  styles.cycleDot,
                  {
                    backgroundColor: filled ? theme.accent : theme.backgroundElement,
                    borderColor: current ? theme.accent : 'transparent',
                  },
                ]}
              />
            );
          })}
        </View>
        <ThemedText type="small" themeColor="textSecondary">
          Bugün <ThemedText type="smallBold">{completedToday}</ThemedText> pomodoro
        </ThemedText>
      </View>

      <View style={controlStyles.row}>
        <PrimaryButton
          label={label}
          icon={running ? PauseIcon : PlayIcon}
          tone={tone}
          onPress={handlePrimary}
        />
        <IconButton
          icon={ResetIcon}
          label="Fazı sıfırla"
          disabled={pristine && !running}
          onPress={() => {
            haptics.tap();
            actions.reset();
          }}
        />
        <IconButton
          icon={SkipIcon}
          label={isRest ? 'Molayı atla' : 'Odağı atla'}
          onPress={() => {
            haptics.tap();
            actions.skipPhase();
          }}
        />
      </View>
    </>
  );
}

/** Odak ↔ Mola durum göstergesi; renk ve ikon yumuşak geçişle değişir. */
function PhasePill({ isRest, isLong }: { isRest: boolean; isLong: boolean }) {
  const theme = useTheme();
  const t = useSharedValue(isRest ? 1 : 0);

  useEffect(() => {
    t.value = withTiming(isRest ? 1 : 0, { duration: 450 });
  }, [isRest, t]);

  const pillStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(t.value, [0, 1], [theme.accentSoft, theme.restSoft]),
  }));

  const color = isRest ? theme.restStrong : theme.accentStrong;

  return (
    <Animated.View style={[styles.phasePill, pillStyle]}>
      <Animated.View key={isRest ? 'rest' : 'focus'} entering={FadeInDown.duration(260)} style={styles.phaseInner}>
        <Icon
          ios={isRest ? 'cup.and.saucer.fill' : 'brain.head.profile'}
          android={isRest ? 'coffee' : 'psychology'}
          size={15}
          color={color}
        />
        <ThemedText type="smallBold" style={{ color }}>
          {isRest ? (isLong ? 'Uzun mola zamanı' : 'Mola zamanı') : 'Odak zamanı'}
        </ThemedText>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  phasePill: {
    borderRadius: Radius.pill,
    paddingVertical: 7,
    paddingHorizontal: 14,
  },
  phaseInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  banner: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.three,
    borderRadius: Radius.md,
  },
  bannerText: {
    flex: 1,
    gap: 2,
  },
  digits: {
    fontSize: 48,
    lineHeight: 56,
    fontWeight: '800',
    letterSpacing: 0.5,
    fontVariant: ['tabular-nums'],
  },
  cycleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  cycleDots: {
    flexDirection: 'row',
    gap: 6,
  },
  cycleDot: {
    width: 10,
    height: 10,
    borderRadius: 10,
    borderWidth: 2,
  },
});
