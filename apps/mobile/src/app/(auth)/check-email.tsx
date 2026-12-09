import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';

import { t } from '@/i18n';
import { AuthShell } from '@/components/auth-shell';
import { Button } from '@/components/button';
import { TextField } from '@/components/text-field';
import {
  isWholeCode,
  MAX_CODE_LENGTH,
  resendConfirmation,
  verifySignUpCode,
} from '@/features/auth/api';
import { AuthTopBar } from '@/features/auth/components/auth-top-bar';
import { MailSentCard } from '@/features/auth/components/mail-sent-card';
import { ResendButton } from '@/features/auth/components/resend-button';
import { useResend } from '@/features/auth/use-resend';
import { getErrorMessage } from '@/lib/errors';

export default function CheckEmailScreen() {
  const { email = '', fresh } = useLocalSearchParams<{ email?: string; fresh?: string }>();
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
    setCode(value.replace(/\D/g, '').slice(0, MAX_CODE_LENGTH));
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
      title={t('auth.checkMail')}
      subtitle={t('checkEmail.subtitle')}
      top={<AuthTopBar onBack={toLogin} />}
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
      <TextField
        label={t('checkEmail.code')}
        value={code}
        onChangeText={changeCode}
        error={error}
        keyboardType="number-pad"
        autoComplete="one-time-code"
        textContentType="oneTimeCode"
        maxLength={MAX_CODE_LENGTH}
        returnKeyType="done"
        onSubmitEditing={confirm}
        testID="sign-up-code"
      />
    </AuthShell>
  );
}
