import { Image } from 'expo-image';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, Keyframe } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

const DURATION = 600;
/** Veriler bu sürede yüklenemezse açılış yine de kapanır (takılı kalmasın). */
const MAX_WAIT_MS = 3000;
/** app.json → expo-splash-screen ile birebir aynı olmalı ki geçiş fark edilmesin. */
const SPLASH_BACKGROUND = '#0E0D0C';
const SPLASH_IMAGE_SIZE = 200;

const fadeOut = new Keyframe({
  0: { opacity: 1, transform: [{ scale: 1 }] },
  25: { opacity: 1, transform: [{ scale: 1 }] },
  100: { opacity: 0, transform: [{ scale: 1.08 }], easing: Easing.out(Easing.cubic) },
});

/**
 * Native açılış ekranının üstüne aynı görünümde bir katman çizer. Kayıtlı veriler
 * (ayarlar, sayaç, görevler) yüklenene kadar bekler; böylece kullanıcı varsayılan
 * değerlerin "zıpladığını" veya yanlış temanın yanıp söndüğünü görmez.
 */
export function AnimatedSplashOverlay({ ready }: { ready: boolean }) {
  const [laidOut, setLaidOut] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const [animate, setAnimate] = useState(false);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const id = setTimeout(() => setTimedOut(true), MAX_WAIT_MS);
    return () => clearTimeout(id);
  }, []);

  const canHide = laidOut && (ready || timedOut);
  useEffect(() => {
    if (!canHide) return;
    SplashScreen.hideAsync().finally(() => setAnimate(true));
  }, [canHide]);

  if (!visible) return null;

  const image = (
    <Image
      style={styles.image}
      source={require('@/assets/images/splash-icon.png')}
      contentFit="contain"
    />
  );

  return animate ? (
    <Animated.View
      pointerEvents="none"
      entering={fadeOut.duration(DURATION).withCallback((finished) => {
        'worklet';
        if (finished) scheduleOnRN(setVisible, false);
      })}
      style={styles.overlay}>
      {image}
    </Animated.View>
  ) : (
    <View onLayout={() => setLaidOut(true)} style={styles.overlay}>
      {image}
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: SPLASH_BACKGROUND,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
  },
  image: {
    width: SPLASH_IMAGE_SIZE,
    height: SPLASH_IMAGE_SIZE,
  },
});
