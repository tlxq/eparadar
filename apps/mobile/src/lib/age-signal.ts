import { MINIMUM_AGE } from '@eparadar/legal';
import { requestAgeRangeAsync, requestAgeSignalsAccessAsync } from 'expo-age-range';
import { Platform } from 'react-native';

export const ANDROID_AGE_SIGNAL_TIMEOUT_MS = 5000;

async function askPhone(): Promise<boolean> {
  if (Platform.OS === 'android' && (await requestAgeSignalsAccessAsync()) !== 'SHARED') {
    return false;
  }
  const range = await requestAgeRangeAsync({ threshold1: MINIMUM_AGE });
  return typeof range.upperBound === 'number' && range.upperBound < MINIMUM_AGE;
}

export async function phoneSaysTooYoung(): Promise<boolean> {
  if (Platform.OS !== 'ios' && Platform.OS !== 'android') return false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    if (Platform.OS === 'ios') return await askPhone();
    const noAnswer = new Promise<boolean>((resolve) => {
      timer = setTimeout(() => resolve(false), ANDROID_AGE_SIGNAL_TIMEOUT_MS);
    });
    return await Promise.race([askPhone(), noAnswer]);
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}
