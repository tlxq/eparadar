import { startActivityAsync } from 'expo-intent-launcher';
import { Linking, Platform } from 'react-native';

const MAIN = 'android.intent.action.MAIN';
const NEW_TASK = 0x10000000;

export async function openMailApp(): Promise<boolean> {
  try {
    if (Platform.OS === 'android') {
      await startActivityAsync(MAIN, {
        category: 'android.intent.category.APP_EMAIL',
        flags: NEW_TASK,
      });
      return true;
    }
    if (Platform.OS === 'ios') {
      await Linking.openURL('message://');
      return true;
    }
  } catch {
    return false;
  }
  return false;
}
