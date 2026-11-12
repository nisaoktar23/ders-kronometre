import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

const supported = Platform.OS === 'ios' || Platform.OS === 'android';
let enabled = supported;

/** Ayarlar ekranındaki "Titreşim" anahtarı tarafından çağrılır. */
export function setHapticsEnabled(value: boolean) {
  enabled = supported && value;
}

/** Haptik geri bildirim desteklenmeyen platformlarda sessizce yok sayılır. */
export const haptics = {
  tap() {
    if (enabled) Haptics.selectionAsync().catch(() => {});
  },
  impact() {
    if (enabled) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
  },
  success() {
    if (enabled) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  },
};
