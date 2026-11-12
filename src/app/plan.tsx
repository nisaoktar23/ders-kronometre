import { LinearGradient } from 'expo-linear-gradient';
import { useRef, useState, type ComponentRef } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import Animated, { FadeIn, FadeOut, LinearTransition } from 'react-native-reanimated';

import { Icon } from '@/components/icon';
import { TaskItem } from '@/components/plan/task-item';
import { EmptyStateCard, Screen, ScreenHeader } from '@/components/screen-shell';
import { ThemedText } from '@/components/themed-text';
import { Card } from '@/components/ui/card';
import { ProgressBar } from '@/components/ui/progress-bar';
import { AccentGradient, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { haptics } from '@/lib/haptics';
import { SUBJECTS, useTasks } from '@/store/tasks-store';

const dateFormatter = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'short', weekday: 'short' });

export default function PlanScreen() {
  const theme = useTheme();
  const { tasks, doneCount, hydrated, actions } = useTasks();
  const total = tasks.length;

  return (
    <Screen>
      <ScreenHeader
        icon={{ ios: 'checklist', android: 'checklist' }}
        title="Günün Planı"
        subtitle="Ders ekle, bitirdikçe işaretle, düzenlemek için basılı tut"
        accessory={
          <View style={[styles.datePill, { backgroundColor: theme.accentSoft }]}>
            <ThemedText type="smallBold" style={{ color: theme.accentStrong }}>
              {dateFormatter.format(new Date())}
            </ThemedText>
          </View>
        }
      />

      {total > 0 && <SummaryCard done={doneCount} total={total} />}

      <Composer onAdd={actions.add} />

      {hydrated && total === 0 && (
        <Animated.View entering={FadeIn.duration(250)}>
          <EmptyStateCard
            fill={false}
            icon={{ ios: 'list.bullet.clipboard', android: 'assignment' }}
            title="Plan henüz boş"
            subtitle="Yukarıdan bir ders seç ya da konu yaz. Küçük ve net hedefler odaklanmayı kolaylaştırır."
          />
        </Animated.View>
      )}

      {total > 0 && (
        <View style={styles.list}>
          <View style={styles.listHeader}>
            <ThemedText type="eyebrow" themeColor="textSecondary">
              Görevler
            </ThemedText>
            {doneCount > 0 && (
              <Animated.View entering={FadeIn} exiting={FadeOut}>
                <Pressable
                  onPress={() => {
                    haptics.tap();
                    actions.clearDone();
                  }}
                  hitSlop={8}
                  accessibilityRole="button"
                  style={({ pressed }) => pressed && styles.pressed}>
                  <ThemedText type="smallBold" style={{ color: theme.accent }}>
                    Tamamlananları temizle
                  </ThemedText>
                </Pressable>
              </Animated.View>
            )}
          </View>

          {tasks.map((task) => (
            <TaskItem
              key={task.id}
              task={task}
              onToggle={actions.toggle}
              onRemove={actions.remove}
              onRename={actions.rename}
            />
          ))}
        </View>
      )}
    </Screen>
  );
}

function SummaryCard({ done, total }: { done: number; total: number }) {
  const theme = useTheme();
  const allDone = done === total;

  return (
    <Animated.View entering={FadeIn.duration(250)} layout={LinearTransition}>
      <Card style={styles.summary}>
        <View style={styles.summaryRow}>
          <View style={styles.summaryText}>
            <ThemedText type="eyebrow" themeColor="textSecondary">
              İlerleme
            </ThemedText>
            <ThemedText type="headline">
              {done}
              <ThemedText type="headline" themeColor="textSecondary">
                {' '}/ {total} görev
              </ThemedText>
            </ThemedText>
          </View>
          <View style={[styles.summaryBadge, { backgroundColor: allDone ? theme.restSoft : theme.accentSoft }]}>
            <Icon
              ios={allDone ? 'checkmark.seal.fill' : 'flag.fill'}
              android={allDone ? 'verified' : 'flag'}
              size={18}
              color={allDone ? theme.restStrong : theme.accent}
            />
          </View>
        </View>
        <ProgressBar progress={done / total} height={10} accessibilityLabel="Görev ilerlemesi" />
        <ThemedText type="small" themeColor="textSecondary">
          {allDone
            ? 'Bugünün planını bitirdin, tebrikler!'
            : `${total - done} görev kaldı. Sayaçtan bir odak seansı başlat.`}
        </ThemedText>
      </Card>
    </Animated.View>
  );
}

