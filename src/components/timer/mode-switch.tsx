import { Segmented, type SegmentOption } from '@/components/ui/segmented';
import type { TimerMode } from '@/store/timer-store';

const OPTIONS: readonly SegmentOption<TimerMode>[] = [
  { value: 'stopwatch', label: 'Kronometre', icon: { ios: 'stopwatch.fill', android: 'timer' } },
  { value: 'pomodoro', label: 'Pomodoro', icon: { ios: 'timer', android: 'hourglass_top' } },
];

type ModeSwitchProps = {
  mode: TimerMode;
  onChange: (mode: TimerMode) => void;
  /** Sayaç çalışırken mod değiştirilemez. */
  locked: boolean;
};

export function ModeSwitch({ mode, onChange, locked }: ModeSwitchProps) {
  return <Segmented options={OPTIONS} value={mode} onChange={onChange} disabled={locked} />;
}
