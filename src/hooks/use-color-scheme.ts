import { useColorScheme as useSystemColorScheme } from 'react-native';

import { useColorSchemePreference } from '@/store/settings-store';

/** Kullanıcının tema tercihini (Sistem / Açık / Koyu) uygulanmış haliyle döndürür. */
export function useColorScheme(): 'light' | 'dark' {
  const system = useSystemColorScheme();
  const preference = useColorSchemePreference();
  if (preference !== 'system') return preference;
  return system === 'dark' ? 'dark' : 'light';
}
