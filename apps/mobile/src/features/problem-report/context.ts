import Constants from 'expo-constants';
import { Platform } from 'react-native';

const SHAKE_THRESHOLD_G = 2.5;
export const SHAKE_COOLDOWN_MS = 3000;

export function screenName(segments: readonly string[]): string {
  const name = segments.filter((segment) => !segment.startsWith('(')).join('/');
  return name || 'start';
}

export function showsFriendsOnMap(screen: string): boolean {
  return screen === 'karta';
}

export function isShake(x: number, y: number, z: number): boolean {
  return Math.sqrt(x * x + y * y + z * z) > SHAKE_THRESHOLD_G;
}

export function appVersion(): string {
  return Constants.expoConfig?.version ?? '–';
}

export function deviceName(): string {
  if (Platform.OS === 'android') {
    const { Brand, Model, Release } = Platform.constants as {
      Brand?: string;
      Model?: string;
      Release?: string;
    };
    return [Brand, Model, Release ? `Android ${Release}` : null].filter(Boolean).join(' ');
  }
  if (Platform.OS === 'ios') return `iOS ${Platform.Version}`;
  return Platform.OS;
}
