import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from './icon';
import { ThemedText } from './themed-text';

import { AccentGradient, MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { haptics } from '@/lib/haptics';
import { formatMinutes } from '@/lib/time';
import { clampTarget, TARGET_LIMITS } from '@/store/timer-store';

const PRESETS = [60, 90, 120, 180, 240, 300];

type GoalEditorSheetProps = {
  visible: boolean;
  initialMinutes: number;
  onClose: () => void;
  onSave: (minutes: number) => void;
};

export function GoalEditorSheet({ visible, initialMinutes, onClose, onSave }: GoalEditorSheetProps) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      {/* `key` ile her açılışta taslak, güncel hedeften yeniden başlar. */}
      {visible && <SheetBody key={initialMinutes} initialMinutes={initialMinutes} onClose={onClose} onSave={onSave} />}
    </Modal>
  );
}

function SheetBody({ initialMinutes, onClose, onSave }: Omit<GoalEditorSheetProps, 'visible'>) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [minutes, setMinutes] = useState(initialMinutes);
  const [text, setText] = useState(String(initialMinutes));

  function apply(next: number) {
    const value = clampTarget(next);
    setMinutes(value);
    setText(String(value));
    haptics.tap();
  }

  function handleText(value: string) {
    const digits = value.replace(/[^0-9]/g, '').slice(0, 4);
    setText(digits);
    const parsed = parseInt(digits, 10);
    if (!Number.isNaN(parsed)) setMinutes(clampTarget(parsed));
  }

  const parsed = parseInt(text, 10);
  const outOfRange = !Number.isNaN(parsed) && parsed !== minutes;

  function handleSave() {
    onSave(minutes);
    haptics.success();
    onClose();
  }

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <Pressable
        style={[StyleSheet.absoluteFill, styles.backdrop]}
        onPress={onClose}
        accessibilityLabel="Kapat"
      />
      <View style={styles.sheetAlign} pointerEvents="box-none">
        <View
          style={[
            styles.sheet,
            {
              backgroundColor: theme.surface,
              borderColor: theme.border,
              paddingBottom: Math.max(insets.bottom, Spacing.three) + Spacing.two,
            },
          ]}>
          <View style={[styles.grabber, { backgroundColor: theme.borderStrong }]} />

          <View style={styles.titleRow}>
            <View style={[styles.titleIcon, { backgroundColor: theme.accentSoft }]}>
              <Icon ios="target" android="target" size={16} color={theme.accent} />
            </View>
            <ThemedText type="headline">Günlük hedef</ThemedText>
          </View>

          <View style={styles.stepperRow}>
            <StepButton
              icon={{ ios: 'minus', android: 'remove' }}
              label={`${TARGET_LIMITS.step} dakika azalt`}
              disabled={minutes <= TARGET_LIMITS.min}
              onPress={() => apply(minutes - TARGET_LIMITS.step)}
            />
            <View style={styles.valueWrap}>
              <ThemedText style={[styles.value, { color: theme.text }]}>{formatMinutes(minutes)}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {minutes} dakika
              </ThemedText>
            </View>
            <StepButton
              icon={{ ios: 'plus', android: 'add' }}
              label={`${TARGET_LIMITS.step} dakika artır`}
              disabled={minutes >= TARGET_LIMITS.max}
              onPress={() => apply(minutes + TARGET_LIMITS.step)}
            />
          </View>

          <View style={styles.presets}>
            {PRESETS.map((preset) => {
              const selected = preset === minutes;
              return (
                <Pressable
                  key={preset}
                  onPress={() => apply(preset)}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  style={({ pressed }) => [
                    styles.preset,
                    {
                      backgroundColor: selected ? theme.accentSoft : theme.backgroundElement,
                      borderColor: selected ? theme.accent : 'transparent',
                    },
                    pressed && styles.pressed,
                  ]}>
                  <ThemedText
                    type="smallBold"
                    style={{ color: selected ? theme.accentStrong : theme.textSecondary }}>
                    {formatMinutes(preset)}
                  </ThemedText>
                </Pressable>
              );
            })}
          </View>

          <View style={[styles.inputRow, { backgroundColor: theme.backgroundElement }]}>
            <Icon ios="pencil" android="edit" size={16} color={theme.textSecondary} />
            <TextInput
              value={text}
              onChangeText={handleText}
              keyboardType="number-pad"
              returnKeyType="done"
              maxLength={4}
              placeholder="Özel süre"
              placeholderTextColor={theme.textSecondary}
              selectTextOnFocus
              onBlur={() => setText(String(minutes))}
              style={[styles.input, { color: theme.text }]}
              accessibilityLabel="Hedef süre, dakika"
            />
            <ThemedText type="smallBold" themeColor="textSecondary">
              dk
            </ThemedText>
          </View>
          <ThemedText
            type="small"
            style={[styles.hint, { color: outOfRange ? theme.danger : theme.textSecondary }]}>
            {TARGET_LIMITS.min} dk ile {formatMinutes(TARGET_LIMITS.max)} arasında bir değer gir.
          </ThemedText>

          <View style={styles.actions}>
            <Pressable
              onPress={onClose}
              style={({ pressed }) => [
                styles.secondaryBtn,
                { backgroundColor: theme.backgroundElement },
                pressed && styles.pressed,
              ]}>
              <ThemedText type="smallBold">Vazgeç</ThemedText>
            </Pressable>
            <Pressable
              onPress={handleSave}
              style={({ pressed }) => [styles.primaryWrap, pressed && styles.pressed]}>
              <LinearGradient
                colors={AccentGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.primaryBtn}>
                <ThemedText type="smallBold" style={{ color: theme.onAccent }}>
                  Kaydet
                </ThemedText>
              </LinearGradient>
            </Pressable>
          </View>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

type StepButtonProps = {
  icon: { ios: 'minus' | 'plus'; android: 'remove' | 'add' };
  label: string;
  disabled: boolean;
  onPress: () => void;
};

function StepButton({ icon, label, disabled, onPress }: StepButtonProps) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={8}
      style={({ pressed }) => [
        styles.stepBtn,
        { backgroundColor: theme.accentSoft },
        disabled && styles.disabled,
        pressed && styles.pressed,
      ]}>
      <Icon ios={icon.ios} android={icon.android} size={20} color={theme.accentStrong} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  backdrop: {
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  sheetAlign: {
    flex: 1,
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  sheet: {
    width: '100%',
    maxWidth: MaxContentWidth,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    borderWidth: 1,
    borderBottomWidth: 0,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.two,
    gap: Spacing.three,
  },
  grabber: {
    alignSelf: 'center',
    width: 40,
    height: 5,
    borderRadius: Radius.pill,
    marginBottom: Spacing.one,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  titleIcon: {
    width: 28,
    height: 28,
    borderRadius: Radius.sm - 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Spacing.two,
  },
  stepBtn: {
    width: 52,
    height: 52,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  valueWrap: {
    alignItems: 'center',
    gap: 2,
  },
  value: {
    fontSize: 32,
    lineHeight: 40,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  presets: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  preset: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: Radius.pill,
    borderWidth: 1,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    borderRadius: Radius.md,
  },
  input: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
    paddingVertical: Platform.select({ ios: 14, default: 10 }),
  },
  hint: {
    marginTop: -Spacing.two,
  },
  actions: {
    flexDirection: 'row',
    gap: Spacing.two,
    marginTop: Spacing.one,
  },
  secondaryBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 15,
    borderRadius: Radius.pill,
  },
  primaryWrap: {
    flex: 2,
  },
  primaryBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 15,
    borderRadius: Radius.pill,
  },
  disabled: {
    opacity: 0.35,
  },
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
});
