import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Icon } from '@/components/icon';
import { router } from 'expo-router';
import { BackHandler, Platform, StyleSheet, View, type TextInputInstance } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';

import { AuthShell } from '@/components/auth-shell';
import { Button } from '@/components/button';
import { Chip } from '@/components/chip';
import { SectionLabel } from '@/components/section-label';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { AuthTopBar } from '@/features/auth/components/auth-top-bar';
import { signUpProgress } from '@/features/auth/sign-up-steps';
import { displayNameError, normalizeUsername, usernameError } from '@/features/auth/validation';
import { AddFriendPanel } from '@/features/friends/components/add-friend-panel';
import { useFriendCode } from '@/features/friends/components/friend-code-card';
import {
  completeOnboarding,
  isUsernameAvailable,
  setNameAndUsername,
  type Profile,
} from '@/features/profile/api';
import { useMyCars, useProfile } from '@/features/profile/hooks';
import { useTheme } from '@/hooks/use-theme';
import { useUserId } from '@/hooks/use-user-id';
import { t } from '@/i18n';
import { getErrorMessage } from '@/lib/errors';
import { enableLocationSharing, sharingStartedMessage } from '@/lib/location-sharing';
import { queryKeys } from '@/lib/query-keys';
import { showToast } from '@/store/toast';

type Step = 'name' | 'friends' | 'location' | 'car';

const CHECK_DELAY_MS = 400;
const LOCATION_FACTS = t('onboarding.locationFacts', { returnObjects: true });
const QR_SIZE = 160;

function chosenName(profile: Profile | null | undefined) {
  const picked = profile && profile.username !== `user_${profile.id.slice(0, 8)}`;
  if (!picked) return { displayName: '', username: '' };
  return { displayName: profile.display_name, username: profile.username };
}

