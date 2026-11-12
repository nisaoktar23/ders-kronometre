import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';
import Animated, { FadeIn, FadeOut, LinearTransition, ZoomIn } from 'react-native-reanimated';

import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { AccentGradient, cardShadow, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { haptics } from '@/lib/haptics';
import type { Task } from '@/store/tasks-store';

type TaskItemProps = {
  task: Task;
  onToggle: (id: string) => void;
  onRemove: (id: string) => void;
  onRename: (id: string, title: string) => void;
};

export function TaskItem({ task, onToggle, onRemove, onRename }: TaskItemProps) {
  const theme = useTheme();
  const primary = task.title || task.subject || '';
  const showSubject = !!task.subject && !!task.title;
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(task.title);

  function startEdit() {
    if (task.done) return;
    haptics.impact();
    setDraft(task.title);
    setEditing(true);
  }

  function commit() {
    setEditing(false);
    if (draft.trim() !== task.title) onRename(task.id, draft);
  }

  return (
    <Animated.View
      entering={FadeIn.duration(220)}
      exiting={FadeOut.duration(160)}
      layout={LinearTransition.springify().damping(18)}
      style={[
        styles.row,
        { backgroundColor: theme.surface, borderColor: theme.border },
        !task.done && cardShadow(theme.shadow, 'soft'),
      ]}>
      <Pressable
        onPress={() => {
          if (editing) return;
          haptics.tap();
          onToggle(task.id);
        }}
        onLongPress={startEdit}
        delayLongPress={350}
        hitSlop={6}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: task.done }}
        accessibilityLabel={primary}
        accessibilityHint="Düzenlemek için basılı tut"
        accessibilityActions={[{ name: 'longpress', label: 'Düzenle' }]}
        onAccessibilityAction={(e) => e.nativeEvent.actionName === 'longpress' && startEdit()}
        style={styles.main}>
        <View
          style={[
            styles.check,
            { borderColor: task.done ? 'transparent' : theme.borderStrong },
          ]}>
          {task.done && (
            <Animated.View entering={ZoomIn.springify().damping(14)} style={StyleSheet.absoluteFill}>
              <LinearGradient colors={AccentGradient} style={[StyleSheet.absoluteFill, styles.checkFill]}>
                <Icon ios="checkmark" android="check" size={14} color={theme.onAccent} />
              </LinearGradient>
            </Animated.View>
          )}
        </View>

        <View style={styles.text}>
          {editing ? (
            <TextInput
              value={draft}
              onChangeText={setDraft}
              onSubmitEditing={commit}
              onBlur={commit}
              autoFocus
              selectTextOnFocus
              returnKeyType="done"
              maxLength={80}
              placeholder={task.subject ? `${task.subject} · konu` : 'Görev'}
              placeholderTextColor={theme.textSecondary}
              style={[styles.title, styles.input, { color: theme.text, borderColor: theme.accent }]}
              accessibilityLabel="Görevi düzenle"
            />
          ) : (
            <ThemedText
              type="smallBold"
              numberOfLines={2}
              style={[
                styles.title,
                task.done && { textDecorationLine: 'line-through', color: theme.textSecondary },
              ]}>
              {primary}
            </ThemedText>
          )}

          {(showSubject || task.carried) && (
            <View style={styles.metaRow}>
              {showSubject && (
                <View style={[styles.tag, { backgroundColor: task.done ? theme.backgroundElement : theme.accentSoft }]}>
                  <ThemedText
                    style={[styles.tagText, { color: task.done ? theme.textSecondary : theme.accentStrong }]}>
                    {task.subject}
                  </ThemedText>
                </View>
              )}
              {task.carried && !task.done && (
                <View style={[styles.tag, styles.tagRow, { backgroundColor: theme.backgroundElement }]}>
                  <Icon ios="arrow.uturn.right" android="redo" size={10} color={theme.textSecondary} />
                  <ThemedText style={[styles.tagText, { color: theme.textSecondary }]}>Dünden</ThemedText>
                </View>
              )}
            </View>
          )}
        </View>
      </Pressable>

      <Pressable
        onPress={() => {
          haptics.tap();
          onRemove(task.id);
        }}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={`${primary} görevini sil`}
        style={({ pressed }) => [
          styles.delete,
          { backgroundColor: pressed ? theme.dangerSoft : 'transparent' },
        ]}>
        {({ pressed }) => (
          <Icon
            ios="trash"
            android="delete"
            size={16}
            color={pressed ? theme.danger : theme.textSecondary}
          />
        )}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: Radius.md,
    borderWidth: 1,
    paddingLeft: Spacing.three,
    paddingRight: Spacing.two,
  },
  main: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingVertical: 14,
  },
  check: {
    width: 24,
    height: 24,
    borderRadius: 24,
    borderWidth: 2,
    overflow: 'hidden',
  },
  checkFill: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    flex: 1,
    gap: 6,
  },
  title: {
    fontSize: 15,
  },
  input: {
    fontWeight: '700',
    borderBottomWidth: 1.5,
    paddingVertical: Platform.select({ ios: 2, default: 0 }),
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  tag: {
    paddingVertical: 2,
    paddingHorizontal: 8,
    borderRadius: Radius.pill,
  },
  tagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  tagText: {
    fontSize: 11,
    lineHeight: 16,
    fontWeight: '700',
  },
  delete: {
    width: 36,
    height: 36,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