function Composer({ onAdd }: { onAdd: (title: string, subject: string | null) => void }) {
  const theme = useTheme();
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState<string | null>(null);
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const canAdd = title.trim().length > 0 || subject !== null;

  function submit() {
    if (!canAdd) return;
    haptics.impact();
    onAdd(title, subject);
    setTitle('');
    setSubject(null);
  }

  return (
    <Card style={styles.composer}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.chips}
        style={styles.chipsScroll}>
        {SUBJECTS.map((s) => {
          const selected = s === subject;
          return (
            <Pressable
              key={s}
              onPress={() => {
                haptics.tap();
                setSubject(selected ? null : s);
                inputRef.current?.focus();
              }}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              style={({ pressed }) => [
                styles.chip,
                {
                  backgroundColor: selected ? theme.accentSoft : theme.backgroundElement,
                  borderColor: selected ? theme.accent : 'transparent',
                },
                pressed && styles.pressed,
              ]}>
              <ThemedText
                type="smallBold"
                style={[styles.chipText, { color: selected ? theme.accentStrong : theme.textSecondary }]}>
                {s}
              </ThemedText>
            </Pressable>
          );
        })}
      </ScrollView>

      <View style={styles.inputRow}>
        <View style={[styles.inputWrap, { backgroundColor: theme.backgroundElement }]}>
          <TextInput
            ref={inputRef}
            value={title}
            onChangeText={setTitle}
            onSubmitEditing={submit}
            submitBehavior="submit"
            returnKeyType="done"
            maxLength={80}
            placeholder={subject ? `${subject} · konu (isteğe bağlı)` : 'Konu yaz, örn. Türev tekrarı'}
            placeholderTextColor={theme.textSecondary}
            style={[styles.input, { color: theme.text }]}
            accessibilityLabel="Yeni görev"
          />
        </View>
        <Pressable
          onPress={submit}
          disabled={!canAdd}
          accessibilityRole="button"
          accessibilityLabel="Görev ekle"
          accessibilityState={{ disabled: !canAdd }}
          style={({ pressed }) => [!canAdd && styles.disabled, pressed && styles.pressed]}>
          <LinearGradient colors={AccentGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.addBtn}>
            <Icon ios="plus" android="add" size={20} color={theme.onAccent} />
          </LinearGradient>
        </Pressable>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  datePill: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: Radius.pill,
  },
  summary: {
    gap: Spacing.three,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  summaryText: {
    gap: 4,
  },
  summaryBadge: {
    width: 40,
    height: 40,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  composer: {
    gap: Spacing.three,
    paddingHorizontal: 0,
    paddingVertical: Spacing.three,
  },
  chipsScroll: {
    flexGrow: 0,
  },
  chips: {
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
  },
  chip: {
    paddingVertical: 7,
    paddingHorizontal: 14,
    borderRadius: Radius.pill,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 13,
    lineHeight: 18,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
  },
  inputWrap: {
    flex: 1,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.three,
  },
  input: {
    fontSize: 15,
    fontWeight: '500',
    paddingVertical: Platform.select({ ios: 14, default: 10 }),
  },
  addBtn: {
    width: 48,
    height: 48,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  list: {
    gap: Spacing.two,
  },
  listHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.one,
    marginBottom: Spacing.one,
  },
  disabled: {
    opacity: 0.4,
  },
  pressed: {
    opacity: 0.7,
  },
});
