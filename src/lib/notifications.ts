import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Linking, Platform } from 'react-native';

import { COMEBACK_MESSAGE, messageForDay, titleForHour } from '@/lib/motivation';
import { addDays, dayKey } from '@/lib/time';

export const notificationsSupported = Platform.OS === 'ios' || Platform.OS === 'android';

const CHANNEL_ID = 'daily-motivation';
const ID_PREFIX = 'motivation-';
const POMODORO_CHANNEL_ID = 'pomodoro';
const POMODORO_PREFIX = 'pomodoro-';
/** Kaç gün ileriye planlanır. iOS en fazla 64 bekleyen yerel bildirime izin verir. */
const DAYS_AHEAD = 30;

export type PermissionState = 'granted' | 'denied' | 'undetermined' | 'unsupported';

let configured = false;

/** Uygulama açıkken gelen bildirim de banner olarak görünsün; Android kanalı hazır olsun. */
export async function configureNotifications() {
  if (!notificationsSupported || configured) return;
  configured = true;
  Notifications.setNotificationHandler({
    handleNotification: async (notification) => {
      // Uygulama açıkken Pomodoro faz bitişini ekrandaki kart zaten gösterir.
      const inApp = notification.request.content.data?.type === 'pomodoro';
      return {
        shouldShowBanner: !inApp,
        shouldShowList: !inApp,
        shouldPlaySound: !inApp,
        shouldSetBadge: false,
      };
    },
  });
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Günlük motivasyon',
      description: 'Her gün seçtiğin saatte gelen motive edici hatırlatma',
      importance: AndroidImportance.DEFAULT,
      lightColor: '#FF7A1A',
    });
    await Notifications.setNotificationChannelAsync(POMODORO_CHANNEL_ID, {
      name: 'Pomodoro',
      description: 'Odak ve mola süreleri bittiğinde haber verir',
      importance: AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 150, 250],
      lightColor: '#FF7A1A',
    });
  }
}

export async function getPermissionState(): Promise<PermissionState> {
  if (!notificationsSupported) return 'unsupported';
  const { status } = await Notifications.getPermissionsAsync();
  if (status === Notifications.PermissionStatus.GRANTED) return 'granted';
  if (status === Notifications.PermissionStatus.UNDETERMINED) return 'undetermined';
  return 'denied';
}

/** Bildirim işlemlerini sıraya koyar; iptal/planlama adımları birbirine karışmaz. */
let queue: Promise<unknown> = Promise.resolve();
export function serial<T>(task: () => Promise<T>): Promise<T> {
  const run = queue.then(task, task);
  queue = run.catch(() => {});
  return run;
}

/** İzin henüz sorulmadıysa sistem penceresini gösterir. */
export async function requestPermission(): Promise<PermissionState> {
  if (!notificationsSupported) return 'unsupported';
  await configureNotifications(); // Android 13+: izin penceresi için kanal önceden var olmalı
  const current = await Notifications.getPermissionsAsync();
  if (current.status === Notifications.PermissionStatus.GRANTED) return 'granted';
  if (!current.canAskAgain) return 'denied';
  const result = await Notifications.requestPermissionsAsync({
    ios: { allowAlert: true, allowSound: true, allowBadge: false },
  });
  return result.status === Notifications.PermissionStatus.GRANTED ? 'granted' : 'denied';
}

export function openSystemSettings() {
  Linking.openSettings().catch(() => {});
}

async function cancelMotivation() {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    scheduled
      .filter((n) => n.identifier.startsWith(ID_PREFIX))
      .map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)),
  );
}

type ScheduleOptions = {
  hour: number;
  minute: number;
  /** Bugünkü hedef zaten tamamlandıysa bugünün hatırlatmasını atla. */
  skipToday: boolean;
};

/**
 * Önümüzdeki günlerin her birine farklı bir cümleyle tek seferlik bildirim kurar.
 * Uygulama açılmasa bile bildirimler cihazın kendi takviminden gelir; uygulama her
 * açılıp kapandığında takvim yeniden kurulduğu için pencere sürekli ileri kayar.
 * Takvimin son günü, uzun süredir girilmediğini varsayan bir "geri dön" mesajıdır.
 */
export async function scheduleDailyMotivation({ hour, minute, skipToday }: ScheduleOptions) {
  if (!notificationsSupported) return 0;
  await configureNotifications();
  await cancelMotivation();

  const now = new Date();
  const epochDay = (d: Date) => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000);
  let count = 0;

  for (let i = 0; i <= DAYS_AHEAD; i++) {
    const date = addDays(now, i);
    date.setHours(hour, minute, 0, 0);
    if (date.getTime() <= now.getTime() + 60_000) continue; // saati geçmiş bugün
    if (i === 0 && skipToday) continue;

    const isLast = i === DAYS_AHEAD;
    await Notifications.scheduleNotificationAsync({
      identifier: `${ID_PREFIX}${dayKey(date)}`,
      content: {
        title: isLast ? 'Seni özledik' : titleForHour(hour),
        body: isLast ? COMEBACK_MESSAGE : messageForDay(epochDay(date)),
        sound: 'default',
        data: { type: 'daily-motivation' },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date,
        channelId: CHANNEL_ID,
      },
    });
    count++;
  }
  return count;
}

export async function cancelDailyMotivation() {
  if (!notificationsSupported) return;
  await cancelMotivation();
}

export type PomodoroAlarm = { at: number; title: string; body: string };

/**
 * Çalışan Pomodoro fazının bitişini (ve otomatik mola açıksa molanın bitişini) önceden
 * cihaz takvimine kurar: telefon kilitliyken veya uygulama arka plandayken de haber verir.
 * Boş liste verilirse bekleyen Pomodoro bildirimleri iptal edilir.
 */
export async function setPomodoroAlarms(alarms: PomodoroAlarm[]) {
  if (!notificationsSupported) return;
  await configureNotifications();
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    scheduled
      .filter((n) => n.identifier.startsWith(POMODORO_PREFIX))
      .map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)),
  );
  const now = Date.now();
  for (const [i, alarm] of alarms.entries()) {
    if (alarm.at <= now + 1000) continue;
    await Notifications.scheduleNotificationAsync({
      identifier: `${POMODORO_PREFIX}${i}`,
      content: {
        title: alarm.title,
        body: alarm.body,
        sound: 'default',
        data: { type: 'pomodoro' },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: new Date(alarm.at),
        channelId: POMODORO_CHANNEL_ID,
      },
    });
  }
}
