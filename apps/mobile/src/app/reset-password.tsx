import { useState } from 'react';
import { router } from 'expo-router';

import { t } from '@/i18n';
import { AuthShell } from '@/components/auth-shell';
import { Button } from '@/components/button';
import { PasswordField } from '@/components/password-field';
import { Skeleton } from '@/components/skeleton';
import { Radius } from '@/constants/theme';
import { updatePassword, signOut } from '@/features/auth/api';
import { MIN_PASSWORD_LENGTH, passwordError } from '@/features/auth/validation';
import { getErrorMessage } from '@/lib/errors';
import { useAuthStore } from '@/store/auth';
import { showToast } from '@/store/toast';

export default function ResetPasswordScreen() {
  const session = useAuthStore((state) => state.session);
  const linkPending = useAuthStore((state) => state.linkPending);
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleSave() {
    const problem = passwordError(password);
    setError(problem);
    if (problem) return;
    setSaving(true);
    try {
      await updatePassword(password);
      showToast({ tone: 'success', message: t('resetPassword.saved') });
      router.replace('/');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  if (linkPending) {
    return (
      <AuthShell
        title={t('resetPassword.opening')}
        subtitle={t('resetPassword.checking')}
        footer={null}
      >
        <Skeleton height={48} radius={Radius.md} />
      </AuthShell>
    );
  }

  if (!session) {
    return (
      <AuthShell
        title={t('resetPassword.deadTitle')}
        subtitle={t('resetPassword.deadSubtitle')}
        footer={
          <>
            <Button
              label={t('resetPassword.askNew')}
              onPress={() => router.replace('/(auth)/forgot-password')}
            />
            <Button
              label={t('auth.toLogin')}
              variant="ghost"
              onPress={() => router.replace('/(auth)/login')}
            />
          </>
        }
      >
        {null}
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title={t('resetPassword.title')}
      subtitle={t('resetPassword.forAccount', {
        email: session.user.email ?? t('resetPassword.yourAccount'),
      })}
      footer={
        <>
          <Button label={t('resetPassword.save')} onPress={handleSave} loading={saving} />
          <Button
            label={t('resetPassword.logOutInstead')}
            variant="ghost"
            disabled={saving}
            onPress={() =>
              signOut()
                .catch(() => undefined)
                .then(() => router.replace('/(auth)/login'))
            }
          />
        </>
      }
    >
      <PasswordField
        label={t('resetPassword.newPassword')}
        autoComplete="new-password"
        textContentType="newPassword"
        autoFocus
        hint={t('auth.passwordHint', { min: MIN_PASSWORD_LENGTH })}
        value={password}
        onChangeText={(value) => {
          setPassword(value);
          if (error) setError(passwordError(value));
        }}
        onSubmitEditing={handleSave}
        error={error}
      />
    </AuthShell>
  );
}
