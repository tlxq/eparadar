import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';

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
    { idle: 'Skicka ny kod', sent: 'Ny kod på väg!' },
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
      setError('Skriv hela koden från mejlet.');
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
      title="Kolla din mejl!"
      subtitle="Skriv koden från mejlet, eller tryck på Bekräfta i mejlet. Sen är kontot klart."
      top={<AuthTopBar onBack={toLogin} />}
      footer={
        <>
          <Button label="Bekräfta" loading={checking} disabled={!email} onPress={confirm} />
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
      <MailSentCard email={email} action="Mejlet har en kod." />
      <TextField
        label="Kod"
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
