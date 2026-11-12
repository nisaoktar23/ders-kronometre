/**
 * AdMob yapılandırması.
 *
 * YAYINA ÇIKMADAN ÖNCE:
 * 1. AdMob panelinde (https://apps.admob.com) iOS ve Android için uygulama oluştur.
 * 2. Uygulama kimliklerini (ca-app-pub-XXXX~YYYY) app.json → react-native-google-mobile-ads
 *    eklentisindeki `androidAppId` / `iosAppId` alanlarına yaz (şu an Google'ın test kimlikleri).
 * 3. Reklam birimi kimliklerini (ca-app-pub-XXXX/ZZZZ) aşağıya yaz.
 *
 * Geliştirme modunda (__DEV__) ya da kimlik boşken her zaman Google'ın test reklamları
 * kullanılır; kendi reklamına tıklayıp hesabının askıya alınma riski olmaz.
 */
export const AD_UNIT_IDS = {
  banner: { ios: '', android: '' },
  interstitial: { ios: '', android: '' },
} as const;

/** Geçiş reklamı kuralları: yalnızca odak seansı bitince (doğal mola anı) ve seyrek. */
export const INTERSTITIAL_POLICY = {
  enabled: true,
  /** Kaç tamamlanan pomodoroda bir gösterilebilir. */
  everyNthFocus: 2,
  /** İki geçiş reklamı arasında en az bu kadar süre olmalı. */
  minIntervalMs: 30 * 60 * 1000,
  /** Bir günde en fazla. */
  maxPerDay: 4,
} as const;

export type AdKind = keyof typeof AD_UNIT_IDS;
