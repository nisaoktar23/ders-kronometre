import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { adUnitId, getAdsModule } from '@/lib/ads/module';
import { useAds } from '@/store/ads-store';

const MAX_HEIGHT = 100;
const PLACEHOLDER_HEIGHT = 60;

/**
 * İçerik akışının sonunda, kart diliyle uyumlu banner alanı.
 * - Üstünde açıkça "Reklam" etiketi (AdMob politikası; içerikle karışmasın).
 * - Yüklenene kadar sabit yükseklikte sakin bir yer tutucu; düzen zıplamaz.
 * - Doluluk yoksa / hata olursa alan tamamen kaybolur, boş kutu kalmaz.
 * - Expo Go ve web'de hiç çizilmez.
 */
export function AdBanner() {
  const theme = useTheme();
  const { ready } = useAds();
  const [width, setWidth] = useState(0);
  const [status, setStatus] = useState<'loading' | 'loaded' | 'failed'>('loading');

  const ads = getAdsModule();
  const unitId = adUnitId('banner');
  if (!ready || !ads || !unitId || status === 'failed') return null;

  const { BannerAd, BannerAdSize } = ads;

  return (
    <Animated.View
      entering={FadeIn.duration(300)}
      style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      <View style={styles.labelRow}>
        <View style={[styles.label, { borderColor: theme.borderStrong }]}>
          <ThemedText style={[styles.labelText, { color: theme.textSecondary }]}>Reklam</ThemedText>
        </View>
      </View>

      <View
        onLayout={(e) => setWidth(Math.floor(e.nativeEvent.layout.width))}
        style={[styles.slot, status === 'loading' && { minHeight: PLACEHOLDER_HEIGHT }]}>
        {status === 'loading' && (
          <View
            style={[StyleSheet.absoluteFill, styles.placeholder, { backgroundColor: theme.backgroundElement }]}
          />
        )}
        {width > 0 && (
          <BannerAd
            // Genişlik değişirse (döndürme, tablet) uygun boyutta yeniden iste.
            key={width}
            unitId={unitId}
            size={BannerAdSize.INLINE_ADAPTIVE_BANNER}
            width={width}
            maxHeight={MAX_HEIGHT}
            onAdLoaded={() => setStatus('loaded')}
            onAdFailedToLoad={() => setStatus('failed')}
          />
        )}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: Spacing.two,
    gap: Spacing.two,
    marginTop: Spacing.two,
    overflow: 'hidden',
  },
  labelRow: {
    flexDirection: 'row',
    paddingHorizontal: Spacing.one,
  },
  label: {
    borderWidth: 1,
    borderRadius: Radius.pill,
    paddingHorizontal: 8,
    paddingVertical: 1,
  },
  labelText: {
    fontSize: 10,
    lineHeight: 14,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  slot: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.md,
    overflow: 'hidden',
  },
  placeholder: {
    borderRadius: Radius.md,
  },
});
