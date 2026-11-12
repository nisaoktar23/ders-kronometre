import { addDays, dayKey } from '@/lib/time';
import { ACTIVE_DAY_MS, type Session, type TimerRecords } from '@/store/timer-store';

export type DayStat = {
  key: string;
  date: Date;
  focusSeconds: number;
  pomodoros: number;
  targetMinutes: number;
  metGoal: boolean;
  isToday: boolean;
};

/** Bugün dahil, geriye doğru `count` günlük seri (eskiden yeniye sıralı). */
export function buildDays(
  records: TimerRecords,
  currentTarget: number,
  count: number,
  today = new Date(),
  offsetDays = 0,
): DayStat[] {
  const end = addDays(today, -offsetDays);
  return Array.from({ length: count }, (_, i) => {
    const date = addDays(end, i - (count - 1));
    const key = dayKey(date);
    const focusSeconds = Math.floor((records.focusLog[key] ?? 0) / 1000);
    // Geçmiş günler o günkü hedefle ölçülür; kayıt yoksa güncel hedef varsayılır.
    const targetMinutes = records.dailyTargets[key] ?? currentTarget;
    return {
      key,
      date,
      focusSeconds,
      pomodoros: records.pomodoroLog[key] ?? 0,
      targetMinutes,
      metGoal: focusSeconds >= targetMinutes * 60,
      isToday: offsetDays === 0 && i === count - 1,
    };
  });
}

export function summarize(days: DayStat[]) {
  const total = days.reduce((sum, d) => sum + d.focusSeconds, 0);
  const activeDays = days.filter((d) => d.focusSeconds * 1000 >= ACTIVE_DAY_MS).length;
  const best = days.reduce<DayStat | null>(
    (top, d) => (d.focusSeconds > (top?.focusSeconds ?? 0) ? d : top),
    null,
  );
  return {
    totalSeconds: total,
    averageSeconds: days.length ? Math.round(total / days.length) : 0,
    activeDays,
    goalDays: days.filter((d) => d.metGoal).length,
    pomodoros: days.reduce((sum, d) => sum + d.pomodoros, 0),
    best,
  };
}

/** Kayıtlardaki en uzun ardışık aktif gün sayısı. */
export function longestStreak(focusLog: Record<string, number>) {
  const activeKeys = Object.keys(focusLog)
    .filter((k) => focusLog[k] >= ACTIVE_DAY_MS)
    .sort();
  let best = 0;
  let run = 0;
  let prev: string | null = null;
  for (const key of activeKeys) {
    if (prev) {
      const [y, m, d] = prev.split('-').map(Number);
      run = dayKey(addDays(new Date(y, m - 1, d), 1)) === key ? run + 1 : 1;
    } else {
      run = 1;
    }
    best = Math.max(best, run);
    prev = key;
  }
  return best;
}

export const DAY_PARTS = [
  { key: 'morning', label: 'Sabah', range: '05–12' },
  { key: 'afternoon', label: 'Öğleden sonra', range: '12–17' },
  { key: 'evening', label: 'Akşam', range: '17–22' },
  { key: 'night', label: 'Gece', range: '22–05' },
] as const;

function dayPartOf(hour: number) {
  if (hour >= 5 && hour < 12) return 0;
  if (hour >= 12 && hour < 17) return 1;
  if (hour >= 17 && hour < 22) return 2;
  return 3;
}

/** Seansların başlangıç saatine göre gün içi dağılımı (saniye). */
export function dayPartDistribution(sessions: Session[], fromKey: string) {
  const totals = [0, 0, 0, 0];
  for (const s of sessions) {
    const start = new Date(s.startedAt);
    if (dayKey(start) < fromKey) continue;
    totals[dayPartOf(start.getHours())] += s.focusMs / 1000;
  }
  return DAY_PARTS.map((part, i) => ({ ...part, seconds: Math.round(totals[i]) }));
}
