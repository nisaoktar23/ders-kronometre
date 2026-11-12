import { useSyncExternalStore } from 'react';
import { useColorScheme as useSystemColorScheme } from 'react-native';

import { useColorSchemePreference } from '@/store/settings-store';

const noopSubscribe = () => () => {};

/**
 * Statik render (SSR) sırasında her zaman 'light' döner; istemcide hidrasyondan sonra
 * gerçek sistem teması ve kullanıcı tercihi uygulanır.
 */
export function useColorScheme(): 'light' | 'dark' {
  const isClient = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
  const system = useSystemColorScheme();
  const preference = useColorSchemePreference();

  if (!isClient) return 'light';
  if (preference !== 'system') return preference;
  return system === 'dark' ? 'dark' : 'light';
}
