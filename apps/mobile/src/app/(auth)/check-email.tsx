import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';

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

  async function confirm() {
    if (!isWholeCode(code)) {
      setError(t('checkEmail.codeMissing'));
      return;
    }
    setChecking(true);
    try {
      await verifySignUpCode(email, code);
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
            onPress={confirm}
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
        onSubmit={confirm}
        error={error}
        testID="sign-up-code"
      />
      {signUp === '1' ? (
        <ThemedText type="small" themeColor="textSecondary">
          {t('checkEmail.hadAccount')}
        </ThemedText>
      ) : null}
    </AuthShell>
  );
}
