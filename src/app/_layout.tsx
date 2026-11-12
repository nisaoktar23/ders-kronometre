import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import AppTabs from '@/components/app-tabs';
import { ErrorScreen } from '@/components/error-screen';
import { NotificationManager } from '@/components/notification-manager';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { AdsProvider } from '@/store/ads-store';
import { SettingsProvider, useSettings } from '@/store/settings-store';
import { TasksProvider, useTasks } from '@/store/tasks-store';
import { TimerProvider, useTimer } from '@/store/timer-store';

SplashScreen.preventAutoHideAsync();

/** Beklenmedik hatalarda teknik ekran yerine uygulamaya uygun bir ekran göster. */
export { ErrorScreen as ErrorBoundary };

export default function RootLayout() {
  return (
    <SettingsProvider>
      <TimerProvider>
        <TasksProvider>
          <AdsProvider>
            <ThemedRoot />
          </AdsProvider>
        </TasksProvider>
      </TimerProvider>
    </SettingsProvider>
  );
}

/** Tema tercihi ayarlardan geldiği için SettingsProvider'ın içinde olmalı. */
function ThemedRoot() {
  const colorScheme = useColorScheme();

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <StatusBar style={colorScheme === 'dark' ? 'light' : 'dark'} />
      <NotificationManager />
      <SplashGate />
      <AppTabs />
    </ThemeProvider>
  );
}

/**
 * Açılış ekranı, kayıtlı veriler yüklenene kadar ekranda kalır. Zamanlayıcıya abone
 * olduğu için ayrı bileşende: sayacın her tiki sekme çubuğunu yeniden çizdirmesin.
 */
function SplashGate() {
  const settings = useSettings();
  const timer = useTimer();
  const tasks = useTasks();
  return <AnimatedSplashOverlay ready={settings.hydrated && timer.hydrated && tasks.hydrated} />;
}
