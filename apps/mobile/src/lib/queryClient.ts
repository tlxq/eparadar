import { focusManager, QueryClient } from '@tanstack/react-query';
import { AppState, Platform } from 'react-native';
import { MINUTE_MS } from '@/lib/time';

export const SIGNED_URL_REFRESH_MS = 50 * MINUTE_MS;

export const queryClient = new QueryClient();

if (Platform.OS !== 'web') {
  focusManager.setEventListener((handleFocus) => {
    const subscription = AppState.addEventListener('change', (state) => {
      handleFocus(state === 'active');
    });
    return () => subscription.remove();
  });
}
