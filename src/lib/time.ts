/** Yerel saat dilimine göre `YYYY-MM-DD` anahtarı (gün değişimi cihaz saatine göre olur). */
export function dayKey(date: Date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDays(date: Date, days: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

const pad = (n: number) => String(n).padStart(2, '0');

/** 01:23:45 */
export function formatHMS(totalSeconds: number) {
  const s = Math.max(0, Math.floor(totalSeconds));
  return `${pad(Math.floor(s / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`;
}

/** 24:59 — Pomodoro geri sayımı için. */
export function formatMS(totalSeconds: number) {
  const s = Math.max(0, Math.ceil(totalSeconds));
  return `${pad(Math.floor(s / 60))}:${pad(s % 60)}`;
}

/** "2 sa 15 dk" / "45 dk" */
export function formatMinutes(totalMinutes: number) {
  const h = Math.floor(totalMinutes / 60);
  const m = Math.round(totalMinutes % 60);
  if (h <= 0) return `${m} dk`;
  if (m === 0) return `${h} sa`;
  return `${h} sa ${m} dk`;
}

/**
 * Canlı artan süre: bir saatin altında saniyeyi de gösterir ki kullanıcı
 * ilerlemeyi anında görsün; bir saatten sonra "1 sa 05 dk" biçimine geçer.
 */
export function formatLiveDuration(totalSeconds: number) {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (h > 0) return `${h} sa ${pad(m)} dk`;
  return `${m} dk ${pad(s % 60)} sn`;
}