function useUsernameTaken(input: string) {
  const [checked, setChecked] = useState<{ username: string; taken: boolean } | null>(null);
  const username = normalizeUsername(input);
  const valid = !usernameError(username);

  useEffect(() => {
    if (!valid) return;
    let active = true;
    const timer = setTimeout(() => {
      isUsernameAvailable(username)
        .then((available) => {
          if (active) setChecked({ username, taken: available === false });
        })
        .catch(() => undefined);
    }, CHECK_DELAY_MS);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [username, valid]);

  const taken = valid && checked?.username === username && checked.taken;
  const markTaken = () => setChecked({ username, taken: true });
  return [taken, markTaken] as const;
}

function NameStep({ top, onDone }: { top: ReactNode; onDone: () => Promise<void> }) {
  const userId = useUserId();
  const queryClient = useQueryClient();
  const { data: profile } = useProfile();
  const usernameRef = useRef<TextInputInstance>(null);
  const [values, setValues] = useState(() => chosenName(profile));
  const [errors, setErrors] = useState<{ name?: string | null; username?: string | null }>({});
  const [saving, setSaving] = useState(false);
  const [taken, markTaken] = useUsernameTaken(values.username);
  const [filledFor, setFilledFor] = useState(profile?.id);

  if (profile && filledFor !== profile.id) {
    setFilledFor(profile.id);
    setValues(chosenName(profile));
  }

  function setName(displayName: string) {
    setValues((current) => ({ ...current, displayName }));
    if (errors.name) setErrors((current) => ({ ...current, name: displayNameError(displayName) }));
  }

  function setUsername(username: string) {
    setValues((current) => ({ ...current, username }));
    if (errors.username) {
      setErrors((current) => ({ ...current, username: usernameError(username) }));
    }
  }

  async function save() {
    const problems = {
      name: displayNameError(values.displayName),
      username: usernameError(values.username),
    };
    setErrors(problems);
    if (problems.name || problems.username || taken || !userId || saving) return;
    setSaving(true);
    try {
      await setNameAndUsername(userId, {
        displayName: values.displayName.trim(),
        username: normalizeUsername(values.username),
      });
      await queryClient.invalidateQueries({ queryKey: queryKeys.profile(userId) });
      await onDone();
    } catch (error) {
      if ((error as { code?: unknown } | null)?.code === '23505') markTaken();
      else showToast({ tone: 'error', message: getErrorMessage(error) });
    }
    setSaving(false);
  }

  return (
    <AuthShell
      top={top}
      title={t('onboarding.nameTitle')}
      subtitle={t('onboarding.nameSubtitle')}
      footer={<Button label={t('common.next')} loading={saving} onPress={save} />}
    >
      <TextField
        label={t('signUp.displayName')}
        autoComplete="name"
        textContentType="name"
        autoCapitalize="words"
        autoFocus
        maxLength={40}
        nextField={usernameRef}
        value={values.displayName}
        onChangeText={setName}
        error={errors.name}
      />
      <TextField
        ref={usernameRef}
        label={t('signUp.username')}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="username-new"
        textContentType="username"
        maxLength={21}
        hint={t('onboarding.usernameHint')}
        value={values.username}
        onChangeText={setUsername}
        onSubmitEditing={save}
        error={errors.username ?? (taken ? t('onboarding.usernameTaken') : null)}
      />
    </AuthShell>
  );
}

function FriendsStep() {
  const friendCode = useFriendCode();
  return (
    <>
      <AddFriendPanel friendCode={friendCode} qrSize={QR_SIZE} />
      {friendCode.isError ? (
        <Button label={t('common.retry')} variant="secondary" onPress={friendCode.renew} />
      ) : null}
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
            <Icon name="check-circle" size={20} color={theme.success} />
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
  const { data: cars } = useMyCars();
  const [step, setStep] = useState<Step>('name');
  const [approximate, setApproximate] = useState(true);
  const [sharing, setSharing] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [shared, setShared] = useState(false);

  const firstName = profile?.display_name.trim().split(' ')[0];
  const busy = sharing || finishing;

  const previous: Partial<Record<Step, Step>> = {
    friends: 'name',
    location: 'friends',
    car: 'location',
  };
  const back = previous[step];

  useEffect(() => {
    if (!back) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!busy) setStep(back);
      return true;
    });
    return () => sub.remove();
  }, [back, busy]);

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
      setStep('car');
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
    setStep('car');
  }

  const top = (
    <AuthTopBar
      onBack={back && !busy ? () => setStep(back) : undefined}
      {...signUpProgress(step)}
    />
  );

  if (step === 'name') {
    return (
      <NameStep
        top={top}
        onDone={Platform.OS === 'web' ? finish : async () => setStep('friends')}
      />
    );
  }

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

  if (step === 'location') {
    return (
      <AuthShell
        top={top}
        title={t('onboarding.locationTitle')}
        subtitle={t('onboarding.locationText')}
        footer={
          <>
            <Button
              label={t('onboarding.share')}
              icon="map-pin"
              loading={sharing}
              onPress={shareLocation}
            />
            <Button
              label={t('onboarding.skip')}
              variant="ghost"
              disabled={sharing}
              onPress={() => setStep('car')}
            />
          </>
        }
      >
        <LocationStep approximate={approximate} onChange={setApproximate} />
      </AuthShell>
    );
  }

  const hasCar = !!cars?.length;

  return (
    <AuthShell
      top={top}
      title={t('onboarding.carTitle')}
      subtitle={hasCar ? t('onboarding.carAdded') : t('onboarding.carText')}
      footer={
        hasCar ? (
          <Button label={t('common.done')} loading={finishing} onPress={finish} />
        ) : (
          <>
            <Button
              label={t('onboarding.addCar')}
              disabled={finishing}
              onPress={() => router.push('/cars/new')}
            />
            <Button
              label={t('onboarding.skip')}
              variant="ghost"
              loading={finishing}
              onPress={finish}
            />
          </>
        )
      }
    >
      {null}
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
