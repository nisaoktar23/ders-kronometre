import {
  Tabs,
  TabList,
  TabTrigger,
  TabSlot,
  TabTriggerSlotProps,
  TabListProps,
} from 'expo-router/ui';
import type { AndroidSymbol, SFSymbol } from 'expo-symbols';
import { Pressable, type PressableProps, StyleSheet, useWindowDimensions, View } from 'react-native';

import { Icon } from './icon';
import { ThemedText } from './themed-text';
import { ThemedView } from './themed-view';

import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const TAB_ICONS: Record<string, { ios: SFSymbol; android: AndroidSymbol }> = {
  index: { ios: 'stopwatch.fill', android: 'timer' },
  plan: { ios: 'checklist', android: 'checklist' },
  history: { ios: 'clock.arrow.circlepath', android: 'history' },
  stats: { ios: 'chart.bar.fill', android: 'bar_chart' },
  settings: { ios: 'gearshape.fill', android: 'settings' },
};

export default function AppTabs() {
  return (
    <Tabs>
      <TabSlot style={{ height: '100%' }} />
      <TabList asChild>
        <CustomTabList>
          <TabTrigger name="index" href="/" asChild>
            <TabButton icons={TAB_ICONS.index}>Sayaç</TabButton>
          </TabTrigger>
          <TabTrigger name="plan" href="/plan" asChild>
            <TabButton icons={TAB_ICONS.plan}>Plan</TabButton>
          </TabTrigger>
          <TabTrigger name="history" href="/history" asChild>
            <TabButton icons={TAB_ICONS.history}>Geçmiş</TabButton>
          </TabTrigger>
          <TabTrigger name="stats" href="/stats" asChild>
            <TabButton icons={TAB_ICONS.stats}>İstatistik</TabButton>
          </TabTrigger>
          <TabTrigger name="settings" href="/settings" asChild>
            <TabButton icons={TAB_ICONS.settings}>Ayarlar</TabButton>
          </TabTrigger>
        </CustomTabList>
      </TabList>
    </Tabs>
  );
}

type TabButtonProps = TabTriggerSlotProps & {
  icons: { ios: SFSymbol; android: AndroidSymbol };
};

const COMPACT_BREAKPOINT = 640;

export function TabButton({ children, isFocused, icons, ...props }: TabButtonProps) {
  const theme = useTheme();
  // Dar ekranda 5 sekme sığsın diye yalnızca ikon; seçili sekme etiketini korur.
  const compact = useWindowDimensions().width < COMPACT_BREAKPOINT;
  const showLabel = !compact || isFocused;

  return (
    <Pressable
      {...(props as PressableProps)}
      accessibilityLabel={typeof children === 'string' ? children : undefined}
      style={({ pressed }) => pressed && styles.pressed}>
      <View style={[styles.tabButtonView, isFocused && { backgroundColor: theme.accentSoft }]}>
        <Icon
          ios={icons.ios}
          android={icons.android}
          size={18}
          color={isFocused ? theme.accent : theme.textSecondary}
        />
        {showLabel && (
          <ThemedText type="smallBold" themeColor={isFocused ? 'text' : 'textSecondary'}>
            {children}
          </ThemedText>
        )}
      </View>
    </Pressable>
  );
}

export function CustomTabList(props: TabListProps) {
  const theme = useTheme();

  return (
    <View {...props} style={styles.tabListContainer}>
      <ThemedView type="surface" style={[styles.innerContainer, { borderColor: theme.border }]}>
        <View style={[styles.brandMark, { backgroundColor: theme.accentSoft }]}>
          <Icon ios="bolt.fill" android="bolt" size={14} color={theme.accent} />
        </View>

        {props.children}
      </ThemedView>
    </View>
  );
}

const styles = StyleSheet.create({
  tabListContainer: {
    position: 'absolute',
    width: '100%',
    padding: Spacing.three,
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
  },
  innerContainer: {
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.three,
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    flexGrow: 1,
    justifyContent: 'space-between',
    gap: Spacing.one,
    maxWidth: MaxContentWidth,
    boxShadow: '0 18px 40px -18px rgba(0,0,0,0.35)',
  },
  brandMark: {
    width: 32,
    height: 32,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.one,
  },
  pressed: {
    opacity: 0.7,
  },
  tabButtonView: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: Spacing.one,
    paddingHorizontal: Spacing.three,
    borderRadius: Spacing.three,
  },
});
