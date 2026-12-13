import { useCallback, useState } from 'react';
import type { IconName } from '@eparadar/icons';
import Constants from 'expo-constants';
import * as Location from 'expo-location';
import { router, useFocusEffect } from 'expo-router';
import { Platform, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ScreenBackground } from '@/components/screen-background';
import { ScreenHeader } from '@/components/screen-header';
import { ThemedText } from '@/components/themed-text';
import { SectionLabel } from '@/components/section-label';
import { Spacing } from '@/constants/theme';
import { setLocationSharing } from '@/features/map/api';
import { confirmSignOut } from '@/features/auth/confirm-sign-out';
import { getErrorMessage } from '@/lib/errors';
import {
  startLocationSharing,
  stopLocationSharing,
  stopLocationSharingQuietly,
} from '@/lib/location-task';
import { useMyLocation } from '@/features/map/hooks';
import { PrecisionPicker } from '@/features/map/components/precision-picker';
import { useSharingPrecision } from '@/features/map/use-sharing-precision';
import { showSharingFailure, useSharingToggle } from '@/features/map/use-sharing-toggle';
import { sharingEndText } from '@/lib/sharing-duration';
import { useUserId } from '@/hooks/use-user-id';
import { shareMyData } from '@/features/profile/export';
import { NotificationSection } from '@/features/profile/components/notification-section';
import {
  LinkRow,
  PickerRow,
  SettingsGroup,
  SwitchRow,
} from '@/features/profile/components/settings-rows';
import { useIsAdmin } from '@/features/moderation/admin';
import { openProblemReport } from '@/store/problem-report';
import { inviteFriends } from '@/lib/invite';
import { showToast } from '@/store/toast';
import { t } from '@/i18n';

const APP_VERSION = Constants.expoConfig?.version ?? '–';
const ON_PHONE = Platform.OS !== 'web';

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
  const userId = useUserId();
  const { toggleSharing, extendSharing, enableBackground, busy, pending } = useSharingToggle();
  const { data: isAdmin } = useIsAdmin();
  const [error, setError] = useState<string | null>(null);

  const { data: location, refetch, isPending: locationLoading } = useMyLocation();
  const sharingEnabled = location?.sharing_enabled ?? false;
  const sharingShown = pending ?? sharingEnabled;
  const precision = useSharingPrecision(location?.approximate_enabled ?? false);
  const endsAt = sharingEndText(location?.sharing_until);
  const [backgroundGranted, setBackgroundGranted] = useState<boolean | null>(null);
  const [exporting, setExporting] = useState(false);

  useFocusEffect(
    useCallback(() => {
      if (!ON_PHONE || !userId || !sharingEnabled) return;
      Location.getForegroundPermissionsAsync().then(async (permission) => {
        if (permission.status !== 'granted') {
          await stopLocationSharing();
          await setLocationSharing(userId, false);
          setError(t('settings.locationOff'));
          refetch();
          return;
        }
        const background = await Location.getBackgroundPermissionsAsync();
        setBackgroundGranted(background.status === 'granted');
        if (background.status !== 'granted') {
          await stopLocationSharingQuietly();
          return;
        }
        try {
          await startLocationSharing();
        } catch (err) {
          setError(getErrorMessage(err));
        }
      });
    }, [userId, sharingEnabled, refetch]),
  );

  async function handleBackground() {
    setError(null);
    const failure = await enableBackground();
    if (failure) showSharingFailure(failure);
    else setBackgroundGranted(true);
  }

  async function handleExport() {
    setExporting(true);
    try {
      await shareMyData();
    } catch (err) {
      showToast({ tone: 'error', message: getErrorMessage(err) });
    } finally {
      setExporting(false);
    }
  }

  function handleProblemReport() {
    openProblemReport({ source: 'settings', screen: 'settings', screenshotUri: null });
  }

  return (
    <ScreenBackground style={styles.container}>
      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
        <ScreenHeader title={t('settings.title')} />
        <ScrollView contentContainerStyle={styles.content}>
          {ON_PHONE ? (
            <>
              <SectionLabel style={styles.sectionLabel}>{t('settings.location')}</SectionLabel>
              <SettingsGroup>
                {sharingEnabled && backgroundGranted === false ? (
                  <LinkRow
                    testID="background-sharing"
                    icon="navigation-arrow"
                    label={t('settings.background')}
                    role="button"
                    chevron
                    busy={busy}
                    onPress={handleBackground}
                  />
                ) : null}
                <SwitchRow
                  testID="sharing-toggle"
                  title={t('settings.share')}
                  hint={t('settings.shareHint')}
                  loading={locationLoading}
                  value={sharingShown}
                  onValueChange={toggleSharing}
                  disabled={busy}
                />
                {sharingEnabled ? (
                  <LinkRow
                    testID="sharing-duration"
                    icon="clock"
                    label={t('sharing.durationLabel')}
                    value={endsAt ? t('sharing.endsAt', { time: endsAt }) : t('sharing.untilOff')}
                    role="button"
                    chevron
                    busy={busy}
                    onPress={extendSharing}
                  />
                ) : null}
                <PickerRow title={t('precision.label')} dimmed={!sharingEnabled}>
                  <PrecisionPicker
                    approximate={precision.approximate}
                    onChange={precision.setApproximate}
                    disabled={!sharingEnabled || precision.busy}
                    hint={sharingEnabled ? undefined : t('settings.approximateGhostHint')}
                  />
                </PickerRow>
              </SettingsGroup>
              {error ? <ThemedText type="error">{error}</ThemedText> : null}

              <SectionLabel style={styles.sectionLabel}>{t('settings.notifications')}</SectionLabel>
              <NotificationSection />
            </>
          ) : null}

          {ON_PHONE && isAdmin ? (
            <>
              <SectionLabel style={styles.sectionLabel}>{t('settings.admin')}</SectionLabel>
              <SettingsGroup>
                <LinkRow
                  icon="shield"
                  label={t('settings.reports')}
                  chevron
                  onPress={() => router.push('/admin')}
                />
              </SettingsGroup>
            </>
          ) : null}

          <SectionLabel style={styles.sectionLabel}>{t('settings.privacySection')}</SectionLabel>
          <SettingsGroup>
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
              testID="invite-friends"
              role="button"
              icon="share-network"
              label={t('invite.action')}
              onPress={() => void inviteFriends()}
            />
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
