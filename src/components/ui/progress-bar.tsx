import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { AccentGradient, Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type ProgressBarProps = {
  /** 0 → 1 */
  progress: number;
  height?: number;
  colors?: readonly [string, string, ...string[]];
  accessibilityLabel?: string;
};

export function ProgressBar({
  progress,
  height = 12,
  colors = AccentGradient,
  accessibilityLabel,
}: ProgressBarProps) {
  const theme = useTheme();
  const [trackWidth, setTrackWidth] = useState(0);
  const value = useSharedValue(0);
  const clamped = Math.min(1, Math.max(0, progress));

  useEffect(() => {
    value.value = withTiming(clamped, { duration: 450 });
  }, [clamped, value]);

  const fillStyle = useAnimatedStyle(() => ({
    width: trackWidth * value.value,
  }));

  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(clamped * 100) }}
      onLayout={(e) => setTrackWidth(e.nativeEvent.layout.width)}
      style={[styles.track, { height, backgroundColor: theme.backgroundElement }]}>
      <Animated.View style={[styles.fill, fillStyle]}>
        <LinearGradient
          colors={colors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.gloss} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    borderRadius: Radius.pill,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: Radius.pill,
    overflow: 'hidden',
  },
  gloss: {
    position: 'absolute',
    top: 1,
    left: 4,
    right: 4,
    height: 3,
    borderRadius: Radius.pill,
    backgroundColor: 'rgba(255,255,255,0.35)',
  },
});
