import AsyncStorage from '@react-native-async-storage/async-storage';

export const StorageKeys = {
  timer: 'odak:timer:v1',
  tasks: 'odak:tasks:v1',
  settings: 'odak:settings:v1',
} as const;

export async function loadJSON<T>(key: string): Promise<T | null> {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch (error) {
    console.warn(`[storage] "${key}" okunamadı`, error);
    return null;
  }
}

export async function saveJSON(key: string, value: unknown) {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.warn(`[storage] "${key}" kaydedilemedi`, error);
  }
}
