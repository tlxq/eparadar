import { MINIMUM_AGE } from '@eparadar/legal';
import { requestAgeRangeAsync, requestAgeSignalsAccessAsync } from 'expo-age-range';
import { Platform } from 'react-native';

export async function phoneSaysTooYoung(): Promise<boolean> {
  if (Platform.OS !== 'ios' && Platform.OS !== 'android') return false;
  try {
    if (Platform.OS === 'android' && (await requestAgeSignalsAccessAsync()) !== 'SHARED') {
      return false;
    }
    const range = await requestAgeRangeAsync({ threshold1: MINIMUM_AGE });
    return typeof range.upperBound === 'number' && range.upperBound < MINIMUM_AGE;
  } catch {
    return false;
  }
}
