import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Line, Path, Rect, Text as SvgText } from 'react-native-svg';

import { useTheme } from '@/hooks/use-theme';
import type { DayStat } from '@/lib/stats';

const PLOT_HEIGHT = 168;
const Y_GUTTER = 34;
const X_LABEL_HEIGHT = 22;
const TOP_PAD = 8;
const WEEKDAY = ['Pz', 'Pt', 'Sa', 'Ça', 'Pe', 'Cu', 'Ct'];
/** Eksen adımları (dakika) — en fazla ~3 çizgi olacak şekilde seçilir. */
const NICE_STEPS = [15, 30, 60, 90, 120, 180, 240, 360];

type DailyBarChartProps = {
  days: DayStat[];
  selectedKey: string;
  onSelect: (key: string) => void;
  /** Referans çizgisi (dk). */
  targetMinutes: number;
};

function axisLabel(minutes: number) {
  if (minutes === 0) return '0';
  if (minutes % 60 === 0) return `${minutes / 60}s`;
  if (minutes > 60) return `${(minutes / 60).toFixed(1)}s`;
  return `${minutes}dk`;
}

/** Sadece üst köşeleri yuvarlatılmış, tabana oturan çubuk. */
function barPath(x: number, y: number, w: number, h: number, r: number) {
  const rr = Math.min(r, w / 2, h);
  return [
    `M${x},${y + h}`,
    `V${y + rr}`,
    `Q${x},${y} ${x + rr},${y}`,
    `H${x + w - rr}`,
    `Q${x + w},${y} ${x + w},${y + rr}`,
    `V${y + h}`,
    'Z',
  ].join(' ');
}

export function DailyBarChart({ days, selectedKey, onSelect, targetMinutes }: DailyBarChartProps) {
  const theme = useTheme();
  const [width, setWidth] = useState(0);

  const maxMinutes = Math.max(targetMinutes, ...days.map((d) => d.focusSeconds / 60), 1);
  const step = NICE_STEPS.find((s) => maxMinutes / s <= 3) ?? Math.ceil(maxMinutes / 3 / 60) * 60;
  const yMax = Math.ceil((maxMinutes * 1.08) / step) * step;
  const ticks = Array.from({ length: Math.floor(yMax / step) + 1 }, (_, i) => i * step);

  const plotWidth = Math.max(0, width - Y_GUTTER);
  const slot = days.length ? plotWidth / days.length : 0;
  const barWidth = Math.max(3, Math.min(28, slot * (days.length > 10 ? 0.62 : 0.5)));
  const y = (minutes: number) => TOP_PAD + PLOT_HEIGHT - (minutes / yMax) * PLOT_HEIGHT;
  const dense = days.length > 10;

  return (
    <View
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={{ height: TOP_PAD + PLOT_HEIGHT + X_LABEL_HEIGHT }}
      accessibilityRole="image"
      accessibilityLabel={`Günlük odak süreleri grafiği, ${days.length} gün`}>
      {width > 0 && (
        <>
          <Svg width={width} height={TOP_PAD + PLOT_HEIGHT + X_LABEL_HEIGHT}>
            {/* Seçili gün sütunu */}
            {days.map((d, i) =>
              d.key === selectedKey ? (
                <Rect
                  key={`sel-${d.key}`}
                  x={Y_GUTTER + i * slot + 1}
                  y={TOP_PAD}
                  width={Math.max(0, slot - 2)}
                  height={PLOT_HEIGHT}
                  rx={6}
                  fill={theme.backgroundElement}
                />
              ) : null,
            )}

            {/* Izgara + y ekseni etiketleri (silik) */}
            {ticks.map((t) => (
              <Line
                key={`grid-${t}`}
                x1={Y_GUTTER}
                x2={width}
                y1={y(t)}
                y2={y(t)}
                stroke={theme.border}
                strokeWidth={1}
              />
            ))}
            {ticks.map((t) => (
              <SvgText
                key={`tick-${t}`}
                x={Y_GUTTER - 6}
                y={y(t) + 3.5}
                fontSize={10}
                fontWeight="600"
                fill={theme.textSecondary}
                textAnchor="end">
                {axisLabel(t)}
              </SvgText>
            ))}

            {/* Çubuklar */}
            {days.map((d, i) => {
              const minutes = d.focusSeconds / 60;
              if (minutes <= 0) return null;
              const h = Math.max(2, (minutes / yMax) * PLOT_HEIGHT);
              const x = Y_GUTTER + i * slot + (slot - barWidth) / 2;
              return (
                <Path
                  key={d.key}
                  d={barPath(x, TOP_PAD + PLOT_HEIGHT - h, barWidth, h, 4)}
                  fill={theme.chartBar}
                />
              );
            })}

            {/* Hedef referans çizgisi */}
            <Line
              x1={Y_GUTTER}
              x2={width}
              y1={y(targetMinutes)}
              y2={y(targetMinutes)}
              stroke={theme.textSecondary}
              strokeWidth={1.25}
              strokeDasharray="4 4"
              opacity={0.7}
            />

            {/* X ekseni etiketleri */}
            {days.map((d, i) => {
              const showLabel = !dense || d.isToday || i % 5 === 0;
              if (!showLabel) return null;
              const selected = d.key === selectedKey;
              return (
                <SvgText
                  key={`x-${d.key}`}
                  x={Y_GUTTER + i * slot + slot / 2}
                  y={TOP_PAD + PLOT_HEIGHT + 15}
                  fontSize={10}
                  fontWeight={selected ? '800' : '600'}
                  fill={selected ? theme.text : theme.textSecondary}
                  textAnchor="middle">
                  {dense ? String(d.date.getDate()) : WEEKDAY[d.date.getDay()]}
                </SvgText>
              );
            })}
          </Svg>

          {/* Dokunma alanları: çubuktan geniş, tüm sütun boyunca. */}
          <View style={[StyleSheet.absoluteFill, styles.hitRow, { left: Y_GUTTER }]}>
            {days.map((d) => (
              <Pressable
                key={d.key}
                style={styles.hit}
                onPress={() => onSelect(d.key)}
                accessibilityRole="button"
                accessibilityLabel={`${d.date.toLocaleDateString('tr-TR')}: ${Math.round(d.focusSeconds / 60)} dakika`}
              />
            ))}
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  hitRow: {
    flexDirection: 'row',
  },
  hit: {
    flex: 1,
  },
});
