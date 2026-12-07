import { MINIMUM_AGE } from '@eparadar/legal';
import { Platform } from 'react-native';

type AgeRange = { lowerBound?: number | null; upperBound?: number | null };
type AgeRangeModule = {
  requestAgeRangeAsync: (options: { threshold1?: number }) => Promise<AgeRange>;
  requestAgeSignalsAccessAsync?: () => Promise<{ status?: string }>;
};

function loadModule(): AgeRangeModule | null {
  try {
    return require('expo-age-range') as AgeRangeModule;
  } catch {
    return null;
  }
}

export async function phoneSaysTooYoung(): Promise<boolean> {
  if (Platform.OS !== 'ios' && Platform.OS !== 'android') return false;
  const module = loadModule();
  if (!module) return false;
  try {
    if (Platform.OS === 'android' && module.requestAgeSignalsAccessAsync) {
      const access = await module.requestAgeSignalsAccessAsync();
      if (access.status !== 'SHARED') return false;
    }
    const range = await module.requestAgeRangeAsync({ threshold1: MINIMUM_AGE });
    return typeof range.upperBound === 'number' && range.upperBound < MINIMUM_AGE;
  } catch {
    return false;
  }
}
