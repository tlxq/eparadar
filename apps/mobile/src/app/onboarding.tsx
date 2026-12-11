import { useEffect, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { BackHandler, StyleSheet, View } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';

import { AuthShell } from '@/components/auth-shell';
import { Button } from '@/components/button';
import { Chip } from '@/components/chip';
import { SectionLabel } from '@/components/section-label';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { AuthTopBar } from '@/features/auth/components/auth-top-bar';
import { FriendCodeCard, useFriendCode } from '@/features/friends/components/friend-code-card';
import { completeOnboarding } from '@/features/profile/api';
import { useProfile } from '@/features/profile/hooks';
import { useTheme } from '@/hooks/use-theme';
import { useUserId } from '@/hooks/use-user-id';
import { t } from '@/i18n';
import { getErrorMessage } from '@/lib/errors';
import { enableLocationSharing, sharingStartedMessage } from '@/lib/location-sharing';
import { queryKeys } from '@/lib/query-keys';
import { showToast } from '@/store/toast';

type Step = 'friends' | 'location';

const STEPS: Step[] = ['friends', 'location'];
const LOCATION_FACTS = t('onboarding.locationFacts', { returnObjects: true });
const QR_SIZE = 160;

function FriendsStep() {
  const friendCode = useFriendCode();
  return (
    <>
      <FriendCodeCard state={friendCode} qrSize={QR_SIZE} />
      {friendCode.isError ? (
        <Button label={t('common.retry')} variant="secondary" onPress={friendCode.renew} />
      ) : null}
      <Button
        label={t('onboarding.scanCode')}
        icon="scan-outline"
        variant="secondary"
        onPress={() => router.push('/friends/scan')}
      />
      <Button
        label={t('onboarding.openRadar')}
        icon="radio-outline"
        variant="ghost"
        size="sm"
        onPress={() => router.push('/friends/nearby')}
      />
    </>
  );
}

function LocationStep({
  approximate,
  onChange,
}: {
  approximate: boolean;
  onChange: (approximate: boolean) => void;
}) {
  const theme = useTheme();
  return (
    <>
      <View style={styles.choice}>
        <SectionLabel>{t('onboarding.precisionLabel')}</SectionLabel>
        <View
          style={styles.chips}
          accessibilityRole="radiogroup"
          accessibilityLabel={t('onboarding.precisionLabel')}
        >
          <Chip
            role="radio"
            label={t('onboarding.approximate')}
            selected={approximate}
            onPress={() => onChange(true)}
          />
          <Chip
            role="radio"
            label={t('onboarding.exact')}
            selected={!approximate}
            onPress={() => onChange(false)}
          />
        </View>
        <ThemedText type="small" themeColor="textSecondary" accessibilityLiveRegion="polite">
          {approximate ? t('onboarding.approximateHint') : t('onboarding.exactHint')}
        </ThemedText>
      </View>
      <View style={styles.facts}>
        {LOCATION_FACTS.map((fact) => (
          <View key={fact} style={styles.fact}>
            <Ionicons name="checkmark-circle" size={20} color={theme.success} />
            <ThemedText style={styles.flex}>{fact}</ThemedText>
          </View>
        ))}
      </View>
    </>
  );
}

export default function OnboardingScreen() {
  const userId = useUserId();
  const queryClient = useQueryClient();
  const { data: profile } = useProfile();
  const [step, setStep] = useState<Step>('friends');
  const [approximate, setApproximate] = useState(true);
  const [sharing, setSharing] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [shared, setShared] = useState(false);

  const firstName = profile?.display_name.trim().split(' ')[0];
  const busy = sharing || finishing;

  useEffect(() => {
    if (step !== 'location') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!busy) setStep('friends');
      return true;
    });
    return () => sub.remove();
  }, [step, busy]);

  async function finish() {
    if (!userId || finishing) return;
    setFinishing(true);
    try {
      await completeOnboarding(userId);
      await queryClient.invalidateQueries({ queryKey: queryKeys.profile(userId) });
      router.replace('/karta');
    } catch (error) {
      showToast({ tone: 'error', message: getErrorMessage(error) });
      setFinishing(false);
    }
  }

  async function shareLocation() {
    if (!userId || busy) return;
    if (shared) {
      await finish();
      return;
    }
    setSharing(true);
    try {
      const result = await enableLocationSharing(userId, { explained: true, approximate });
      if (result.ok) {
        setShared(true);
        queryClient.invalidateQueries({ queryKey: queryKeys.myLocation(userId) });
        showToast({
          tone: result.background ? 'success' : 'info',
          message: sharingStartedMessage(result.background),
        });
      } else if (result.cancelled) {
        setSharing(false);
        return;
      } else {
        showToast({ tone: 'info', message: t('onboarding.mapOff') });
      }
    } catch {
      showToast({ tone: 'info', message: t('onboarding.mapOff') });
    }
    setSharing(false);
    await finish();
  }

  const top = (
    <AuthTopBar
      onBack={step === 'location' && !busy ? () => setStep('friends') : undefined}
      step={STEPS.indexOf(step) + 1}
      total={STEPS.length}
    />
  );

  if (step === 'friends') {
    return (
      <AuthShell
        top={top}
        title={
          firstName
            ? t('onboarding.friendsTitleName', { name: firstName })
            : t('onboarding.friendsTitle')
        }
        subtitle={t('onboarding.friendsText')}
        footer={<Button label={t('common.next')} onPress={() => setStep('location')} />}
      >
        <FriendsStep />
      </AuthShell>
    );
  }

  return (
    <AuthShell
      top={top}
      title={t('onboarding.locationTitle')}
      subtitle={t('onboarding.locationText')}
      footer={
        <>
          <Button
            label={t('onboarding.share')}
            icon="location-outline"
            loading={sharing}
            disabled={finishing}
            onPress={shareLocation}
          />
          <Button
            label={t('onboarding.skip')}
            variant="ghost"
            loading={finishing && !sharing}
            disabled={sharing}
            onPress={finish}
          />
        </>
      }
    >
      <LocationStep approximate={approximate} onChange={setApproximate} />
    </AuthShell>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  choice: { gap: Spacing.two },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  facts: { gap: Spacing.three },
  fact: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.two },
});
