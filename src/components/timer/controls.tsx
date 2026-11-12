import { LinearGradient } from 'expo-linear-gradient';
import type { AndroidSymbol, SFSymbol } from 'expo-symbols';
import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { AccentGradient, cardShadow, Radius, RestGradient, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Symbol = { ios: SFSymbol; android: AndroidSymbol };

type PrimaryButtonProps = {
  label: string;
  icon: Symbol;
  onPress: () => void;
  /** 0: turuncu odak, 1: turkuaz mola. Renkler yumuşak çapraz geçişle değişir. */
  tone?: 0 | 1;
};

export function PrimaryButton({ label, icon, onPress, tone = 0 }: PrimaryButtonProps) {
  const theme = useTheme();
  const t = useSharedValue(tone);

  useEffect(() => {
    t.value = withTiming(tone, { duration: 450 });
  }, [tone, t]);

  const restLayer = useAnimatedStyle(() => ({ opacity: t.value }));

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.primaryWrap, pressed && styles.pressed]}>
      {/* Dış katman: gölge (iOS'ta overflow:hidden gölgeyi keserdi). */}
      <View
        style={[
          styles.radius,
          { backgroundColor: tone === 0 ? theme.accent : theme.restStrong },
          cardShadow(tone === 0 ? theme.accent : theme.restStrong, 'glow'),
        ]}>
        {/* İç katman: iki gradyan üst üste, mola katmanının opaklığı animasyonlu. */}
        <View style={[styles.primary, styles.clip]}>
          <LinearGradient
            colors={AccentGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <Animated.View style={[StyleSheet.absoluteFill, restLayer]}>
            <LinearGradient
              colors={RestGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
          </Animated.View>
          <Icon ios={icon.ios} android={icon.android} size={19} color={theme.onAccent} />
          <ThemedText type="smallBold" style={{ color: theme.onAccent }}>
            {label}
          </ThemedText>
        </View>
      </View>
    </Pressable>
  );
}

type IconButtonProps = {
  icon: Symbol;
  label: string;
  onPress: () => void;
  disabled?: boolean;
};

export function IconButton({ icon, label, onPress, disabled }: IconButtonProps) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      style={({ pressed }) => [
        styles.iconBtn,
        { backgroundColor: theme.backgroundElement },
        disabled && styles.disabled,
        pressed && styles.pressed,
      ]}>
      <Icon ios={icon.ios} android={icon.android} size={18} color={theme.text} />
    </Pressable>
  );
}

export const PlayIcon: Symbol = { ios: 'play.fill', android: 'play_arrow' };
export const PauseIcon: Symbol = { ios: 'pause.fill', android: 'pause' };
export const ResetIcon: Symbol = { ios: 'arrow.counterclockwise', android: 'restart_alt' };
export const SkipIcon: Symbol = { ios: 'forward.end.fill', android: 'skip_next' };

export const controlStyles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignSelf: 'stretch',
    gap: Spacing.two,
  },
});

const styles = StyleSheet.create({
  primaryWrap: {
    flex: 1,
    borderRadius: Radius.pill,
  },
  primary: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
    paddingVertical: 16,
    borderRadius: Radius.pill,
  },
  radius: {
    borderRadius: Radius.pill,
  },
  clip: {
    overflow: 'hidden',
  },
  iconBtn: {
    width: 52,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.pill,
  },
  disabled: {
    opacity: 0.35,
  },
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
});
