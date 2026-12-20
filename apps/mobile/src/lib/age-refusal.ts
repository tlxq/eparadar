import AsyncStorage from '@react-native-async-storage/async-storage';

const REFUSED_KEY = 'age-refused';

export async function markAgeRefused(): Promise<void> {
  try {
    await AsyncStorage.setItem(REFUSED_KEY, '1');
  } catch {
    return;
  }
}

export async function wasAgeRefused(): Promise<boolean> {
  try {
    return (await AsyncStorage.getItem(REFUSED_KEY)) === '1';
  } catch {
    return false;
  }
}
