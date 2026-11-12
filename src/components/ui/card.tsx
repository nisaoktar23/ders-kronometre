import { StyleSheet, View, type ViewProps } from 'react-native';

import { cardShadow, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type CardProps = ViewProps & { elevation?: 'soft' | 'raised' };

/** Uygulama genelindeki yüzey kartı: tema rengi, ince kenar, sıcak gölge. */
export function Card({ style, elevation = 'soft', ...rest }: CardProps) {
  const theme = useTheme();
  return (
    <View
      style={[
        styles.card,
        { backgroundColor: theme.surface, borderColor: theme.border },
        cardShadow(theme.shadow, elevation),
        style,
      ]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: Spacing.four,
  },
});
