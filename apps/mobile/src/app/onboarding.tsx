import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Icon } from '@/components/icon';
import { router } from 'expo-router';
import { BackHandler, Linking, StyleSheet, View, type TextInputInstance } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';

import { AuthShell } from '@/components/auth-shell';
import { Button } from '@/components/button';
import { Tappable } from '@/components/tappable';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { AuthTopBar } from '@/features/auth/components/auth-top-bar';
import { signUpProgress } from '@/features/auth/sign-up-steps';
import { usernameCandidate } from '@/features/auth/username-suggestion';
import { displayNameError, normalizeUsername, usernameError } from '@/features/auth/validation';
import { AddFriendPanel } from '@/features/friends/components/add-friend-panel';
import {
  completeOnboarding,
  isUsernameAvailable,
  setNameAndUsername,
} from '@/features/profile/api';
import type { Profile } from '@/lib/profile';
import { useProfile } from '@/hooks/use-profile';
import { useTheme } from '@/hooks/use-theme';
import { useUserId } from '@/hooks/use-user-id';
import { t } from '@/i18n';
import { getErrorMessage } from '@/lib/errors';
import { enableLocationSharing, sharingStartedMessage } from '@/features/map/location-sharing';
import { queryKeys } from '@/lib/query-keys';
import { signedInHome } from '@/lib/web-return';
import { showToast } from '@/store/toast';
import { ON_WEB } from '@/lib/platform';

type Step = 'name' | 'location' | 'friends';

const CHECK_DELAY_MS = 400;
const SUGGESTION_TRIES = 2;
const LOCATION_FACTS = [
  { icon: 'users', text: t('onboarding.locationFacts.who') },
  { icon: 'clock', text: t('onboarding.locationFacts.fades') },
  { icon: 'ghost', text: t('onboarding.locationFacts.hide') },
  { icon: 'eye-slash', text: t('onboarding.locationFacts.skip') },
] as const;
const QR_SIZE = 160;

function chosenName(profile: Profile | null | undefined) {
  const picked = profile && profile.username !== `user_${profile.id.slice(0, 8)}`;
  if (!picked) return { displayName: '', username: '' };
  return { displayName: profile.display_name, username: profile.username };
}

type Checked = { username: string; taken: boolean; suggestion: string | null };

async function findFreeUsername(base: string): Promise<string | null> {
  for (let attempt = 0; attempt < SUGGESTION_TRIES; attempt++) {
    const candidate = usernameCandidate(base);
    if ((await isUsernameAvailable(candidate)) === true) return candidate;
  }
  return null;
}

function useUsernameCheck(input: string) {
  const [checked, setChecked] = useState<Checked | null>(null);
  const username = normalizeUsername(input);
  const valid = !usernameError(username);

  useEffect(() => {
    if (!valid) return;
    let active = true;
    const timer = setTimeout(async () => {
      try {
        const available = await isUsernameAvailable(username);
        if (!active || available === null) return;
        const suggestion = available ? null : await findFreeUsername(username).catch(() => null);
        if (active) setChecked({ username, taken: !available, suggestion });
      } catch {
        return;
      }
    }, CHECK_DELAY_MS);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [username, valid]);

  const current = valid && checked?.username === username ? checked : null;
  const markTaken = () => setChecked({ username, taken: true, suggestion: null });
  return {
    taken: !!current?.taken,
    free: !!current && !current.taken,
    suggestion: current?.suggestion ?? null,
    markTaken,
  };
}

function NameStep({ top, onDone }: { top: ReactNode; onDone: () => Promise<void> }) {
  const userId = useUserId();
  const queryClient = useQueryClient();
  const { data: profile } = useProfile();
  const usernameRef = useRef<TextInputInstance>(null);
  const [values, setValues] = useState(() => chosenName(profile));
  const [errors, setErrors] = useState<{ name?: string | null; username?: string | null }>({});
  const [saving, setSaving] = useState(false);
  const { taken, free, suggestion, markTaken } = useUsernameCheck(values.username);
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
      plain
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
        hint={free ? t('onboarding.usernameFree') : t('onboarding.usernameHint')}
        value={values.username}
        onChangeText={setUsername}
        onSubmitEditing={save}
        error={errors.username ?? (taken ? t('onboarding.usernameTaken') : null)}
      />
      {taken && suggestion ? (
        <Tappable
          accessibilityLabel={t('onboarding.usernameSuggest', { name: suggestion })}
          onPress={() => setUsername(suggestion)}
        >
          <ThemedText type="smallBold" themeColor="brandOnSurface">
            {t('onboarding.usernameSuggest', { name: suggestion })}
          </ThemedText>
        </Tappable>
      ) : null}
    </AuthShell>
  );
}

function FriendsStep() {
  return <AddFriendPanel qrSize={QR_SIZE} />;
}

function LocationStep() {
  const theme = useTheme();
  return (
    <View style={styles.facts}>
      {LOCATION_FACTS.map((fact) => (
        <View key={fact.icon} style={styles.fact}>
          <Icon name={fact.icon} size={20} color={theme.textSecondary} />
          <ThemedText style={styles.flex}>{fact.text}</ThemedText>
        </View>
      ))}
    </View>
  );
}

export default function OnboardingScreen() {
  const userId = useUserId();
  const queryClient = useQueryClient();
  const { data: profile } = useProfile();
  const [step, setStep] = useState<Step>('name');
  const [sharing, setSharing] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [shared, setShared] = useState(false);

  const firstName = profile?.display_name.trim().split(' ')[0];
  const busy = sharing || finishing;

  const previous: Partial<Record<Step, Step>> = {
    location: 'name',
    friends: 'location',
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
      router.replace(signedInHome());
    } catch (error) {
      showToast({ tone: 'error', message: getErrorMessage(error) });
      setFinishing(false);
    }
  }

  function showMapOffToast() {
    showToast({
      tone: 'info',
      message: t('onboarding.mapOff'),
      action: { label: t('common.openSettings'), onPress: () => Linking.openSettings() },
    });
  }

  async function shareLocation() {
    if (!userId || busy) return;
    if (shared) {
      setStep('friends');
      return;
    }
    setSharing(true);
    try {
      const result = await enableLocationSharing(userId, { explained: true });
      if (result.ok) {
        setShared(true);
        queryClient.invalidateQueries({ queryKey: queryKeys.myLocation(userId) });
        showToast({ tone: 'success', message: sharingStartedMessage() });
      } else if (result.cancelled) {
        setSharing(false);
        return;
      } else {
        showMapOffToast();
      }
    } catch {
      showMapOffToast();
    }
    setSharing(false);
    setStep('friends');
  }

  const top = (
    <AuthTopBar
      onBack={back && !busy ? () => setStep(back) : undefined}
      {...signUpProgress(step)}
    />
  );

  if (step === 'name') {
    return <NameStep top={top} onDone={ON_WEB ? finish : async () => setStep('location')} />;
  }

  if (step === 'location') {
    return (
      <AuthShell
        plain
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
              onPress={() => setStep('friends')}
            />
          </>
        }
      >
        <LocationStep />
      </AuthShell>
    );
  }

  return (
    <AuthShell
      plain
      top={top}
      title={
        firstName
          ? t('onboarding.friendsTitleName', { name: firstName })
          : t('onboarding.friendsTitle')
      }
      subtitle={t('onboarding.friendsText')}
      footer={<Button label={t('common.done')} loading={finishing} onPress={finish} />}
    >
      <FriendsStep />
    </AuthShell>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  facts: { gap: Spacing.three },
  fact: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.two },
});
