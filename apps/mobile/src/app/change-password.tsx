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
import { Spacing } from '@/constants/theme';
import { changePassword, WrongPasswordError } from '@/features/auth/api';
import { MIN_PASSWORD_LENGTH, passwordError } from '@/features/auth/validation';
import { getErrorMessage } from '@/lib/errors';
import { useAuthStore } from '@/store/auth';
import { showToast } from '@/store/toast';

export default function ChangePasswordScreen() {
  const email = useAuthStore((s) => s.session?.user.email ?? '');
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [currentProblem, setCurrentProblem] = useState<string | null>(null);
  const [nextProblem, setNextProblem] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function save() {
    const missingCurrent = current ? null : t('account.currentMissing');
    const weak = passwordError(next);
    setCurrentProblem(missingCurrent);
    setNextProblem(weak);
    if (missingCurrent || weak) return;
    setSaving(true);
    try {
      await changePassword(email, current, next);
      showToast({ tone: 'success', message: t('account.passwordSaved') });
      router.back();
    } catch (err) {
      if (err instanceof WrongPasswordError) setCurrentProblem(err.message);
      else setNextProblem(getErrorMessage(err));
      setSaving(false);
    }
  }

  return (
    <ScreenBackground style={styles.container}>
      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
        <ScreenHeader title={t('settings.changePassword')} />
        <KeyboardAvoider style={styles.container}>
          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            <PasswordField
              label={t('account.currentPassword')}
              autoComplete="current-password"
              textContentType="password"
              value={current}
              onChangeText={(value) => {
                setCurrent(value);
                setCurrentProblem(null);
              }}
              error={currentProblem}
              testID="current-password"
            />
            <PasswordField
              label={t('forgotPassword.newPassword')}
              autoComplete="new-password"
              textContentType="newPassword"
              hint={t('auth.passwordHint', { min: MIN_PASSWORD_LENGTH })}
              value={next}
              onChangeText={(value) => {
                setNext(value);
                if (nextProblem) setNextProblem(passwordError(value));
              }}
              onSubmitEditing={save}
              error={nextProblem}
              testID="new-password"
            />
            <Button label={t('forgotPassword.save')} onPress={save} loading={saving} />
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
