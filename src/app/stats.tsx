import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { Icon } from '@/components/icon';
import { EmptyStateCard, Screen, ScreenHeader, type SymbolPair } from '@/components/screen-shell';
import { DailyBarChart } from '@/components/stats/daily-bar-chart';
import { ThemedText } from '@/components/themed-text';
import { Card } from '@/components/ui/card';
import { ProgressBar } from '@/components/ui/progress-bar';
import { Segmented } from '@/components/ui/segmented';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { buildDays, dayPartDistribution, longestStreak, summarize } from '@/lib/stats';
import { formatLiveDuration, formatMinutes } from '@/lib/time';
import { useTimer } from '@/store/timer-store';

type Range = '7' | '30';
const RANGE_OPTIONS = [
  { value: '7', label: '7 Gün' },
  { value: '30', label: '30 Gün' },
] as const;

const longDate = new Intl.DateTimeFormat('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' });
const shortDate = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'short' });


export default function StatsScreen() {
  const theme = useTheme();
  const { hydrated, records, targetMinutes, streak } = useTimer();
  const [range, setRange] = useState<Range>('7');
  const [selected, setSelected] = useState<string | null>(null);

  const count = Number(range);
  const days = buildDays(records, targetMinutes, count);
  const previous = buildDays(records, targetMinutes, count, new Date(), count);
  const summary = summarize(days);
  const prevSummary = summarize(previous);
  const hasAnyData = Object.values(records.focusLog).some((ms) => ms > 0);

  const selectedDay = days.find((d) => d.key === selected) ?? days[days.length - 1];
  const parts = dayPartDistribution(records.sessions, days[0].key);
  const partsMax = Math.max(...parts.map((p) => p.seconds), 1);
  const topPart = parts.reduce((a, b) => (b.seconds > a.seconds ? b : a));

  const delta =
    prevSummary.totalSeconds > 0
      ? Math.round(((summary.totalSeconds - prevSummary.totalSeconds) / prevSummary.totalSeconds) * 100)
      : null;

  return (
    <Screen>
      <ScreenHeader
        icon={{ ios: 'chart.bar.fill', android: 'bar_chart' }}
        title="İstatistik"
        subtitle="Odak performansını ve alışkanlıklarını takip et"
      />

      {hydrated && !hasAnyData ? (
        <EmptyStateCard
          fill={false}
          icon={{ ios: 'chart.line.uptrend.xyaxis', android: 'insights' }}
          title="Henüz veri yok"
          subtitle="Sayaçtan ilk odak seansını başlattığında grafikler ve içgörüler burada belirecek."
        />
      ) : (
        <>
          <Segmented
            options={RANGE_OPTIONS}
            value={range}
            onChange={(r) => {
              setRange(r);
              setSelected(null);
            }}
            size="sm"
          />

          {/* Özet */}
          <Card style={styles.hero}>
            <ThemedText type="eyebrow" themeColor="textSecondary">
              Son {count} günde toplam odak
            </ThemedText>
            <ThemedText style={[styles.heroValue, { color: theme.text }]}>
              {formatLiveDuration(summary.totalSeconds)}
            </ThemedText>
            {delta !== null ? (
              <View style={styles.deltaRow}>
                <Icon
                  ios={delta >= 0 ? 'arrow.up.right' : 'arrow.down.right'}
                  android={delta >= 0 ? 'trending_up' : 'trending_down'}
                  size={14}
                  color={delta >= 0 ? theme.restStrong : theme.textSecondary}
                />
                <ThemedText type="small" themeColor="textSecondary">
                  Önceki {count} güne göre{' '}
                  <ThemedText type="smallBold">
                    {delta >= 0 ? '+' : ''}
                    {delta}%
                  </ThemedText>
                </ThemedText>
              </View>
            ) : (
              <ThemedText type="small" themeColor="textSecondary">
                Karşılaştırma için önceki {count} günde veri yok
              </ThemedText>
            )}
          </Card>

          {/* Günlük grafik */}
          <Card style={styles.chartCard}>
            <View style={styles.chartHeader}>
              <ThemedText type="smallBold">Günlük odak süresi</ThemedText>
              <View style={styles.legendRow}>
                <View style={[styles.dash, { borderColor: theme.textSecondary }]} />
                <ThemedText type="small" themeColor="textSecondary" style={styles.legendText}>
                  Hedef {formatMinutes(targetMinutes)}
                </ThemedText>
              </View>
            </View>

            <View style={[styles.readout, { backgroundColor: theme.backgroundElement }]}>
              <View style={styles.readoutText}>
                <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
                  {selectedDay.isToday ? 'Bugün' : longDate.format(selectedDay.date)}
                </ThemedText>
                <ThemedText type="headline" style={styles.readoutValue}>
                  {formatLiveDuration(selectedDay.focusSeconds)}
                </ThemedText>
              </View>
              <View style={styles.readoutMeta}>
                <View style={styles.badgeRow}>
                  <Icon
                    ios={selectedDay.metGoal ? 'checkmark.circle.fill' : 'circle.dashed'}
                    android={selectedDay.metGoal ? 'check_circle' : 'radio_button_unchecked'}
                    size={14}
                    color={selectedDay.metGoal ? theme.restStrong : theme.textSecondary}
                  />
                  <ThemedText type="smallBold" themeColor={selectedDay.metGoal ? 'text' : 'textSecondary'}>
                    {selectedDay.metGoal ? 'Hedef tuttu' : `Hedef ${formatMinutes(selectedDay.targetMinutes)}`}
                  </ThemedText>
                </View>
                <ThemedText type="small" themeColor="textSecondary">
                  {selectedDay.pomodoros} pomodoro
                </ThemedText>
              </View>
            </View>

            <DailyBarChart
              days={days}
              selectedKey={selectedDay.key}
              onSelect={setSelected}
              targetMinutes={targetMinutes}
            />
          </Card>

          {/* Kutucuklar */}
          <View style={styles.tiles}>
            <StatTile
              icon={{ ios: 'gauge.with.dots.needle.50percent', android: 'speed' }}
              label="Günlük ortalama"
              value={formatLiveDuration(summary.averageSeconds)}
            />
            <StatTile
              icon={{ ios: 'trophy.fill', android: 'emoji_events' }}
              label="En iyi gün"
              value={summary.best ? formatLiveDuration(summary.best.focusSeconds) : '—'}
              caption={summary.best ? shortDate.format(summary.best.date) : undefined}
            />
            <StatTile
              icon={{ ios: 'target', android: 'target' }}
              label="Hedef tutturma"
              value={`${summary.goalDays}/${count} gün`}
            />
            <StatTile
              icon={{ ios: 'timer', android: 'hourglass_top' }}
              label="Pomodoro"
              value={String(summary.pomodoros)}
              caption={`${summary.activeDays} aktif gün`}
            />
          </View>

          {/* Gün içi dağılım */}
          <Card style={styles.partsCard}>
            <View style={styles.chartHeader}>
              <ThemedText type="smallBold">Gün içi dağılım</ThemedText>
              {topPart.seconds > 0 && (
                <ThemedText type="small" themeColor="textSecondary">
                  En verimli: <ThemedText type="smallBold">{topPart.label}</ThemedText>
                </ThemedText>
              )}
            </View>
            {parts.map((part) => (
              <View key={part.key} style={styles.partRow}>
                <View style={styles.partLabel}>
                  <ThemedText type="smallBold">{part.label}</ThemedText>
                  <ThemedText style={[styles.partRange, { color: theme.textSecondary }]}>{part.range}</ThemedText>
                </View>
                <View style={styles.partBar}>
                  <ProgressBar progress={part.seconds / partsMax} height={8} />
                </View>
                <ThemedText type="small" themeColor="textSecondary" style={styles.partValue}>
                  {formatLiveDuration(part.seconds)}
                </ThemedText>
              </View>
            ))}
            {topPart.seconds === 0 && (
              <ThemedText type="small" themeColor="textSecondary">
                Bu dönemde kayıtlı seans yok.
              </ThemedText>
            )}
          </Card>

          {/* Rekorlar */}
          <Card style={styles.recordsCard}>
            <RecordItem
              icon={{ ios: 'flame.fill', android: 'local_fire_department' }}
              label="Mevcut seri"
              value={`${streak} gün`}
            />
            <View style={[styles.recordDivider, { backgroundColor: theme.border }]} />
            <RecordItem
              icon={{ ios: 'crown.fill', android: 'workspace_premium' }}
              label="En uzun seri"
              value={`${longestStreak(records.focusLog)} gün`}
            />
            <View style={[styles.recordDivider, { backgroundColor: theme.border }]} />
            <RecordItem
              icon={{ ios: 'list.bullet', android: 'format_list_bulleted' }}
              label="Toplam seans"
              value={String(records.sessions.length)}
            />
          </Card>
        </>
      )}
    </Screen>
  );
}

