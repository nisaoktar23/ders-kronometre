import { useEffect, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  interpolateColor,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, G } from 'react-native-svg';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

type TimerRingProps = {
  /** 0 → 1 */
  progress: number;
  /** 0: birinci ton (odak), 1: ikinci ton (mola). Arada yumuşak renk geçişi yapılır. */
  tone: 0 | 1;
  strokeColors: readonly [string, string];
  glowColors: readonly [string, string];
  trackColor: string;
  fillColor: string;
  size?: number;
  strokeWidth?: number;
  children?: ReactNode;
};

/** SVG ilerleme halkası; ilerleme ve faz rengi Reanimated ile UI thread'de animasyonlanır. */
export function TimerRing({
  progress,
  tone,
  strokeColors,
  glowColors,
  trackColor,
  fillColor,
  size = 236,
  strokeWidth = 10,
  children,
}: TimerRingProps) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const center = size / 2;

  const p = useSharedValue(progress);
  const t = useSharedValue(tone);

  useEffect(() => {
    const target = Math.min(1, Math.max(0, progress));
    // Halka başa sardığında (ör. yeni faz, sıfırlama, kronometre dakika turu) geri
    // doğru dönen bir animasyon yerine anında atla.
    if (target < p.value - 0.02) {
      p.value = target;
    } else {
      p.value = withTiming(target, { duration: 500 });
    }
  }, [progress, p]);

  useEffect(() => {
    t.value = withTiming(tone, { duration: 450 });
  }, [tone, t]);

  const ringProps = useAnimatedProps(() => ({
    strokeDashoffset: circumference * (1 - p.value),
    // Yuvarlak uç, ilerleme 0 iken tek bir nokta olarak görünmesin.
    strokeOpacity: p.value > 0.002 ? 1 : 0,
    stroke: interpolateColor(t.value, [0, 1], [strokeColors[0], strokeColors[1]]),
  }));

  const glowStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(t.value, [0, 1], [glowColors[0], glowColors[1]]),
  }));

  return (
    <View style={{ width: size + 20, height: size + 20, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View
        style={[styles.glow, { width: size + 20, height: size + 20, borderRadius: size }, glowStyle]}
      />
      <Svg width={size} height={size}>
        <Circle cx={center} cy={center} r={radius} fill={fillColor} />
        <Circle
          cx={center}
          cy={center}
          r={radius}
          stroke={trackColor}
          strokeWidth={strokeWidth}
          fill="none"
        />
        <G rotation={-90} origin={`${center}, ${center}`}>
          <AnimatedCircle
            cx={center}
            cy={center}
            r={radius}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={`${circumference} ${circumference}`}
            fill="none"
            animatedProps={ringProps}
          />
        </G>
      </Svg>
      <View style={[StyleSheet.absoluteFill, styles.center]} pointerEvents="box-none">
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  glow: {
    position: 'absolute',
    opacity: 0.8,
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
});
