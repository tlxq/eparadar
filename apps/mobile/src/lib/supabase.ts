import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

import { signOutWhenAccountGone } from '@/lib/account-gone';
import type { Database } from '@/lib/database.types';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY must be set (see apps/mobile/.env.example)',
  );
}
const isNative = Platform.OS !== 'web';

function isSignOutRequest(input: RequestInfo | URL) {
  const url = input instanceof URL ? input.href : typeof input === 'string' ? input : input.url;
  return url.includes('/auth/v1/logout');
}

const fetchAndWatchAccount = async (input: RequestInfo | URL, init?: RequestInit) => {
  const response = await fetch(input, init);
  if (!response.ok && !isSignOutRequest(input)) {
    signOutWhenAccountGone(response.clone(), {
      hasSession: async () => !!(await supabase.auth.getSession()).data.session,
      signOutLocal: () => supabase.auth.signOut({ scope: 'local' }),
    }).catch(() => {});
  }
  return response;
};

export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey, {
  global: { fetch: fetchAndWatchAccount },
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
