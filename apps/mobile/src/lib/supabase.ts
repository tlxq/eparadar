import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { AppState } from 'react-native';

import { signOutWhenAccountGone } from '@/lib/account-gone';
import { retryWhenTokenTooFresh } from '@/lib/retry-fresh-token';
import type { Database } from '@/lib/database.types';
import { ON_WEB } from '@/lib/platform';

const envUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const envKey = process.env.EXPO_PUBLIC_SUPABASE_KEY;
if (!envUrl || !envKey) {
  throw new Error(
    'EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_KEY must be set (see apps/mobile/.env.example)',
  );
}
const supabaseUrl: string = envUrl;
const supabaseKey: string = envKey;
const isNative = !ON_WEB;

function isSignOutRequest(input: RequestInfo | URL) {
  const url = input instanceof URL ? input.href : typeof input === 'string' ? input : input.url;
  return url.includes('/auth/v1/logout');
}

const fetchAndWatchAccount = async (input: RequestInfo | URL, init?: RequestInit) => {
  const response = await retryWhenTokenTooFresh(await fetch(input, init), () => fetch(input, init));
  if (!response.ok && !isSignOutRequest(input)) {
    signOutWhenAccountGone(response.clone(), {
      hasSession: async () => !!(await supabase.auth.getSession()).data.session,
      signOutLocal: () => supabase.auth.signOut({ scope: 'local' }),
    }).catch(() => {});
  }
  return response;
};

export const supabase = createClient<Database>(supabaseUrl, supabaseKey, {
  global: { fetch: fetchAndWatchAccount },
  db: { retry: false },
  auth: {
    storage: isNative ? AsyncStorage : undefined,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

if (isNative) {
  AppState.addEventListener('change', (state) => {
    if (state === 'active') {
      supabase.auth.startAutoRefresh();
    } else {
      supabase.auth.stopAutoRefresh();
    }
  });
}
