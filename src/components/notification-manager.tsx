import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';

import {
  cancelDailyMotivation,
  configureNotifications,
  getPermissionState,
  notificationsSupported,
  requestPermission,
  scheduleDailyMotivation,
  serial,
  setPomodoroAlarms,
  type PomodoroAlarm,
} from '@/lib/notifications';
import { useSettings } from '@/store/settings-store';
import { POMODORO, useTimer } from '@/store/timer-store';

/**
 * Görünmez bileşen: yerel bildirimlerin takvimini güncel tutar.
 *
 * 1) Günlük motivasyon: ilk açılışta bir kez izin ister; ayar değişince, bugünkü hedef
 *    tamamlanınca ve uygulama arka plana geçerken / öne gelirken önümüzdeki 30 günü kurar.
 * 2) Pomodoro: çalışan fazın bitişini önceden kurar; telefon kilitliyken de haber verir.
 */
export function NotificationManager() {
  useDailyMotivation();
  usePomodoroAlarms();
  return null;
}

function useDailyMotivation() {
  const settings = useSettings();
  const timer = useTimer();
  const goalMet = timer.todayFocusSeconds >= timer.targetMinutes * 60;
  const ready = settings.hydrated && timer.hydrated;

  const { dailyReminder, reminderHour, reminderMinute, reminderPrompted, update } = settings;
  const latest = useRef({ dailyReminder, reminderHour, reminderMinute, reminderPrompted, goalMet, update });
  useEffect(() => {
    latest.current = { dailyReminder, reminderHour, reminderMinute, reminderPrompted, goalMet, update };
  });

  useEffect(() => {
    if (notificationsSupported) configureNotifications().catch(() => {});
  }, []);

  useEffect(() => {
    if (!ready || !notificationsSupported) return;

    const sync = () =>
      serial(async () => {
        const s = latest.current;
        if (!s.dailyReminder) {
          await cancelDailyMotivation();
          return;
        }
        let permission = await getPermissionState();
        if (permission === 'undetermined' && !s.reminderPrompted) {
          s.update({ reminderPrompted: true });
          permission = await requestPermission();
        }
        if (permission !== 'granted') return;
        await scheduleDailyMotivation({
          hour: s.reminderHour,
          minute: s.reminderMinute,
          skipToday: s.goalMet,
        });
      }).catch((error) => console.warn('[notifications] takvim güncellenemedi', error));

    sync();
    const sub = AppState.addEventListener('change', (status) => {
      if (status === 'active' || status === 'background') sync();
    });
    return () => sub.remove();
  }, [ready, dailyReminder, reminderHour, reminderMinute, goalMet]);
}

function usePomodoroAlarms() {
  const { hydrated, pomodoro } = useTimer();
  const { endsAt, phase, autoStartRest, completedToday, longBreakEnabled, longBreakMinutes, restMinutes, focusMinutes } =
    pomodoro;

  useEffect(() => {
    if (!hydrated || !notificationsSupported) return;

    const alarms: PomodoroAlarm[] = [];
    if (endsAt != null) {
      if (phase === 'focus') {
        // Bu odak bitince setin sonu mu? (uzun mola)
        const long = longBreakEnabled && (completedToday + 1) % POMODORO.setSize === 0;
        const breakMinutes = long ? longBreakMinutes : restMinutes;
        alarms.push({
          at: endsAt,
          title: long ? 'Bir seti bitirdin, harika!' : 'Odak seansı tamamlandı',
          body: autoStartRest
            ? `${breakMinutes} dakikalık ${long ? 'uzun ' : ''}molan başladı. Biraz uzaklaş, su iç.`
            : `${breakMinutes} dakikalık ${long ? 'uzun ' : ''}mola zamanı. Hazır olduğunda başlat.`,
        });
        if (autoStartRest) {
          alarms.push({
            at: endsAt + breakMinutes * 60_000,
            title: 'Mola bitti',
            body: `Yeni bir ${focusMinutes} dakikalık odak seansına hazır mısın?`,
          });
        }
      } else {
        alarms.push({
          at: endsAt,
          title: 'Mola bitti',
          body: `Yeni bir ${focusMinutes} dakikalık odak seansına hazır mısın?`,
        });
      }
    }

    serial(async () => {
      if (alarms.length > 0 && (await getPermissionState()) !== 'granted') return;
      await setPomodoroAlarms(alarms);
    }).catch((error) => console.warn('[notifications] pomodoro alarmı kurulamadı', error));
  }, [
    hydrated,
    endsAt,
    phase,
    autoStartRest,
    completedToday,
    longBreakEnabled,
    longBreakMinutes,
    restMinutes,
    focusMinutes,
  ]);
}
