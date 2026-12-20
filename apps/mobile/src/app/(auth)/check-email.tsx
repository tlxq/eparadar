import { useState } from 'react';
import { Link, router, useLocalSearchParams } from 'expo-router';
import { StyleSheet } from 'react-native';

import { t } from '@/i18n';
import { AuthShell } from '@/components/auth-shell';
import { Button } from '@/components/button';
import { ThemedText } from '@/components/themed-text';
import { isWholeCode, resendConfirmation, verifySignUpCode } from '@/features/auth/api';
import { AuthTopBar } from '@/features/auth/components/auth-top-bar';
import { CodeField } from '@/features/auth/components/code-field';
import { MailSentCard } from '@/features/auth/components/mail-sent-card';
import { ResendButton } from '@/features/auth/components/resend-button';
import { useResend } from '@/features/auth/use-resend';
import { signUpProgress } from '@/features/auth/sign-up-steps';
import { Spacing } from '@/constants/theme';
import { getErrorMessage } from '@/lib/errors';

export default function CheckEmailScreen() {
  const {
    email = '',
    fresh,
    signUp,
  } = useLocalSearchParams<{
    email?: string;
    fresh?: string;
    signUp?: string;
  }>();
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const { resend, sending, waiting, label } = useResend(
    () => resendConfirmation(email),
    fresh !== '0',
    { idle: t('checkEmail.resend'), sent: t('checkEmail.resent') },
  );

  function toLogin() {
    router.replace({ pathname: '/(auth)/login', params: { email } });
  }

  function changeCode(value: string) {
    setCode(value);
    setError(null);
  }

  async function confirm(entered = code) {
    if (checking) return;
    if (!isWholeCode(entered)) {
      setError(t('checkEmail.codeMissing'));
      return;
    }
    setChecking(true);
    try {
      await verifySignUpCode(email, entered);
    } catch (err) {
      setError(getErrorMessage(err));
      setChecking(false);
    }
  }

  return (
    <AuthShell
      plain
      title={t('auth.checkMail')}
      subtitle={t('checkEmail.subtitle')}
      top={<AuthTopBar onBack={toLogin} {...(signUp === '1' ? signUpProgress('code') : {})} />}
      footer={
        <>
          <Button
            label={t('checkEmail.confirm')}
            loading={checking}
            disabled={!email}
            onPress={() => confirm()}
          />
          <ResendButton
            label={label}
            waiting={waiting}
            sending={sending}
            disabled={!email}
            onPress={resend}
          />
        </>
      }
    >
      <MailSentCard email={email} action={t('checkEmail.hasCode')} />
      <CodeField
        value={code}
        onChange={changeCode}
        onSubmit={() => confirm()}
        onComplete={confirm}
        error={error}
        testID="sign-up-code"
      />
      {signUp === '1' ? (
        <>
          <ThemedText type="small" themeColor="textSecondary">
            {t('checkEmail.hadAccount')}
          </ThemedText>
          <Link
            replace
            href={{ pathname: '/(auth)/sign-up', params: { email } }}
            style={styles.link}
          >
            <ThemedText type="smallBold" themeColor="brandOnSurface">
              {t('checkEmail.wrongEmail')}
            </ThemedText>
          </Link>
        </>
      ) : null}
    </AuthShell>
  );
}

const styles = StyleSheet.create({
  link: { alignSelf: 'flex-start', paddingVertical: Spacing.twoHalf + Spacing.half },
});
