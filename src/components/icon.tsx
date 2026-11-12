import type { AndroidSymbol, SFSymbol } from 'expo-symbols';
import { SymbolView } from 'expo-symbols';
import { StyleProp, ViewStyle } from 'react-native';

type IconProps = {
  ios: SFSymbol;
  android: AndroidSymbol;
  size?: number;
  color: string;
  style?: StyleProp<ViewStyle>;
};

/** Cross-platform icon: SF Symbols on iOS, Material Symbols on Android/web. */
export function Icon({ ios, android, size = 22, color, style }: IconProps) {
  return (
    <SymbolView
      name={{ ios, android, web: android }}
      size={size}
      tintColor={color}
      resizeMode="scaleAspectFit"
      style={[{ width: size, height: size }, style]}
    />
  );
}
