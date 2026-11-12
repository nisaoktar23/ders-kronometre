import type { AdKind } from './config';

/** Web'de AdMob yok; reklam alanları hiç çizilmez. */
export function getAdsModule(): null {
  return null;
}

export function adUnitId(_kind: AdKind): null {
  return null;
}
