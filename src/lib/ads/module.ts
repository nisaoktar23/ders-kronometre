import Constants, { ExecutionEnvironment } from 'expo-constants';
import { Platform } from 'react-native';

import { AD_UNIT_IDS, type AdKind } from './config';

type AdsModule = typeof import('react-native-google-mobile-ads');

let cached: AdsModule | null | undefined;

/**
 * Reklam modülünü güvenle yükler. Expo Go'da native modül bulunmadığı için doğrudan
 * import uygulamayı çökertir; burada yalnızca development / store build'lerinde yüklenir.
 */
export function getAdsModule(): AdsModule | null {
  if (cached !== undefined) return cached;
  if (Constants.executionEnvironment === ExecutionEnvironment.StoreClient) {
    cached = null; // Expo Go
    return cached;
  }
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    cached = require('react-native-google-mobile-ads') as AdsModule;
  } catch (error) {
    console.warn('[ads] reklam modülü yüklenemedi', error);
    cached = null;
  }
  return cached;
}

export function adUnitId(kind: AdKind): string | null {
  const ads = getAdsModule();
  if (!ads) return null;
  const real = Platform.OS === 'ios' ? AD_UNIT_IDS[kind].ios : AD_UNIT_IDS[kind].android;
  if (__DEV__ || !real) {
    return kind === 'banner' ? ads.TestIds.ADAPTIVE_BANNER : ads.TestIds.INTERSTITIAL;
  }
  return real;
}
