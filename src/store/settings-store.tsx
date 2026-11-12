import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { Appearance, Platform } from 'react-native';

import { setHapticsEnabled } from '@/lib/haptics';
import { loadJSON, saveJSON, StorageKeys } from '@/lib/storage';

export type ColorSchemePreference = 'system' | 'light' | 'dark';

export type Settings = {
  haptics: boolean;
  /** Sayaç çalışırken ekranın kararmasını engelle. */
  keepAwake: boolean;
  colorScheme: ColorSchemePreference;
  /** Her gün motive edici bir cümleyle hatırlatma. */
  dailyReminder: boolean;
  reminderHour: number;
  reminderMinute: number;
  /** İzin penceresi ilk açılışta bir kez otomatik gösterildi mi. */
  reminderPrompted: boolean;
};

const DEFAULT_SETTINGS: Settings = {
  haptics: true,
  keepAwake: true,
  colorScheme: 'system',
  dailyReminder: true,
  reminderHour: 9,
  reminderMinute: 0,
  reminderPrompted: false,
};

type SettingsContextValue = Settings & {
  hydrated: boolean;
  update: (patch: Partial<Settings>) => void;
};

const SettingsContext = createContext<SettingsContextValue | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let cancelled = false;
    loadJSON<Partial<Settings>>(StorageKeys.settings).then((saved) => {
      if (cancelled) return;
      setSettings((current) => ({ ...current, ...saved }));
      setHydrated(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (hydrated) saveJSON(StorageKeys.settings, settings);
  }, [hydrated, settings]);

  useEffect(() => {
    setHapticsEnabled(settings.haptics);
  }, [settings.haptics]);

  // Native'de sistem bileşenleri (sekme çubuğu, klavye, modal) de seçilen temaya uysun.
  useEffect(() => {
    if (Platform.OS === 'web') return;
    Appearance.setColorScheme(settings.colorScheme === 'system' ? 'unspecified' : settings.colorScheme);
  }, [settings.colorScheme]);

  const value = useMemo<SettingsContextValue>(
    () => ({
      ...settings,
      hydrated,
      update: (patch) => setSettings((current) => ({ ...current, ...patch })),
    }),
    [settings, hydrated],
  );

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings, <SettingsProvider> içinde kullanılmalı');
  return ctx;
}

/** Provider dışında (ör. statik render) güvenli: tercih yoksa sistem varsayılır. */
export function useColorSchemePreference(): ColorSchemePreference {
  return useContext(SettingsContext)?.colorScheme ?? 'system';
}
