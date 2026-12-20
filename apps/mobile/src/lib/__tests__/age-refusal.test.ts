import { beforeEach, describe, expect, it } from '@jest/globals';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { markAgeRefused, wasAgeRefused } from '../age-refusal';

describe('age refusal flag', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it('is off on a fresh phone', async () => {
    expect(await wasAgeRefused()).toBe(false);
  });

  it('stays on once a refusal is marked', async () => {
    await markAgeRefused();
    expect(await wasAgeRefused()).toBe(true);
  });
});
