import { Fragment, useEffect, useRef, type ReactNode } from 'react';
import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  Inter_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/inter';
import { Fredoka_600SemiBold, Fredoka_700Bold } from '@expo-google-fonts/fredoka';
import { QueryClientProvider } from '@tanstack/react-query';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider, useRouter } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useColorScheme } from 'react-native';

import { webScreenLayout } from '@/components/app-only';
import { ChooseHost } from '@/components/choose-host';
import { ConfirmSheetHost } from '@/components/confirm-sheet';
import { EnvBadge } from '@/components/env-badge';
import { ErrorFallback } from '@/components/error-fallback';
import { ToastHost } from '@/components/toast-host';
import { WhatsNewSheet } from '@/components/whats-new-sheet';
import { UpdateRequired } from '@/components/update-required';
import { WebFrame } from '@/components/web-frame';
import { confirmSignOut } from '@/features/auth/confirm-sign-out';
import { useUnreadChatCount } from '@/features/chat/hooks';
import { useFriendRequests } from '@/features/friends/hooks';
import { useAuthLinks } from '@/features/auth/use-auth-links';
import { ReportSheetHost } from '@/features/moderation/report-sheet';
import { PersonSheetHost } from '@/features/people/person-sheet';
import { ProblemReportHost } from '@/features/problem-report/problem-report-sheet';
import { ShareSheetHost } from '@/features/feed/components/share-sheet';
import { trackEvent } from '@/lib/analytics';
import { useStoreLinkIfTooOld } from '@/lib/app-version';
import { queryClient } from '@/lib/queryClient';
import { applySession } from '@/lib/session-change';
import { recordAppDay } from '@/lib/store-rating';
import { useWhatsNew } from '@/lib/whats-new';
import { useLocationSync } from '@/features/map/use-location-sync';
import { clearWebReturn, signedInHome } from '@/lib/web-return';
import {
  setNotificationNavigationReady,
  setupNotificationResponseListener,
  syncPushTokenIfGranted,
} from '@/lib/push-notifications';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/store/auth';
import { ON_WEB } from '@/lib/platform';

SplashScreen.preventAutoHideAsync();

const RATING_DELAY_MS = 8000;
const rootScreenLayout = webScreenLayout('root');

function AppWebFrame({ children }: { children: ReactNode }) {
  const { data: requests } = useFriendRequests();
  const unreadChats = useUnreadChatCount();
  return (
    <WebFrame
      friendRequests={requests?.length ?? 0}
      unreadChats={unreadChats}
      onSignOut={confirmSignOut}
    >
      {children}
    </WebFrame>
  );
}

const Frame = ON_WEB ? AppWebFrame : Fragment;

function LocationSync() {
  useLocationSync();
  return null;
}

function seeThrough(theme: typeof DefaultTheme): typeof DefaultTheme {
  if (!ON_WEB) return theme;
  return { ...theme, colors: { ...theme.colors, background: 'transparent' } };
}

const NAV_THEMES = { dark: seeThrough(DarkTheme), light: seeThrough(DefaultTheme) };

