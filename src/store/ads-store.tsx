import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
// Yalnızca tip: derlemede silinir, Expo Go'da native modülü yüklemez.
import type { InterstitialAd } from 'react-native-google-mobile-ads';

import { INTERSTITIAL_POLICY } from '@/lib/ads/config';
import { adUnitId, getAdsModule } from '@/lib/ads/module';
import { dayKey } from '@/lib/time';
import { useTimer } from '@/store/timer-store';

type AdsContextValue = {
  /** Onay alındı ve SDK başlatıldı; reklam istenebilir. */
  ready: boolean;
  /** Kullanıcıya gizlilik tercihlerini değiştirme imkânı sunulmalı mı (AB/GDPR). */
  privacyOptionsRequired: boolean;
  showPrivacyOptions: () => Promise<void>;
};

const AdsContext = createContext<AdsContextValue>({
  ready: false,
  privacyOptionsRequired: false,
  showPrivacyOptions: async () => {},
});

/**
 * AdMob yaşam döngüsü:
 * 1. Google UMP ile gizlilik onayını topla (gerekliyse form gösterilir).
 * 2. Onay reklam istemeye izin veriyorsa SDK'yı başlat.
 * Expo Go ve web'de hiçbir şey yapmaz.
 */
export function AdsProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [privacyOptionsRequired, setPrivacyOptionsRequired] = useState(false);

  useEffect(() => {
    const ads = getAdsModule();
    if (!ads) return;
    let cancelled = false;

    (async () => {
      let canRequestAds = false;
      try {
        const info = await ads.AdsConsent.gatherConsent();
        canRequestAds = info.canRequestAds;
        setPrivacyOptionsRequired(
          info.privacyOptionsRequirementStatus === ads.AdsConsentPrivacyOptionsRequirementStatus.REQUIRED,
        );
      } catch (error) {
        // Ağ hatası vb.: önceki oturumdan kalan onay hâlâ geçerli olabilir.
        console.warn('[ads] onay bilgisi alınamadı', error);
        canRequestAds = await ads.AdsConsent.getConsentInfo()
          .then((info) => info.canRequestAds)
          .catch(() => false);
      }
      if (!canRequestAds || cancelled) return;
      await ads.default().initialize();
      if (!cancelled) setReady(true);
    })().catch((error) => console.warn('[ads] başlatılamadı', error));

    return () => {
      cancelled = true;
    };
  }, []);

  const value = useMemo<AdsContextValue>(
    () => ({
      ready,
      privacyOptionsRequired,
      showPrivacyOptions: async () => {
        const ads = getAdsModule();
        if (!ads) return;
        await ads.AdsConsent.showPrivacyOptionsForm().catch((error) =>
          console.warn('[ads] gizlilik formu açılamadı', error),
        );
      },
    }),
    [ready, privacyOptionsRequired],
  );

  return (
    <AdsContext.Provider value={value}>
      {children}
      {ready && <InterstitialController />}
    </AdsContext.Provider>
  );
}

export function useAds() {
  return useContext(AdsContext);
}

/**
 * Geçiş reklamı: yalnızca kullanıcı uygulamadayken bir odak seansı bittiğinde (mola anı)
 * ve INTERSTITIAL_POLICY sınırları içinde gösterilir. Odak sırasında asla gösterilmez.
 */
function InterstitialController() {
  const { phaseEvent } = useTimer();
  const adRef = useRef<InterstitialAd | null>(null);
  // day boş başlar; ilk kontrolde bugüne ayarlanır.
  const stats = useRef({ focusSinceLast: 0, lastShownAt: 0, day: '', shownToday: 0 });
  const activeSince = useRef(0);

  // Reklamı önceden yükle; kapandıktan sonra bir sonrakini hazırla.
  useEffect(() => {
    const ads = getAdsModule();
    const unitId = adUnitId('interstitial');
    if (!ads || !unitId || !INTERSTITIAL_POLICY.enabled) return;

    const ad = ads.InterstitialAd.createForAdRequest(unitId);
    adRef.current = ad;
    const offClosed = ad.addAdEventListener(ads.AdEventType.CLOSED, () => ad.load());
    const offError = ad.addAdEventListener(ads.AdEventType.ERROR, (error) =>
      console.warn('[ads] geçiş reklamı yüklenemedi', error),
    );
    ad.load();
    return () => {
      offClosed();
      offError();
      adRef.current = null;
    };
  }, []);

  // Uygulama yeni açıldıysa (ör. arka planda bitmiş bir faz) hemen reklam gösterme.
  useEffect(() => {
    activeSince.current = Date.now();
    const sub = AppState.addEventListener('change', (status) => {
      if (status === 'active') activeSince.current = Date.now();
    });
    return () => sub.remove();
  }, []);

  const eventId = phaseEvent?.id;
  const finished = phaseEvent?.finished;
  useEffect(() => {
    if (!eventId || finished !== 'focus' || !INTERSTITIAL_POLICY.enabled) return;
    const s = stats.current;
    const today = dayKey();
    if (s.day !== today) Object.assign(s, { day: today, shownToday: 0 });
    s.focusSinceLast += 1;

    const now = Date.now();
    const allowed =
      AppState.currentState === 'active' &&
      now - activeSince.current > 5000 &&
      s.focusSinceLast >= INTERSTITIAL_POLICY.everyNthFocus &&
      now - s.lastShownAt >= INTERSTITIAL_POLICY.minIntervalMs &&
      s.shownToday < INTERSTITIAL_POLICY.maxPerDay;
    const ad = adRef.current;
    if (!allowed || !ad?.loaded) return;

    // "Odak tamamlandı" kartı görünsün diye kısa bir gecikmeyle göster.
    const id = setTimeout(() => {
      ad.show()
        .then(() => {
          Object.assign(s, { focusSinceLast: 0, lastShownAt: Date.now(), shownToday: s.shownToday + 1 });
        })
        .catch((error) => console.warn('[ads] geçiş reklamı gösterilemedi', error));
    }, 1200);
    return () => clearTimeout(id);
  }, [eventId, finished]);

  return null;
}
