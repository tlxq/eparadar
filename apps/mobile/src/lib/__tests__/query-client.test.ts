import { describe, expect, it } from '@jest/globals';
import { NetworkStateType } from 'expo-network';

import { isOnlineState } from '@/lib/queryClient';

describe('isOnlineState', () => {
  it('is offline only when the phone says so', () => {
    const wifi = NetworkStateType.WIFI;
    expect(isOnlineState({ type: wifi, isConnected: true, isInternetReachable: true })).toBe(true);
    expect(isOnlineState({ type: wifi, isConnected: true })).toBe(true);
    expect(isOnlineState({ type: wifi, isConnected: true, isInternetReachable: false })).toBe(
      false,
    );
    expect(isOnlineState({ type: NetworkStateType.NONE, isConnected: false })).toBe(false);
  });
});
