import { getApps } from '@react-native-firebase/app';
import { getCrashlytics, recordError } from '@react-native-firebase/crashlytics';

export function reportError(error: Error): void {
  if (getApps().length === 0) return;
  recordError(getCrashlytics(), error);
}