function RootLayout() {
  const colorScheme = useColorScheme();
  const session = useAuthStore((state) => state.session);
  const initializing = useAuthStore((state) => state.initializing);
  const [fontsLoaded] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    Inter_800ExtraBold,
    Fredoka_600SemiBold,
    Fredoka_700Bold,
  });

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      await applySession(data.session);
      if (data.session) clearWebReturn();
      useAuthStore.getState().setInitializing(false);
      trackEvent('app_opened');
      if (data.session) syncPushTokenIfGranted(data.session.user.id);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, newSession) => {
      applySession(newSession);
      if (newSession) syncPushTokenIfGranted(newSession.user.id);
    });

    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => setupNotificationResponseListener(), []);

  useAuthLinks();
  const storeLink = useStoreLinkIfTooOld();

  const router = useRouter();
  const wasSignedIn = useRef<boolean | null>(null);
  const signedIn = !!session;
  useEffect(() => {
    if (initializing) return;
    if (wasSignedIn.current === false && signedIn) router.replace(signedInHome());
    wasSignedIn.current = signedIn;
  }, [initializing, signedIn, router]);

  const ready = !initializing && fontsLoaded && !!session;
  const whatsNew = useWhatsNew(ready);
  useEffect(() => {
    if (!ready) return;
    const timer = setTimeout(() => void recordAppDay(), RATING_DELAY_MS);
    return () => clearTimeout(timer);
  }, [ready]);

  useEffect(() => {
    setNotificationNavigationReady(ready);
  }, [ready]);

  useEffect(() => {
    if (!initializing && fontsLoaded) {
      SplashScreen.hideAsync();
    }
  }, [initializing, fontsLoaded]);

  if (initializing || !fontsLoaded) {
    return null;
  }

  if (storeLink) {
    return (
      <ThemeProvider value={colorScheme === 'dark' ? NAV_THEMES.dark : NAV_THEMES.light}>
        <StatusBar style={colorScheme === 'dark' ? 'light' : 'dark'} />
        <UpdateRequired storeLink={storeLink} />
      </ThemeProvider>
    );
  }

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider value={colorScheme === 'dark' ? NAV_THEMES.dark : NAV_THEMES.light}>
        <StatusBar style={colorScheme === 'dark' ? 'light' : 'dark'} />
        <Frame>
          <Stack
            screenLayout={rootScreenLayout}
            screenOptions={{
              headerShown: false,
            }}
          >
            <Stack.Protected guard={!session} redirectTo={{ name: '(tabs)' }}>
              <Stack.Screen name="(auth)" />
            </Stack.Protected>
            <Stack.Protected guard={!!session} redirectTo={{ name: '(auth)' }}>
              <Stack.Screen name="(tabs)" />
              <Stack.Screen name="age" options={{ gestureEnabled: false, animation: 'fade' }} />
              <Stack.Screen
                name="onboarding"
                options={{ gestureEnabled: false, animation: 'fade' }}
              />
              <Stack.Screen name="post/new" options={{ presentation: 'modal' }} />
              <Stack.Screen name="cars/new" options={{ presentation: 'modal' }} />
              <Stack.Screen name="cars/[id]/index" />
              <Stack.Screen name="cars/[id]/edit" options={{ presentation: 'modal' }} />
              <Stack.Screen name="person/[id]" />
              <Stack.Screen name="chat/new" options={{ presentation: 'modal' }} />
              <Stack.Screen name="chat/[id]" />
              <Stack.Screen name="friends/add" options={{ presentation: 'modal' }} />
              <Stack.Screen name="u/[username]" options={{ presentation: 'modal' }} />
              <Stack.Screen name="friends/scan" options={{ presentation: 'fullScreenModal' }} />
              <Stack.Screen name="group/[id]" />
              <Stack.Screen name="post/[id]" />
              <Stack.Screen name="group/add-members" options={{ presentation: 'modal' }} />
              <Stack.Screen name="settings" />
              <Stack.Screen name="blocked" />
              <Stack.Screen name="notifications" />
              <Stack.Screen name="admin" />
              <Stack.Screen name="delete-account" />
              <Stack.Screen name="change-password" />
              <Stack.Screen name="change-email" />
              <Stack.Screen name="meetups/index" />
              <Stack.Screen name="meetups/create" options={{ presentation: 'modal' }} />
              <Stack.Screen name="meetups/[id]" options={{ presentation: 'modal' }} />
              <Stack.Screen name="meetups/edit" options={{ presentation: 'modal' }} />
            </Stack.Protected>
            <Stack.Screen
              name="age-refused"
              options={{ gestureEnabled: false, animation: 'fade' }}
            />
            <Stack.Screen name="bekrafta" options={{ gestureEnabled: false, animation: 'fade' }} />
            <Stack.Screen name="privacy" />
            <Stack.Screen name="terms" />
            <Stack.Screen name="community" />
          </Stack>
        </Frame>
        {session ? <LocationSync /> : null}
        {session ? <PersonSheetHost /> : null}
        {session ? <ReportSheetHost /> : null}
        {session ? <ShareSheetHost /> : null}
        {session ? <ProblemReportHost /> : null}
        {session ? <WhatsNewSheet lines={whatsNew.lines} onClose={whatsNew.dismiss} /> : null}
        <ChooseHost />
        <ConfirmSheetHost />
        <EnvBadge />
        <ToastHost />
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export { ErrorFallback as ErrorBoundary };

export default RootLayout;
