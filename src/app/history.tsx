import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut, LinearTransition } from 'react-native-reanimated';

import { Icon } from '@/components/icon';
import { EmptyStateCard, Screen, ScreenHeader } from '@/components/screen-shell';
import { ThemedText } from '@/components/themed-text';
import { Card } from '@/components/ui/card';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { confirm } from '@/lib/confirm';
import { haptics } from '@/lib/haptics';
import { addDays, dayKey, formatLiveDuration } from '@/lib/time';
import { useTimer, type Session } from '@/store/timer-store';

const PAGE_SIZE = 10;
const longDate = new Intl.DateTimeFormat('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' });
const clock = new Intl.DateTimeFormat('tr-TR', { hour: '2-digit', minute: '2-digit' });

const MODE_ICON = {
  stopwatch: { ios: 'stopwatch.fill', android: 'timer' },
  pomodoro: { ios: 'timer', android: 'hourglass_top' },
} as const;

function dayLabel(key: string) {
  const today = dayKey();
  if (key === today) return 'Bugün';
  if (key === dayKey(addDays(new Date(), -1))) return 'Dün';
  const [y, m, d] = key.split('-').map(Number);
  return longDate.format(new Date(y, m - 1, d));
}

/** Ana ekrandaki "Tamamlanan" ile aynı biçim: saatin altında saniyeyle birlikte. */
function durationText(ms: number) {
  return formatLiveDuration(ms / 1000);
}

export default function HistoryScreen() {
  const theme = useTheme();
  const { hydrated, records, targetMinutes, running, actions } = useTimer();
  const [pages, setPages] = useState(1);

  // Gün → seanslar (yeniden eskiye)
  const byDay = new Map<string, Session[]>();
  for (const s of records.sessions) {
    const key = dayKey(new Date(s.startedAt));
    const list = byDay.get(key) ?? [];
    list.push(s);
    byDay.set(key, list);
  }
  const allDays = Array.from(
    new Set([...Object.keys(records.focusLog).filter((k) => records.focusLog[k] > 0), ...byDay.keys()]),
  ).sort((a, b) => (a < b ? 1 : -1));
  const visibleDays = allDays.slice(0, pages * PAGE_SIZE);
  const live = running ? records.currentSession : null;

  async function handleDelete(session: Session) {
    const ok = await confirm({
      title: 'Seans silinsin mi?',
      message: `${durationText(session.focusMs)} süren bu seans geçmişten ve günlük toplamdan çıkarılacak.`,
      confirmLabel: 'Sil',
      destructive: true,
    });
    if (ok) {
      haptics.impact();
      actions.deleteSession(session.id);
    }
  }

  return (
    <Screen>
      <ScreenHeader
        icon={{ ios: 'clock.arrow.circlepath', android: 'history' }}
        title="Geçmiş"
        subtitle="Tamamladığın çalışma seansları gün gün"
      />

      {live && (
        <Animated.View entering={FadeIn} exiting={FadeOut}>
          <Card style={[styles.liveCard, { borderColor: theme.accent }]}>
            <View style={[styles.sessionIcon, { backgroundColor: theme.accentSoft }]}>
              <Icon {...MODE_ICON[live.mode]} size={16} color={theme.accent} />
            </View>
            <View style={styles.sessionText}>
              <View style={styles.liveLabel}>
                <View style={[styles.liveDot, { backgroundColor: theme.accent }]} />
                <ThemedText type="eyebrow" style={{ color: theme.accentStrong }}>
                  Şu an çalışıyor
                </ThemedText>
              </View>
              <ThemedText type="small" themeColor="textSecondary">
                {clock.format(live.startedAt)} itibarıyla · {live.mode === 'pomodoro' ? 'Pomodoro' : 'Kronometre'}
              </ThemedText>
            </View>
            <ThemedText type="smallBold" style={styles.tabular}>
              {formatLiveDuration(live.focusMs / 1000)}
            </ThemedText>
          </Card>
        </Animated.View>
      )}

      {hydrated && allDays.length === 0 && !live && (
        <EmptyStateCard
          fill={false}
          icon={{ ios: 'tray.fill', android: 'inventory_2' }}
          title="Henüz geçmiş yok"
          subtitle="Sayaçtan bir oturum başlatıp duraklattığında seansların burada listelenecek."
        />
      )}

      {visibleDays.map((key) => {
        const sessions = (byDay.get(key) ?? []).slice().sort((a, b) => b.startedAt - a.startedAt);
        const totalMs = records.focusLog[key] ?? 0;
        const target = records.dailyTargets[key] ?? targetMinutes;
        const met = totalMs >= target * 60000;
        const pomodoros = records.pomodoroLog[key] ?? 0;

        return (
          <Animated.View key={key} layout={LinearTransition} entering={FadeIn} style={styles.group}>
            <View style={styles.groupHeader}>
              <View style={styles.groupTitle}>
                <ThemedText type="smallBold">{dayLabel(key)}</ThemedText>
                <ThemedText type="small" themeColor="textSecondary" style={styles.groupMeta}>
                  {sessions.length} seans{pomodoros > 0 ? ` · ${pomodoros} pomodoro` : ''}
                </ThemedText>
              </View>
              <View
                style={[styles.totalPill, { backgroundColor: met ? theme.restSoft : theme.accentSoft }]}
                accessibilityLabel={`Toplam ${durationText(totalMs)}${met ? ', hedef tuttu' : ''}`}>
                {met && <Icon ios="checkmark" android="check" size={12} color={theme.restStrong} />}
                <ThemedText type="smallBold" style={{ color: met ? theme.restStrong : theme.accentStrong }}>
                  {durationText(totalMs)}
                </ThemedText>
              </View>
            </View>

            <Card style={styles.groupCard}>
              {sessions.length === 0 ? (
                <ThemedText type="small" themeColor="textSecondary" style={styles.noDetail}>
                  Bu gün için ayrıntılı seans kaydı yok.
                </ThemedText>
              ) : (
                sessions.map((session, i) => (
                  <Animated.View key={session.id} layout={LinearTransition} exiting={FadeOut.duration(150)}>
                    {i > 0 && <View style={[styles.divider, { backgroundColor: theme.border }]} />}
                    <SessionRow session={session} onDelete={() => handleDelete(session)} />
                  </Animated.View>
                ))
              )}
            </Card>
          </Animated.View>
        );
      })}

      {allDays.length > visibleDays.length && (
        <Pressable
          onPress={() => setPages((p) => p + 1)}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.moreBtn,
            { backgroundColor: theme.backgroundElement },
            pressed && styles.pressed,
          ]}>
          <ThemedText type="smallBold" style={{ color: theme.accentStrong }}>
            Daha eski günleri göster
          </ThemedText>
        </Pressable>
      )}
    </Screen>
  );
}

