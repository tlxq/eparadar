import { useCallback, useState, type ComponentProps } from 'react';
import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import * as Location from 'expo-location';
import { router, useFocusEffect } from 'expo-router';
import { Platform, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQueryClient } from '@tanstack/react-query';

import { ScreenBackground } from '@/components/screen-background';
import { ScreenHeader } from '@/components/screen-header';
import { ThemedText } from '@/components/themed-text';
import { SectionLabel } from '@/components/section-label';
import { Spacing } from '@/constants/theme';
import { setLocationApproximate, setLocationSharing } from '@/features/map/api';
import { sharingEndText } from '@/lib/sharing-duration';
import { signOut } from '@/features/auth/api';
import { confirmDestructive } from '@/lib/confirm';
import { getErrorMessage } from '@/lib/errors';
import {
  startLocationSharing,
  stopLocationSharing,
  stopLocationSharingQuietly,
} from '@/lib/location-task';
import { queryKeys } from '@/lib/query-keys';
import { useMyLocation } from '@/features/map/hooks';
import { BlockedSection } from '@/features/friends/components/blocked-section';
import {
  showSharingFailure,
  showSharingOutcome,
  useSharingToggle,
} from '@/features/map/use-sharing-toggle';
import { useUserId } from '@/hooks/use-user-id';
import { shareMyData } from '@/features/profile/export';
import { NotificationSection } from '@/features/profile/components/notification-section';
import {
  InfoRow,
  LinkRow,
  SettingsGroup,
  SwitchRow,
} from '@/features/profile/components/settings-rows';
import { useIsAdmin } from '@/features/moderation/admin';
import { openProblemReport, useShakeSetting } from '@/store/problem-report';
import { showToast } from '@/store/toast';
import { t } from '@/i18n';

const APP_VERSION = Constants.expoConfig?.version ?? '–';

const HELP_LINKS: {
  href: '/privacy' | '/terms' | '/community';
  label: string;
  icon: ComponentProps<typeof Ionicons>['name'];
}[] = [
  { href: '/community', label: t('settings.community'), icon: 'people-outline' },
  { href: '/terms', label: t('settings.terms'), icon: 'document-text-outline' },
  { href: '/privacy', label: t('settings.privacy'), icon: 'shield-checkmark-outline' },
];

async function startLocationSharingQuietly() {
  try {
    await startLocationSharing();
  } catch {
    return;
  }
}

