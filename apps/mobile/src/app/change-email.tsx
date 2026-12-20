import { useState } from 'react';
import { router } from 'expo-router';
import { ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { t } from '@/i18n';
import { Button } from '@/components/button';
import { KeyboardAvoider } from '@/components/keyboard-avoider';
import { PasswordField } from '@/components/password-field';
import { ScreenBackground } from '@/components/screen-background';
import { ScreenHeader } from '@/components/screen-header';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import {
  isWholeCode,
  resendEmailChange,
  sendEmailChange,
  verifyEmailChange,
  WrongPasswordError,
} from '@/features/auth/api';
import { CodeField } from '@/features/auth/components/code-field';
import { MailSentCard } from '@/features/auth/components/mail-sent-card';
import { ResendButton } from '@/features/auth/components/resend-button';
import { useResend } from '@/features/auth/use-resend';
import { emailError } from '@/features/auth/validation';
import { getErrorMessage } from '@/lib/errors';
import { useAuthStore } from '@/store/auth';
import { showToast } from '@/store/toast';

function CodeStep({ newEmail }: { newEmail: string }) {
  const [code, setCode] = useState('');
  const [problem, setProblem] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const { resend, sending, waiting, label } = useResend(() => resendEmailChange(newEmail), true, {
    idle: t('checkEmail.resend'),
    sent: t('checkEmail.resent'),
  });

  async function confirm(entered = code) {
    if (saving) return;
    if (!isWholeCode(entered)) {
      setProblem(t('checkEmail.codeMissing'));
      return;
    }
    setSaving(true);
    try {
      await verifyEmailChange(newEmail, entered);
      showToast({ tone: 'success', message: t('account.emailSaved') });
      router.back();
    } catch (err) {
      setProblem(getErrorMessage(err));
      setSaving(false);
    }
  }

  return (
    <>
      <ThemedText themeColor="textSecondary">{t('account.emailCodeSubtitle')}</ThemedText>
      <MailSentCard email={newEmail} action={t('checkEmail.hasCode')} />
      <CodeField
        value={code}
        onChange={(value) => {
          setCode(value);
          setProblem(null);
        }}
        onSubmit={() => confirm()}
        onComplete={confirm}
        error={problem}
        testID="email-code"
      />
      <Button label={t('account.confirm')} onPress={() => confirm()} loading={saving} />
      <ResendButton label={label} waiting={waiting} sending={sending} onPress={resend} />
    </>
  );
}

function AddressStep({ email, onSent }: { email: string; onSent: (newEmail: string) => void }) {
  const [newEmail, setNewEmail] = useState('');
  const [password, setPassword] = useState('');
  const [emailProblem, setEmailProblem] = useState<string | null>(null);
  const [passwordProblem, setPasswordProblem] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  function addressProblem(value: string) {
    const trimmed = value.trim();
    if (trimmed.toLowerCase() === email.toLowerCase()) return t('account.sameEmail');
    return emailError(trimmed);
  }

  async function send() {
    const badEmail = addressProblem(newEmail);
    const missingPassword = password ? null : t('account.currentMissing');
    setEmailProblem(badEmail);
    setPasswordProblem(missingPassword);
    if (badEmail || missingPassword) return;
    setSending(true);
    try {
      await sendEmailChange(email, password, newEmail.trim());
      onSent(newEmail.trim());
    } catch (err) {
      if (err instanceof WrongPasswordError) setPasswordProblem(err.message);
      else setEmailProblem(getErrorMessage(err));
      setSending(false);
    }
  }

  return (
    <>
      <ThemedText themeColor="textSecondary">{t('account.emailIntro', { email })}</ThemedText>
      <TextField
        label={t('account.newEmail')}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        keyboardType="email-address"
        textContentType="emailAddress"
        value={newEmail}
        onChangeText={(value) => {
          setNewEmail(value);
          if (emailProblem) setEmailProblem(addressProblem(value));
        }}
        error={emailProblem}
        testID="new-email"
      />
      <PasswordField
        label={t('account.currentPassword')}
        autoComplete="current-password"
        textContentType="password"
        value={password}
        onChangeText={(value) => {
          setPassword(value);
          setPasswordProblem(null);
        }}
        onSubmitEditing={send}
        error={passwordProblem}
        testID="email-password"
      />
      <Button label={t('forgotPassword.send')} onPress={send} loading={sending} />
    </>
  );
}

export default function ChangeEmailScreen() {
  const email = useAuthStore((s) => s.session?.user.email ?? '');
  const [sentTo, setSentTo] = useState<string | null>(null);

  return (
    <ScreenBackground style={styles.container}>
      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
        <ScreenHeader title={t('settings.changeEmail')} />
        <KeyboardAvoider style={styles.container}>
          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            {sentTo ? (
              <CodeStep newEmail={sentTo} />
            ) : (
              <AddressStep email={email} onSent={setSentTo} />
            )}
          </ScrollView>
        </KeyboardAvoider>
      </SafeAreaView>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: Spacing.three, gap: Spacing.three, paddingBottom: Spacing.five },
});