function SessionRow({ session, onDelete }: { session: Session; onDelete: () => void }) {
  const theme = useTheme();
  const isPomodoro = session.mode === 'pomodoro';

  return (
    <View style={styles.sessionRow}>
      <View style={[styles.sessionIcon, { backgroundColor: theme.accentSoft }]}>
        <Icon {...MODE_ICON[session.mode]} size={16} color={theme.accent} />
      </View>
      <View style={styles.sessionText}>
        <ThemedText type="smallBold" style={styles.tabular}>
          {clock.format(session.startedAt)} – {clock.format(session.endedAt)}
        </ThemedText>
        <View style={styles.sessionMeta}>
          <ThemedText type="small" themeColor="textSecondary">
            {isPomodoro ? 'Pomodoro' : 'Kronometre'}
          </ThemedText>
          {isPomodoro && session.completed && (
            <View style={[styles.tag, { backgroundColor: theme.restSoft }]}>
              <Icon ios="checkmark" android="check" size={10} color={theme.restStrong} />
              <ThemedText style={[styles.tagText, { color: theme.restStrong }]}>Tamamlandı</ThemedText>
            </View>
          )}
        </View>
      </View>
      <ThemedText type="smallBold" style={styles.tabular}>
        {durationText(session.focusMs)}
      </ThemedText>
      <Pressable
        onPress={onDelete}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel="Seansı sil"
        style={({ pressed }) => [styles.deleteBtn, pressed && { backgroundColor: theme.dangerSoft }]}>
        {({ pressed }) => (
          <Icon ios="trash" android="delete" size={15} color={pressed ? theme.danger : theme.textSecondary} />
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  liveCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.three,
    borderWidth: 1.5,
  },
  liveLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 7,
  },
  group: {
    gap: Spacing.two,
  },
  groupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.one,
    marginTop: Spacing.one,
  },
  groupTitle: {
    flex: 1,
  },
  groupMeta: {
    fontSize: 12,
    lineHeight: 16,
  },
  totalPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: Radius.pill,
  },
  groupCard: {
    paddingVertical: Spacing.one,
    paddingHorizontal: Spacing.three,
  },
  noDetail: {
    paddingVertical: Spacing.three,
  },
  divider: {
    height: 1,
    marginLeft: 48,
  },
  sessionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingVertical: 12,
  },
  sessionIcon: {
    width: 34,
    height: 34,
    borderRadius: Radius.sm - 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sessionText: {
    flex: 1,
    gap: 2,
  },
  sessionMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingVertical: 1,
    paddingHorizontal: 6,
    borderRadius: Radius.pill,
  },
  tagText: {
    fontSize: 10,
    lineHeight: 14,
    fontWeight: '700',
  },
  tabular: {
    fontVariant: ['tabular-nums'],
  },
  deleteBtn: {
    width: 30,
    height: 30,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: -Spacing.one,
  },
  moreBtn: {
    alignItems: 'center',
    paddingVertical: 14,
    borderRadius: Radius.pill,
  },
  pressed: {
    opacity: 0.7,
  },
});
