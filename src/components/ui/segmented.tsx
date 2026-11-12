import type { AndroidSymbol, SFSymbol } from 'expo-symbols';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { cardShadow, Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { haptics } from '@/lib/haptics';

const PADDING = 4;

export type SegmentOption<T extends string> = {
  value: T;
  label: string;
  icon?: { ios: SFSymbol; android: AndroidSymbol };
};

type SegmentedProps<T extends string> = {
  options: readonly SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  disabled?: boolean;
  size?: 'md' | 'sm';
};

/** Kayan göstergeli segment seçici. */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  disabled,
  size = 'md',
}: SegmentedProps<T>) {
  const theme = useTheme();
  const [width, setWidth] = useState(0);
  const index = Math.max(0, options.findIndex((o) => o.value === value));
  const x = useSharedValue(index);

  useEffect(() => {
    x.value = withTiming(index, { duration: 240 });
  }, [index, x]);

  const count = options.length;
  const indicatorStyle = useAnimatedStyle(() => {
    const optionWidth = (width - PADDING * 2) / count;
    return { width: optionWidth, transform: [{ translateX: x.value * optionWidth }] };
  });

  return (
    <View
      accessibilityRole="tablist"
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={[styles.pill, { backgroundColor: theme.backgroundElement }, disabled && styles.disabled]}>
      {width > 0 && (
        <Animated.View
          style={[
            styles.indicator,
            indicatorStyle,
            { backgroundColor: theme.surface },
            cardShadow(theme.shadow, 'soft'),
          ]}
        />
      )}
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            style={[styles.option, size === 'sm' && styles.optionSm]}
            disabled={disabled}
            accessibilityRole="tab"
            accessibilityState={{ selected, disabled }}
            onPress={() => {
              if (selected) return;
              haptics.tap();
              onChange(option.value);
            }}>
            {option.icon && (
              <Icon
                ios={option.icon.ios}
                android={option.icon.android}
                size={15}
                color={selected ? theme.accent : theme.textSecondary}
              />
            )}
            <ThemedText type="smallBold" style={{ color: selected ? theme.text : theme.textSecondary }}>
              {option.label}
            </ThemedText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignSelf: 'stretch',
    borderRadius: Radius.pill,
    padding: PADDING,
  },
  disabled: {
    opacity: 0.55,
  },
  indicator: {
    position: 'absolute',
    top: PADDING,
    bottom: PADDING,
    left: PADDING,
    borderRadius: Radius.pill,
  },
  option: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: Radius.pill,
  },
  optionSm: {
    paddingVertical: 7,
  },
});
