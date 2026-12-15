import type { ReactNode } from 'react';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Link, router, usePathname } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { Badge } from '@/components/badge';
import { Button } from '@/components/button';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { confirmSignOut } from '@/features/auth/confirm-sign-out';
import { useTheme } from '@/hooks/use-theme';
import { t } from '@/i18n';
import { WEBSITE_URL } from '@/lib/app-version';
import { useAuthStore } from '@/store/auth';
import { WEB_ROUTES } from '@/lib/web-routes';

const COLUMN_WIDTH = 600;
const AUTH_WIDTH = 1040;

const NAV = [
  { href: '/feed', label: 'tabs.feed' },
  { href: '/chat', label: 'tabs.chat' },
  { href: '/karta', label: 'tabs.map' },
  { href: '/meetups', label: 'words.meet' },
  { href: '/friends', label: 'words.friends' },
  { href: '/profile', label: 'tabs.profile' },
] as const;

function WebNav({ friendRequests, unreadChats }: { friendRequests: number; unreadChats: number }) {
  const theme = useTheme();
  const pathname = usePathname();
  return (
    <View
      accessibilityLabel={t('web.navLabel')}
      style={[styles.nav, { borderBottomColor: theme.separator }]}
    >
      <View style={styles.navInner}>
        {NAV.map((item) => {
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          const count =
            item.href === '/friends' ? friendRequests : item.href === '/chat' ? unreadChats : 0;
          const badgeLabel =
            item.href === '/chat'
              ? t('tabs.chatBadge', { count })
              : t('tabs.friendsBadge', { count });
          return (
            <Pressable
              key={item.href}
              accessibilityRole="link"
              accessibilityLabel={count > 0 ? badgeLabel : undefined}
              accessibilityState={{ selected: active }}
              onPress={() => router.navigate(item.href)}
              style={[styles.navItem, active && { borderBottomColor: theme.brandOnSurface }]}
            >
              <ThemedText type="smallBold" themeColor={active ? 'text' : 'textSecondary'}>
                {t(item.label)}
              </ThemedText>
              {count > 0 ? <Badge label={count} borderColor={theme.background} /> : null}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export function WebFrame({
  children,
  friendRequests = 0,
  unreadChats = 0,
}: {
  children: ReactNode;
  friendRequests?: number;
  unreadChats?: number;
}) {
  const theme = useTheme();
  const signedIn = useAuthStore((state) => !!state.session);
  const pathname = usePathname();
  const wide = !signedIn && WEB_ROUTES.auth.has(pathname.slice(1));
  const inSetup = WEB_ROUTES.setup.has(pathname.slice(1));

  return (
    <LinearGradient colors={[theme.gradientTop, theme.background]} style={styles.page}>
      <View style={[styles.bar, { borderBottomColor: theme.separator }]}>
        <View style={styles.barInner}>
          <Link href={signedIn ? '/profile' : WEBSITE_URL} asChild>
            <Pressable
              accessibilityRole="link"
              accessibilityLabel={signedIn ? t('web.home') : t('web.toWebsite')}
              style={styles.brand}
            >
              <Image source={require('@/assets/images/icon.png')} style={styles.mark} />
              <ThemedText type="headline">{t('common.appName')}</ThemedText>
            </Pressable>
          </Link>
          {signedIn ? (
            <Button
              label={t('auth.logOut')}
              icon="sign-out"
              variant="ghost"
              onPress={confirmSignOut}
            />
          ) : null}
        </View>
      </View>
      {signedIn && !inSetup ? (
        <WebNav friendRequests={friendRequests} unreadChats={unreadChats} />
      ) : null}
      <View testID="web-column" style={[styles.column, wide && styles.authColumn]}>
        {children}
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  bar: { borderBottomWidth: StyleSheet.hairlineWidth },
  barInner: {
    width: '100%',
    maxWidth: COLUMN_WIDTH,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    minHeight: 56,
  },
  nav: { borderBottomWidth: StyleSheet.hairlineWidth },
  navInner: {
    width: '100%',
    maxWidth: COLUMN_WIDTH,
    alignSelf: 'center',
    flexDirection: 'row',
    paddingHorizontal: Spacing.three,
    gap: Spacing.four,
  },
  navItem: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  brand: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, minHeight: 48 },
  mark: { width: 28, height: 28, borderRadius: Radius.sm },
  column: { flex: 1, width: '100%', maxWidth: COLUMN_WIDTH, alignSelf: 'center' },
  authColumn: { maxWidth: AUTH_WIDTH },
});
