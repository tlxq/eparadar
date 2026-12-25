import type { IconName } from '@eparadar/icons';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ScreenBackground } from '@/components/screen-background';
import { ScreenHeader } from '@/components/screen-header';
import { ThemedText } from '@/components/themed-text';
import { SectionLabel } from '@/components/section-label';
import { Spacing } from '@/constants/theme';
import { confirmSignOut } from '@/features/auth/confirm-sign-out';
import { SuggestMeRow } from '@/features/friends/components/suggest-me-row';
import { useMyLocation } from '@/features/map/hooks';
import { hiddenUntil, hiddenUntilText, visibilityOf } from '@/lib/hide-timer';
import { useDataExport } from '@/features/profile/export';
import { useAuthStore } from '@/store/auth';
import { NotificationSection } from '@/features/profile/components/notification-section';
import { LinkRow, SettingsGroup } from '@/components/settings-rows';
import { useIsAdmin } from '@/features/moderation/admin';
import { openProblemReport } from '@/store/problem-report';
import { t } from '@/i18n';
import { PICTURE_RUN } from '@/lib/app-env';
import { ON_WEB } from '@/lib/platform';

const APP_VERSION = Constants.expoConfig?.version ?? '–';
const ON_PHONE = !ON_WEB;

const POLICY_LINKS: {
  href: '/privacy' | '/terms' | '/community';
  label: string;
  icon: IconName;
}[] = [
  { href: '/privacy', label: t('settings.privacy'), icon: 'shield-check' },
  { href: '/community', label: t('settings.community'), icon: 'users' },
  { href: '/terms', label: t('settings.terms'), icon: 'file-text' },
];

export default function SettingsScreen() {
  const { data: isAdmin } = useIsAdmin();
  const { data: location } = useMyLocation();
  const hiddenText = hiddenUntilText(location ? hiddenUntil(location) : null);
  const state = visibilityOf(location);
  const visibility =
    state === 'unknown'
      ? t('mapActions.unknown')
      : state === 'visible'
        ? t('mapActions.visible')
        : hiddenText
          ? t('hide.until', { time: hiddenText })
          : t('mapActions.ghostOn');
  const { exporting, run: handleExport } = useDataExport();
  const email = useAuthStore((s) => s.session?.user.email);

  function handleProblemReport() {
    openProblemReport({ source: 'settings', screen: 'settings', screenshotUri: null });
  }

  return (
    <ScreenBackground style={styles.container}>
      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
        <ScreenHeader title={t('settings.title')} />
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={!PICTURE_RUN}
        >
          {isAdmin ? (
            <SettingsGroup>
              <LinkRow
                testID="admin-entry"
                icon="shield"
                label={t('settings.admin')}
                hint={t('settings.adminHint')}
                chevron
                onPress={() => router.push('/admin')}
              />
            </SettingsGroup>
          ) : null}

          <SectionLabel style={styles.sectionLabel}>{t('settings.location')}</SectionLabel>
          <SettingsGroup>
            <LinkRow
              testID="visibility-link"
              icon="ghost"
              label={t('settings.visibility')}
              value={visibility}
              chevron
              onPress={() => router.navigate({ pathname: '/karta', params: { meMenu: '1' } })}
            />
          </SettingsGroup>

          {ON_PHONE ? (
            <>
              <SectionLabel style={styles.sectionLabel}>{t('settings.notifications')}</SectionLabel>
              <NotificationSection />
            </>
          ) : null}

          <SectionLabel style={styles.sectionLabel}>{t('settings.privacySection')}</SectionLabel>
          <SettingsGroup>
            <SuggestMeRow />
            <LinkRow
              testID="blocked-link"
              icon="prohibit"
              label={t('blocked.title')}
              chevron
              onPress={() => router.push('/blocked')}
            />
            <LinkRow
              role="button"
              icon="download-simple"
              label={exporting ? t('settings.exporting') : t('settings.export')}
              busy={exporting}
              onPress={handleExport}
            />
            {POLICY_LINKS.map((link) => (
              <LinkRow
                key={link.href}
                icon={link.icon}
                label={link.label}
                chevron
                onPress={() => router.push(link.href)}
              />
            ))}
          </SettingsGroup>

          <SectionLabel style={styles.sectionLabel}>{t('settings.help')}</SectionLabel>
          <SettingsGroup>
            <LinkRow
              testID="problem-report"
              role="button"
              icon="bug"
              label={t('settings.reportProblem')}
              onPress={handleProblemReport}
            />
          </SettingsGroup>

          <SectionLabel style={styles.sectionLabel}>{t('settings.account')}</SectionLabel>
          <SettingsGroup>
            <LinkRow
              icon="key"
              label={t('settings.changePassword')}
              chevron
              testID="change-password"
              onPress={() => router.push('/change-password')}
            />
            <LinkRow
              icon="envelope-simple"
              label={t('settings.changeEmail')}
              value={email}
              chevron
              testID="change-email"
              onPress={() => router.push('/change-email')}
            />
            <LinkRow
              role="button"
              icon="sign-out"
              label={t('auth.logOut')}
              onPress={confirmSignOut}
            />
          </SettingsGroup>
          <View style={styles.dangerGroup}>
            <SettingsGroup>
              <LinkRow
                icon="trash"
                label={t('deleteAccount.title')}
                danger
                chevron
                onPress={() => router.push('/delete-account')}
              />
            </SettingsGroup>
          </View>
          <ThemedText type="small" themeColor="textSecondary" style={styles.version}>
            {t('settings.version', { version: APP_VERSION })}
          </ThemedText>
        </ScrollView>
      </SafeAreaView>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: Spacing.three, gap: Spacing.two, paddingBottom: Spacing.five },
  dangerGroup: { marginTop: Spacing.four },
  version: { textAlign: 'center', paddingTop: Spacing.three },
  sectionLabel: { paddingHorizontal: Spacing.three, paddingTop: Spacing.three },
});
