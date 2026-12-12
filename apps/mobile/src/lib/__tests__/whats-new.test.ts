import { beforeEach, describe, expect, it } from '@jest/globals';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { claimWhatsNew, LAST_SEEN_VERSION_KEY } from '../whats-new';

const notes = { '0.3.0': ['Nu kan du bjuda in polare.'] } as const;

describe('what is new', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it('shows nothing on a fresh install, and remembers the version', async () => {
    expect(await claimWhatsNew('0.3.0', notes)).toBeNull();
    expect(await AsyncStorage.getItem(LAST_SEEN_VERSION_KEY)).toBe('0.3.0');
  });

  it('shows the lines once after an update', async () => {
    await AsyncStorage.setItem(LAST_SEEN_VERSION_KEY, '0.2.0');
    expect(await claimWhatsNew('0.3.0', notes)).toEqual(['Nu kan du bjuda in polare.']);
    expect(await claimWhatsNew('0.3.0', notes)).toBeNull();
  });

  it('shows nothing when the version has no lines, but remembers it', async () => {
    await AsyncStorage.setItem(LAST_SEEN_VERSION_KEY, '0.2.0');
    expect(await claimWhatsNew('0.3.1', notes)).toBeNull();
    expect(await AsyncStorage.getItem(LAST_SEEN_VERSION_KEY)).toBe('0.3.1');
  });
});
