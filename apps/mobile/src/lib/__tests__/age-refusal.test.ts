import { beforeEach, describe, expect, it } from '@jest/globals';
import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  canCorrectBirthDate,
  deviceIsRefused,
  markDeviceRefused,
  startBirthDateCorrection,
} from '@/lib/age-refusal';

describe('age refusal', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it('allows one correction after the first refusal, then is final', async () => {
    expect(await deviceIsRefused()).toBe(false);
    await markDeviceRefused();
    expect(await deviceIsRefused()).toBe(true);
    expect(await canCorrectBirthDate()).toBe(true);

    await startBirthDateCorrection();
    expect(await deviceIsRefused()).toBe(false);
    expect(await canCorrectBirthDate()).toBe(false);

    await markDeviceRefused();
    expect(await deviceIsRefused()).toBe(true);
    expect(await canCorrectBirthDate()).toBe(false);
    await startBirthDateCorrection();
    expect(await deviceIsRefused()).toBe(true);
  });

  it('is final at once when asked and for stored legacy refusals', async () => {
    await markDeviceRefused({ final: true });
    expect(await canCorrectBirthDate()).toBe(false);
    await AsyncStorage.setItem('age-refused', '1');
    expect(await deviceIsRefused()).toBe(true);
    expect(await canCorrectBirthDate()).toBe(false);
  });
});
