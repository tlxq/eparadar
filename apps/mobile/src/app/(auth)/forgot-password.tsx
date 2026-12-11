import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';

import { t } from '@/i18n';
import { AuthShell } from '@/components/auth-shell';
import { Button } from '@/components/button';
import { PasswordField } from '@/components/password-field';
import { TextField } from '@/components/text-field';
import { isWholeCode, resetPasswordWithCode, sendPasswordReset } from '@/features/auth/api';
import { AuthTopBar } from '@/features/auth/components/auth-top-bar';
import { CodeField } from '@/features/auth/components/code-field';
import { MailSentCard } from '@/features/auth/components/mail-sent-card';
import { ResendButton } from '@/features/auth/components/resend-button';
import { useResend } from '@/features/auth/use-resend';
import { emailError, MIN_PASSWORD_LENGTH, passwordError } from '@/features/auth/validation';
import { getErrorMessage } from '@/lib/errors';
import { showToast } from '@/store/toast';

function CodeStep({ email, onBack }: { email: string; onBack: () => void }) {
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [codeProblem, setCodeProblem] = useState<string | null>(null);
  const [passwordProblem, setPasswordProblem] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const { resend, sending, waiting, label } = useResend(() => sendPasswordReset(email), true, {
    idle: t('checkEmail.resend'),
    sent: t('checkEmail.resent'),
  });

  async function save() {
    const missingCode = isWholeCode(code) ? null : t('checkEmail.codeMissing');
    const weakPassword = passwordError(password);
    setCodeProblem(missingCode);
    setPasswordProblem(weakPassword);
    if (missingCode || weakPassword) return;
    setSaving(true);
    try {
      const saved = await resetPasswordWithCode(email, code, password);
      showToast(
        saved
          ? { tone: 'success', message: t('forgotPassword.saved') }
          : { tone: 'error', message: t('forgotPassword.notSaved') },
      );
    } catch (err) {
      setCodeProblem(getErrorMessage(err));
      setSaving(false);
    }
  }

  return (
    <AuthShell
      title={t('auth.checkMail')}
      subtitle={t('forgotPassword.codeSubtitle')}
      top={<AuthTopBar onBack={onBack} />}
      footer={
        <>
          <Button label={t('forgotPassword.save')} onPress={save} loading={saving} />
          <ResendButton label={label} waiting={waiting} sending={sending} onPress={resend} />
        </>
      }
    >
      <MailSentCard email={email} action={t('checkEmail.hasCode')} />
      <CodeField
        value={code}
        onChange={(value) => {
          setCode(value);
          setCodeProblem(null);
        }}
        onSubmit={save}
        error={codeProblem}
        testID="reset-code"
      />
      <PasswordField
        label={t('forgotPassword.newPassword')}
        autoComplete="new-password"
        textContentType="newPassword"
        hint={t('auth.passwordHint', { min: MIN_PASSWORD_LENGTH })}
        value={password}
        onChangeText={(value) => {
          setPassword(value);
          if (passwordProblem) setPasswordProblem(passwordError(value));
        }}
        onSubmitEditing={save}
        error={passwordProblem}
        testID="reset-password"
      />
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
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  if (sentTo) return <CodeStep email={sentTo} onBack={() => setSentTo(null)} />;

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
