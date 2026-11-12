import Constants from 'expo-constants';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState, type ReactNode } from 'react';
import { AppState, Platform, Pressable, StyleSheet, Switch, View } from 'react-native';

import { GoalEditorSheet } from '@/components/goal-editor-sheet';
import { Icon } from '@/components/icon';
import { Screen, ScreenHeader, type SymbolPair } from '@/components/screen-shell';
import { ThemedText } from '@/components/themed-text';
import { Card } from '@/components/ui/card';
import { Segmented } from '@/components/ui/segmented';
import { AccentGradient, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { confirm } from '@/lib/confirm';
import { haptics } from '@/lib/haptics';
import {
  getPermissionState,
  notificationsSupported,
  openSystemSettings,
  requestPermission,
  type PermissionState,
} from '@/lib/notifications';
import { formatMinutes } from '@/lib/time';
import { useAds } from '@/store/ads-store';
import { useSettings, type ColorSchemePreference } from '@/store/settings-store';
import { useTasks } from '@/store/tasks-store';
import { FOCUS_LIMITS, LONG_BREAK_LIMITS, POMODORO, REST_LIMITS, useTimer } from '@/store/timer-store';

const THEME_OPTIONS = [
  { value: 'system', label: 'Sistem' },
  { value: 'light', label: 'Açık' },
  { value: 'dark', label: 'Koyu' },
] as const;

export default function SettingsScreen() {
  const theme = useTheme();
  const settings = useSettings();
  const timer = useTimer();
  const tasks = useTasks();
  const ads = useAds();
  const [editingGoal, setEditingGoal] = useState(false);
  const { focusMinutes, restMinutes, autoStartRest, longBreakEnabled, longBreakMinutes } = timer.pomodoro;

  async function handleResetAll() {
    const ok = await confirm({
      title: 'Tüm veriler silinsin mi?',
      message:
        'Çalışma geçmişi, istatistikler, seri ve görev listen kalıcı olarak silinir. Ayarların korunur. Bu işlem geri alınamaz.',
      confirmLabel: 'Hepsini sil',
      destructive: true,
    });
    if (!ok) return;
    timer.actions.resetAllData();
    tasks.actions.reset();
    haptics.success();
  }

  async function handleClearTasks() {
    const ok = await confirm({
      title: 'Görev listesi temizlensin mi?',
      message: 'Bugünkü planındaki tüm görevler silinir.',
      confirmLabel: 'Temizle',
      destructive: true,
    });
    if (ok) {
      tasks.actions.reset();
      haptics.tap();
    }
  }

  return (
    <Screen>
      <ScreenHeader
        icon={{ ios: 'gearshape.fill', android: 'settings' }}
        title="Ayarlar"
        subtitle="Uygulamayı çalışma tarzına göre özelleştir"
      />

      <Section title="Hedef ve Pomodoro">
        <Row
          icon={{ ios: 'target', android: 'target' }}
          label="Günlük hedef"
          onPress={() => setEditingGoal(true)}
          accessory={
            <View style={styles.valueLink}>
              <ThemedText type="smallBold" style={{ color: theme.accentStrong }}>
                {formatMinutes(timer.targetMinutes)}
              </ThemedText>
              <Icon ios="chevron.right" android="chevron_right" size={13} color={theme.textSecondary} />
            </View>
          }
        />
        <Divider />
        <Row
          icon={{ ios: 'brain.head.profile', android: 'psychology' }}
          label="Odak süresi"
          accessory={
            <Stepper
              value={focusMinutes}
              min={FOCUS_LIMITS.min}
              max={FOCUS_LIMITS.max}
              step={FOCUS_LIMITS.step}
              onChange={(v) => timer.actions.setPomodoroConfig({ focusMinutes: v })}
            />
          }
        />
        <Divider />
        <Row
          icon={{ ios: 'cup.and.saucer.fill', android: 'coffee' }}
          iconTone="rest"
          label="Mola süresi"
          accessory={
            <Stepper
              value={restMinutes}
              min={REST_LIMITS.min}
              max={REST_LIMITS.max}
              step={REST_LIMITS.step}
              onChange={(v) => timer.actions.setPomodoroConfig({ restMinutes: v })}
            />
          }
        />
        <Divider />
        <Row
          icon={{ ios: 'bed.double.fill', android: 'hotel' }}
          iconTone="rest"
          label="Uzun mola"
          description={`Her ${POMODORO.setSize} pomodoroda bir, daha uzun dinlen`}
          accessory={
            <Toggle
              value={longBreakEnabled}
              onChange={(v) => timer.actions.setPomodoroConfig({ longBreakEnabled: v })}
            />
          }
        />
        {longBreakEnabled && (
          <>
            <Divider />
            <Row
              icon={{ ios: 'hourglass', android: 'hourglass_bottom' }}
              iconTone="rest"
              label="Uzun mola süresi"
              accessory={
                <Stepper
                  value={longBreakMinutes}
                  min={LONG_BREAK_LIMITS.min}
                  max={LONG_BREAK_LIMITS.max}
                  step={LONG_BREAK_LIMITS.step}
                  onChange={(v) => timer.actions.setPomodoroConfig({ longBreakMinutes: v })}
                />
              }
            />
          </>
        )}
        <Divider />
        <Row
          icon={{ ios: 'arrow.triangle.2.circlepath', android: 'autorenew' }}
          label="Molayı otomatik başlat"
          description="Odak bitince mola kendiliğinden başlar"
          accessory={
            <Toggle
              value={autoStartRest}
              onChange={(v) => timer.actions.setPomodoroConfig({ autoStartRest: v })}
            />
          }
        />
      </Section>

      {notificationsSupported && <NotificationsSection />}

      <Section title="Deneyim">
        <Row
          icon={{ ios: 'circle.lefthalf.filled', android: 'contrast' }}
          label="Tema"
          below={
            <Segmented<ColorSchemePreference>
              options={THEME_OPTIONS}
              value={settings.colorScheme}
              onChange={(colorScheme) => settings.update({ colorScheme })}
              size="sm"
            />
          }
        />
        {Platform.OS !== 'web' && (
          <>
            <Divider />
            <Row
              icon={{ ios: 'iphone.radiowaves.left.and.right', android: 'vibration' }}
              label="Titreşim"
              description="Dokunuşlarda ve faz geçişlerinde"
              accessory={<Toggle value={settings.haptics} onChange={(v) => settings.update({ haptics: v })} />}
            />
            <Divider />
            <Row
              icon={{ ios: 'sun.max.fill', android: 'light_mode' }}
              label="Ekranı açık tut"
              description="Sayaç çalışırken ekran kararmaz"
              accessory={<Toggle value={settings.keepAwake} onChange={(v) => settings.update({ keepAwake: v })} />}
            />
          </>
        )}
      </Section>

      <Section title="Veriler">
        <Row
          icon={{ ios: 'checklist', android: 'checklist' }}
          label="Görev listesini temizle"
          onPress={tasks.tasks.length > 0 ? handleClearTasks : undefined}
          disabled={tasks.tasks.length === 0}
        />
        {ads.privacyOptionsRequired && (
          <>
            <Divider />
            <Row
              icon={{ ios: 'hand.raised.fill', android: 'privacy_tip' }}
              label="Reklam gizlilik tercihleri"
              description="Kişiselleştirilmiş reklam onayını değiştir"
              onPress={ads.showPrivacyOptions}
            />
          </>
        )}
        <Divider />
        <Row
          icon={{ ios: 'trash.fill', android: 'delete_forever' }}
          iconTone="danger"
          label="Tüm verileri sıfırla"
          labelTone="danger"
          description="Geçmiş, istatistik, seri ve görevler"
          onPress={handleResetAll}
        />
      </Section>

      <View style={styles.about}>
        <LinearGradient colors={AccentGradient} style={styles.aboutMark}>
          <Icon ios="bolt.fill" android="bolt" size={16} color={theme.onAccent} />
        </LinearGradient>
        <ThemedText type="smallBold">Ders Planlayıcı & Pomodoro Sayaç</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          Sürüm {Constants.expoConfig?.version ?? '1.0.0'}
        </ThemedText>
      </View>

      <GoalEditorSheet
        visible={editingGoal}
        initialMinutes={timer.targetMinutes}
        onClose={() => setEditingGoal(false)}
        onSave={timer.actions.setTarget}
      />
    </Screen>
  );
}

/* -------------------------------------------------------------------------- */

const pad2 = (n: number) => String(n).padStart(2, '0');
const REMINDER_STEP_MIN = 30;

function NotificationsSection() {
  const theme = useTheme();
  const settings = useSettings();
  const [permission, setPermission] = useState<PermissionState>('undetermined');

  // İzin durumu: ekran açıldığında ve sistem ayarlarından dönüldüğünde yenilenir.
  useEffect(() => {
    let alive = true;
    const refresh = () =>
      getPermissionState().then((p) => {
        if (alive) setPermission(p);
      });
    refresh();
    const sub = AppState.addEventListener('change', (s) => s === 'active' && refresh());
    return () => {
      alive = false;
      sub.remove();
    };
  }, []);

  const denied = permission === 'denied';
  const active = settings.dailyReminder && permission === 'granted';

  async function handleToggle(value: boolean) {
    settings.update({ dailyReminder: value, reminderPrompted: true });
    if (value && permission !== 'granted') {
      const result = await requestPermission();
      setPermission(result);
    }
  }

  function shiftTime(dir: -1 | 1) {
    const total = settings.reminderHour * 60 + settings.reminderMinute + dir * REMINDER_STEP_MIN;
    const wrapped = ((total % 1440) + 1440) % 1440;
    settings.update({ reminderHour: Math.floor(wrapped / 60), reminderMinute: wrapped % 60 });
  }

  const time = `${pad2(settings.reminderHour)}:${pad2(settings.reminderMinute)}`;

  return (
    <Section title="Bildirimler">
      <Row
        icon={{ ios: 'bell.badge.fill', android: 'notifications_active' }}
        label="Günlük motivasyon"
        description={
          active
            ? `Her gün ${time}'da farklı bir motive edici cümle`
            : 'Her gün seçtiğin saatte motive edici bir cümle'
        }
        accessory={<Toggle value={settings.dailyReminder && !denied} onChange={handleToggle} />}
      />

      {denied && (
        <View style={[styles.notice, { backgroundColor: theme.dangerSoft }]}>
          <Icon ios="bell.slash.fill" android="notifications_off" size={16} color={theme.danger} />
          <ThemedText type="small" style={styles.noticeText}>
            Bildirim izni kapalı. Hatırlatmaları alabilmek için sistem ayarlarından izin ver.
          </ThemedText>
          <Pressable
            onPress={openSystemSettings}
            hitSlop={8}
            accessibilityRole="button"
            style={({ pressed }) => pressed && styles.pressed}>
            <ThemedText type="smallBold" style={{ color: theme.danger }}>
              Aç
            </ThemedText>
          </Pressable>
        </View>
      )}

      {settings.dailyReminder && !denied && (
        <>
          <Divider />
          <Row
            icon={{ ios: 'clock.fill', android: 'schedule' }}
            label="Bildirim saati"
            accessory={
              <View style={styles.stepper}>
                <TimeButton dir={-1} onPress={() => shiftTime(-1)} />
                <ThemedText type="smallBold" style={styles.stepValue}>
                  {time}
                </ThemedText>
                <TimeButton dir={1} onPress={() => shiftTime(1)} />
              </View>
            }
          />
        </>
      )}
    </Section>
  );
}

function TimeButton({ dir, onPress }: { dir: -1 | 1; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={() => {
        haptics.tap();
        onPress();
      }}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={dir < 0 ? '30 dakika erken' : '30 dakika geç'}
      style={({ pressed }) => [
        styles.stepBtn,
        { backgroundColor: theme.backgroundElement },
        pressed && styles.pressed,
      ]}>
      <Icon ios={dir < 0 ? 'minus' : 'plus'} android={dir < 0 ? 'remove' : 'add'} size={14} color={theme.text} />
    </Pressable>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <ThemedText type="eyebrow" themeColor="textSecondary" style={styles.sectionTitle}>
        {title}
      </ThemedText>
      <Card style={styles.sectionCard}>{children}</Card>
    </View>
  );
}

function Divider() {
  const theme = useTheme();
  return <View style={[styles.divider, { backgroundColor: theme.border }]} />;
}

type RowProps = {
  icon: SymbolPair;
  iconTone?: 'accent' | 'rest' | 'danger';
  label: string;
  labelTone?: 'danger';
  description?: string;
  accessory?: ReactNode;
  /** Satırın altında tam genişlikte gösterilen kontrol. */
  below?: ReactNode;
  onPress?: () => void;
  disabled?: boolean;
};

function Row({ icon, iconTone = 'accent', label, labelTone, description, accessory, below, onPress, disabled }: RowProps) {
  const theme = useTheme();
  const tone = {
    accent: { bg: theme.accentSoft, fg: theme.accent },
    rest: { bg: theme.restSoft, fg: theme.restStrong },
    danger: { bg: theme.dangerSoft, fg: theme.danger },
  }[iconTone];

  const content = (
    <View style={styles.rowInner}>
      <View style={styles.row}>
        <View style={[styles.rowIcon, { backgroundColor: tone.bg }]}>
          <Icon ios={icon.ios} android={icon.android} size={16} color={tone.fg} />
        </View>
        <View style={styles.rowText}>
          <ThemedText type="smallBold" style={labelTone === 'danger' && { color: theme.danger }}>
            {label}
          </ThemedText>
          {description ? (
            <ThemedText type="small" themeColor="textSecondary" style={styles.rowDescription}>
              {description}
            </ThemedText>
          ) : null}
        </View>
        {accessory}
      </View>
      {below}
    </View>
  );

  if (!onPress && !disabled) return content;

  return (
    <Pressable
      onPress={() => {
        haptics.tap();
        onPress?.();
      }}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      style={({ pressed }) => [disabled && styles.disabled, pressed && styles.pressed]}>
      {content}
    </Pressable>
  );
}

function Toggle({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
  const theme = useTheme();
  return (
    <Switch
      value={value}
      onValueChange={(v) => {
        haptics.tap();
        onChange(v);
      }}
      trackColor={{ false: theme.backgroundSelected, true: theme.accent }}
      thumbColor={Platform.OS === 'android' ? '#FFFFFF' : undefined}
      ios_backgroundColor={theme.backgroundSelected}
    />
  );
}

type StepperProps = {
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
};

function Stepper({ value, min, max, step, onChange }: StepperProps) {
  const theme = useTheme();
  const button = (dir: -1 | 1) => {
    const disabled = dir < 0 ? value <= min : value >= max;
    return (
      <Pressable
        onPress={() => {
          haptics.tap();
          onChange(Math.min(max, Math.max(min, value + dir * step)));
        }}
        disabled={disabled}
        hitSlop={6}
        accessibilityRole="button"
        accessibilityLabel={dir < 0 ? `${step} dakika azalt` : `${step} dakika artır`}
        style={({ pressed }) => [
          styles.stepBtn,
          { backgroundColor: theme.backgroundElement },
          disabled && styles.disabled,
          pressed && styles.pressed,
        ]}>
        <Icon
          ios={dir < 0 ? 'minus' : 'plus'}
          android={dir < 0 ? 'remove' : 'add'}
          size={14}
          color={theme.text}
        />
      </Pressable>
    );
  };

  return (
    <View style={styles.stepper} accessibilityValue={{ min, max, now: value, text: `${value} dakika` }}>
      {button(-1)}
      <ThemedText type="smallBold" style={styles.stepValue}>
        {value} dk
      </ThemedText>
      {button(1)}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: Spacing.two,
  },
  sectionTitle: {
    paddingHorizontal: Spacing.one,
    marginTop: Spacing.one,
  },
  sectionCard: {
    paddingVertical: Spacing.one,
    paddingHorizontal: Spacing.three,
  },
  divider: {
    height: 1,
    marginLeft: 44,
  },
  rowInner: {
    gap: Spacing.three,
    paddingVertical: 12,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    minHeight: 32,
  },
  rowIcon: {
    width: 30,
    height: 30,
    borderRadius: Radius.sm - 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowText: {
    flex: 1,
    gap: 1,
  },
  rowDescription: {
    fontSize: 12,
    lineHeight: 16,
  },
  valueLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  stepBtn: {
    width: 30,
    height: 30,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepValue: {
    minWidth: 44,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    padding: Spacing.three,
    borderRadius: Radius.md,
    marginBottom: Spacing.two,
  },
  noticeText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
  },
  about: {
    alignItems: 'center',
    gap: 4,
    paddingVertical: Spacing.four,
  },
  aboutMark: {
    width: 36,
    height: 36,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.one,
  },
  disabled: {
    opacity: 0.4,
  },
  pressed: {
    opacity: 0.7,
  },
});
