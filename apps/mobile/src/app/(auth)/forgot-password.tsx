import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';

import { t } from '@/i18n';
import { AuthShell } from '@/components/auth-shell';
import { Button } from '@/components/button';
import { TextField } from '@/components/text-field';
import { sendPasswordReset } from '@/features/auth/api';
import { AuthTopBar } from '@/features/auth/components/auth-top-bar';
import { MailSentCard } from '@/features/auth/components/mail-sent-card';
import { ResendButton } from '@/features/auth/components/resend-button';
import { useResend } from '@/features/auth/use-resend';
import { emailError } from '@/features/auth/validation';
import { isCaptchaCancelled } from '@/lib/captcha';
import { getErrorMessage } from '@/lib/errors';

function SentState({ email, onBack }: { email: string; onBack: () => void }) {
  const { resend, sending, waiting, label } = useResend(() => sendPasswordReset(email));
  return (
    <AuthShell
      title={t('auth.checkMail')}
      subtitle={t('forgotPassword.sentSubtitle')}
      top={<AuthTopBar onBack={onBack} />}
      footer={
        <>
          <Button label={t('auth.toLogin')} onPress={onBack} />
          <ResendButton label={label} waiting={waiting} sending={sending} onPress={resend} />
        </>
      }
    >
      <MailSentCard email={email} action={t('forgotPassword.openHere')} />
    </AuthShell>
  );
}

export default function ForgotPasswordScreen() {
  const params = useLocalSearchParams<{ email?: string }>();
  const [email, setEmail] = useState(params.email ?? '');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  function toLogin() {
    router.replace({ pathname: '/(auth)/login', params: { email: (sentTo ?? email).trim() } });
  }

  async function handleSend() {
    const problem = emailError(email);
    setError(problem);
    if (problem) return;
    setLoading(true);
    try {
      await sendPasswordReset(email.trim());
      setSentTo(email.trim());
    } catch (err) {
      if (!isCaptchaCancelled(err)) setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  if (sentTo) return <SentState email={sentTo} onBack={toLogin} />;

  return (
    <AuthShell
      title={t('forgotPassword.title')}
      subtitle={t('forgotPassword.subtitle')}
      top={<AuthTopBar onBack={toLogin} />}
      footer={<Button label={t('forgotPassword.send')} onPress={handleSend} loading={loading} />}
    >
      <TextField
        label={t('auth.email')}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        keyboardType="email-address"
        textContentType="emailAddress"
        autoFocus={!email}
        value={email}
        onChangeText={(value) => {
          setEmail(value);
          if (error) setError(emailError(value));
        }}
        onSubmitEditing={handleSend}
        error={error}
      />
    </AuthShell>
  );
}