function StatTile({
  icon,
  label,
  value,
  caption,
}: {
  icon: SymbolPair;
  label: string;
  value: string;
  caption?: string;
}) {
  const theme = useTheme();
  return (
    <Animated.View entering={FadeIn.duration(250)} style={styles.tileWrap}>
      <Card style={styles.tile}>
        <View style={[styles.tileIcon, { backgroundColor: theme.accentSoft }]}>
          <Icon ios={icon.ios} android={icon.android} size={15} color={theme.accent} />
        </View>
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
          {label}
        </ThemedText>
        <ThemedText type="headline" numberOfLines={1} adjustsFontSizeToFit style={styles.tileValue}>
          {value}
        </ThemedText>
        {caption ? (
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={styles.tileCaption}>
            {caption}
          </ThemedText>
        ) : null}
      </Card>
    </Animated.View>
  );
}

function RecordItem({ icon, label, value }: { icon: SymbolPair; label: string; value: string }) {
  const theme = useTheme();
  return (
    <View style={styles.record}>
      <Icon ios={icon.ios} android={icon.android} size={18} color={theme.accent} />
      <ThemedText type="headline" style={styles.recordValue} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </ThemedText>
      <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={styles.recordLabel}>
        {label}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: {
    gap: Spacing.one,
  },
  heroValue: {
    fontSize: 34,
    lineHeight: 42,
    fontWeight: '800',
    letterSpacing: -0.5,
    fontVariant: ['tabular-nums'],
  },
  deltaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  chartCard: {
    gap: Spacing.three,
    paddingHorizontal: Spacing.three,
  },
  chartHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendText: {
    fontSize: 12,
  },
  dash: {
    width: 14,
    borderTopWidth: 1.5,
    borderStyle: 'dashed',
  },
  readout: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: Radius.md,
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.three,
    gap: Spacing.two,
  },
  readoutText: {
    flex: 1,
  },
  readoutValue: {
    fontVariant: ['tabular-nums'],
  },
  readoutMeta: {
    alignItems: 'flex-end',
    gap: 2,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  tiles: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.three,
  },
  tileWrap: {
    flexBasis: '45%',
    flexGrow: 1,
  },
  tile: {
    padding: Spacing.three,
    gap: 4,
  },
  tileIcon: {
    width: 28,
    height: 28,
    borderRadius: Radius.sm - 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.one,
  },
  tileValue: {
    fontVariant: ['tabular-nums'],
  },
  tileCaption: {
    fontSize: 12,
    lineHeight: 16,
  },
  partsCard: {
    gap: Spacing.three,
  },
  partRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  partLabel: {
    width: 104,
  },
  partRange: {
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '600',
  },
  partBar: {
    flex: 1,
  },
  partValue: {
    width: 84,
    textAlign: 'right',
    fontVariant: ['tabular-nums'],
  },
  recordsCard: {
    flexDirection: 'row',
    alignItems: 'stretch',
    paddingHorizontal: Spacing.two,
  },
  record: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  recordValue: {
    fontSize: 18,
  },
  recordLabel: {
    fontSize: 12,
  },
  recordDivider: {
    width: 1,
  },
});
