import { focusManager, onlineManager, QueryClient } from '@tanstack/react-query';
import * as Network from 'expo-network';
import { AppState, Platform } from 'react-native';
import { MINUTE_MS } from '@/lib/time';

export const SIGNED_URL_REFRESH_MS = 50 * MINUTE_MS;

export const queryClient = new QueryClient();

export function isOnlineState(state: Network.NetworkState) {
  return state.isConnected !== false && state.isInternetReachable !== false;
}

if (Platform.OS !== 'web') {
  focusManager.setEventListener((handleFocus) => {
    const subscription = AppState.addEventListener('change', (state) => {
      handleFocus(state === 'active');
    });
    return () => subscription.remove();
  });

  onlineManager.setEventListener((setOnline) => {
    Network.getNetworkStateAsync()
      .then((state) => setOnline(isOnlineState(state)))
      .catch(() => {});
    const subscription = Network.addNetworkStateListener((state) =>
      setOnline(isOnlineState(state)),
    );
    return () => subscription.remove();
  });
}
