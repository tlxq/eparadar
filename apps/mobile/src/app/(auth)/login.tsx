import { useRef, useState } from 'react';
import { Link, router, useLocalSearchParams } from 'expo-router';
import { Platform, StyleSheet, type TextInput } from 'react-native';

import { t } from '@/i18n';
import { NoAccountYet } from '@/components/app-only';
import { AuthShell } from '@/components/auth-shell';
import { Button } from '@/components/button';
import { ListRow } from '@/components/list-row';
import { PasswordField } from '@/components/password-field';
import { SectionLabel } from '@/components/section-label';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { isUnconfirmedEmailError, resendConfirmation, signIn } from '@/features/auth/api';
import { emailError } from '@/features/auth/validation';
import { AuthTopBar } from '@/features/auth/components/auth-top-bar';
import { canSwitchTestUser, TEST_USER_PASSWORD, TEST_USERS } from '@/features/dev/test-users';
import { APP_ENV } from '@/lib/app-env';
import { isCaptchaCancelled } from '@/lib/captcha';
import { getErrorMessage } from '@/lib/errors';
import { showToast } from '@/store/toast';

export default function LoginScreen() {
  const passwordRef = useRef<TextInput>(null);
  const params = useLocalSearchParams<{ email?: string }>();
  const [email, setEmail] = useState(params.email ?? '');
  const [password, setPassword] = useState('');
  const [emailProblem, setEmailProblem] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [unconfirmed, setUnconfirmed] = useState(false);
  const [loading, setLoading] = useState(false);
  const signingIn = useRef(false);
  const [resending, setResending] = useState(false);

  async function runSignIn(address: string, secret: string, onError: (err: unknown) => void) {
    if (signingIn.current) return;
    signingIn.current = true;
    setLoading(true);
    try {
      await signIn(address, secret);
    } catch (err) {
      onError(err);
    } finally {
      signingIn.current = false;
      setLoading(false);
    }
  }

  async function handleSubmit() {
    const emailIssue = emailError(email);
    setEmailProblem(emailIssue);
    setError(!password ? t('login.passwordMissing') : null);
    setUnconfirmed(false);
    if (emailIssue || !password) return;
    await runSignIn(email.trim(), password, (err) => {
      if (isCaptchaCancelled(err)) return;
      setUnconfirmed(isUnconfirmedEmailError(err));
      setError(getErrorMessage(err));
    });
  }

  async function signInAsTestUser(testEmail: string) {
    setError(null);
    setUnconfirmed(false);
    await runSignIn(testEmail, TEST_USER_PASSWORD, (err) => {
      if (!isCaptchaCancelled(err)) setError(getErrorMessage(err));
    });
  }

  async function resend() {
    setResending(true);
    try {
      await resendConfirmation(email.trim());
      router.push({ pathname: '/(auth)/check-email', params: { email: email.trim() } });
    } catch (err) {
      if (!isCaptchaCancelled(err)) showToast({ tone: 'error', message: getErrorMessage(err) });
    } finally {
      setResending(false);
    }
  }

  function toStart() {
    if (router.canGoBack()) router.back();
    else router.replace('/(auth)/start');
  }

  return (
    <AuthShell
      title={t('login.title')}
      subtitle={t('login.subtitle')}
      top={<AuthTopBar onBack={toStart} />}
      footer={
        <>
          <Button label={t('auth.logIn')} onPress={handleSubmit} loading={loading} />
          {Platform.OS === 'web' ? (
            <NoAccountYet />
          ) : (
            <Link href="/(auth)/sign-up" replace style={styles.link}>
              <ThemedText type="small" themeColor="textSecondary">
                {t('login.newHere')}{' '}
                <ThemedText type="smallBold" themeColor="brandOnSurface">
                  {t('auth.signUp')}
                </ThemedText>
              </ThemedText>
            </Link>
          )}
        </>
      }
    >
      <TextField
        label={t('auth.email')}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        keyboardType="email-address"
        textContentType="emailAddress"
        nextField={passwordRef}
        value={email}
        onChangeText={(value) => {
          setEmail(value);
          if (emailProblem) setEmailProblem(emailError(value));
        }}
        error={emailProblem}
      />
      <PasswordField
        ref={passwordRef}
        label={t('auth.password')}
        autoComplete="password"
        textContentType="password"
        value={password}
        onChangeText={(value) => {
          setPassword(value);
          if (error && !unconfirmed) setError(null);
        }}
        onSubmitEditing={handleSubmit}
        error={error}
      />
      {unconfirmed ? (
        <Button
          label={t('login.resendConfirmation')}
          variant="secondary"
          icon="mail-outline"
          loading={resending}
          onPress={resend}
        />
      ) : null}
      <Link
        href={{ pathname: '/(auth)/forgot-password', params: { email: email.trim() } }}
        style={styles.forgot}
      >
        <ThemedText type="smallBold" themeColor="brandOnSurface">
          {t('login.forgot')}
        </ThemedText>
      </Link>
      {canSwitchTestUser(APP_ENV, __DEV__) ? (
        <>
          <SectionLabel style={styles.testLabel}>{t('login.testUsers')}</SectionLabel>
          {TEST_USERS.map((user) => (
            <ListRow
              key={user.email}
              title={user.displayName}
              subtitle={user.email}
              onPress={() => signInAsTestUser(user.email)}
            />
          ))}
        </>
      ) : null}
    </AuthShell>
  );
}

const styles = StyleSheet.create({
  link: { alignSelf: 'center', paddingVertical: 14 },
  testLabel: { marginTop: Spacing.four },
  forgot: { alignSelf: 'flex-end', paddingVertical: 14 },
});