export default function SettingsScreen() {
  const userId = useUserId();
  const queryClient = useQueryClient();
  const { setSharing, enableBackground, busy, pending } = useSharingToggle();
  const { data: isAdmin } = useIsAdmin();
  const [error, setError] = useState<string | null>(null);

  const { data: location, refetch, isPending: locationLoading } = useMyLocation();
  const sharingEnabled = location?.sharing_enabled ?? false;
  const sharingEndsAt = sharingEnabled ? sharingEndText(location?.sharing_until) : null;
  const approximateEnabled = location?.approximate_enabled ?? false;
  const [backgroundGranted, setBackgroundGranted] = useState<boolean | null>(null);
  const [approximateBusy, setApproximateBusy] = useState(false);
  const [exporting, setExporting] = useState(false);
  const shakeEnabled = useShakeSetting((state) => state.enabled);
  const setShakeEnabled = useShakeSetting((state) => state.setEnabled);

  useFocusEffect(
    useCallback(() => {
      if (!userId || !sharingEnabled) return;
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
        if (background.status === 'granted') await startLocationSharingQuietly();
        else await stopLocationSharingQuietly();
      });
    }, [userId, sharingEnabled, refetch]),
  );

  async function handleToggle(value: boolean) {
    setError(null);
    const outcome = await setSharing(value);
    showSharingOutcome(outcome, value);
    if (!outcome.failure && value) setBackgroundGranted(outcome.background);
  }

  async function handleBackground() {
    setError(null);
    const failure = await enableBackground();
    if (failure) showSharingFailure(failure);
    else setBackgroundGranted(true);
  }

  async function handleApproximateToggle(value: boolean) {
    if (!userId) return;
    setError(null);
    setApproximateBusy(true);
    try {
      await setLocationApproximate(userId, value);
      queryClient.invalidateQueries({ queryKey: queryKeys.myLocation(userId) });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setApproximateBusy(false);
    }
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

  async function handleSignOut() {
    const ok = await confirmDestructive({
      title: t('settings.logOutTitle'),
      message: t('settings.logOutMessage'),
      confirmLabel: t('auth.logOut'),
      icon: 'log-out-outline',
    });
    if (!ok) return;
    await stopLocationSharingQuietly();
    await signOut();
  }

  return (
    <ScreenBackground style={styles.container}>
      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
        <ScreenHeader title={t('settings.title')} />
        <ScrollView contentContainerStyle={styles.content}>
          <SectionLabel style={styles.sectionLabel}>{t('settings.location')}</SectionLabel>
          <SettingsGroup>
            <SwitchRow
              testID="sharing-toggle"
              title={t('settings.share')}
              hint={
                sharingEndsAt
                  ? t('settings.shareUntilHint', { time: sharingEndsAt })
                  : t('settings.shareHint')
              }
              loading={locationLoading}
              value={pending ?? sharingEnabled}
              busyHint={
                pending === null
                  ? undefined
                  : pending
                    ? t('settings.turningOn')
                    : t('settings.turningOff')
              }
              onValueChange={handleToggle}
              disabled={busy}
            />
            {sharingEnabled && backgroundGranted === false ? (
              <LinkRow
                testID="background-sharing"
                icon="navigate-outline"
                label={t('settings.background')}
                role="button"
                chevron
                busy={busy}
                onPress={handleBackground}
              />
            ) : null}
            <SwitchRow
              testID="approximate-toggle"
              title={t('settings.approximate')}
              hint={t('settings.approximateHint')}
              loading={locationLoading}
              value={approximateEnabled}
              onValueChange={handleApproximateToggle}
              disabled={!sharingEnabled || approximateBusy}
              dimmed={!sharingEnabled}
            />
          </SettingsGroup>
          {error ? <ThemedText type="error">{error}</ThemedText> : null}

          <SectionLabel style={styles.sectionLabel}>{t('settings.notifications')}</SectionLabel>
          <NotificationSection />

          {isAdmin ? (
            <>
              <SectionLabel style={styles.sectionLabel}>{t('settings.admin')}</SectionLabel>
              <SettingsGroup>
                <LinkRow
                  icon="shield-half-outline"
                  label={t('settings.reports')}
                  chevron
                  onPress={() => router.push('/admin')}
                />
              </SettingsGroup>
            </>
          ) : null}

          <SectionLabel style={styles.sectionLabel}>{t('settings.privacySection')}</SectionLabel>
          <BlockedSection />
          <SettingsGroup>
            <LinkRow
              role="button"
              icon="download-outline"
              label={exporting ? t('settings.exporting') : t('settings.export')}
              busy={exporting}
              onPress={handleExport}
            />
          </SettingsGroup>

          <SectionLabel style={styles.sectionLabel}>{t('settings.help')}</SectionLabel>
          <SettingsGroup>
            <LinkRow
              testID="problem-report"
              role="button"
              icon="bug-outline"
              label={t('settings.reportProblem')}
              onPress={handleProblemReport}
            />
            {Platform.OS === 'web' ? null : (
              <SwitchRow
                testID="shake-toggle"
                title={t('settings.shake')}
                hint={t('settings.shakeHint')}
                value={shakeEnabled}
                onValueChange={setShakeEnabled}
              />
            )}
            {HELP_LINKS.map((link) => (
              <LinkRow
                key={link.href}
                icon={link.icon}
                label={link.label}
                chevron
                onPress={() => router.push(link.href)}
              />
            ))}
            <InfoRow
              icon="information-circle-outline"
              label={t('settings.version')}
              value={APP_VERSION}
            />
          </SettingsGroup>

          <SectionLabel style={styles.sectionLabel}>{t('settings.account')}</SectionLabel>
          <SettingsGroup>
            <LinkRow
              role="button"
              icon="log-out-outline"
              label={t('auth.logOut')}
              danger
              onPress={handleSignOut}
            />
            <LinkRow
              icon="trash-outline"
              label={t('deleteAccount.title')}
              danger
              chevron
              onPress={() => router.push('/delete-account')}
            />
          </SettingsGroup>
        </ScrollView>
      </SafeAreaView>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: Spacing.three, gap: Spacing.two, paddingBottom: Spacing.five },
  sectionLabel: { paddingHorizontal: Spacing.three, paddingTop: Spacing.three },
});
