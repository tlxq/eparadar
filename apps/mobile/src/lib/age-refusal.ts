import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'age-refused';

export async function deviceIsRefused(): Promise<boolean> {
  try {
    return (await AsyncStorage.getItem(KEY)) === '1';
  } catch {
    return false;
  }
}

export async function markDeviceRefused(): Promise<void> {
  try {
    await AsyncStorage.setItem(KEY, '1');
  } catch {
    return;
  }
}
