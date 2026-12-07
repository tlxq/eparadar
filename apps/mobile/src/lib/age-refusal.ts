import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'age-refused';
const FIRST = 'first';
const RETRY = 'retry';
const FINAL = '1';

async function read(): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(KEY);
  } catch {
    return null;
  }
}

async function write(value: string): Promise<void> {
  try {
    await AsyncStorage.setItem(KEY, value);
  } catch {
    return;
  }
}

export async function deviceIsRefused(): Promise<boolean> {
  const value = await read();
  return value === FIRST || value === FINAL;
}

export async function canCorrectBirthDate(): Promise<boolean> {
  return (await read()) === FIRST;
}

export async function startBirthDateCorrection(): Promise<void> {
  if ((await read()) === FIRST) await write(RETRY);
}

export async function markDeviceRefused({
  final = false,
}: { final?: boolean } = {}): Promise<void> {
  const value = await read();
  if (final || value === RETRY || value === FINAL) await write(FINAL);
  else await write(FIRST);
}
