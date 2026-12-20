import { useState } from 'react';
import { router } from 'expo-router';
import { Icon } from '@/components/icon';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQueryClient } from '@tanstack/react-query';

import { t } from '@/i18n';
import { Button } from '@/components/button';
import { KeyboardAvoider } from '@/components/keyboard-avoider';
import { ScreenBackground } from '@/components/screen-background';
import { ScreenHeader } from '@/components/screen-header';
import { PasswordField } from '@/components/password-field';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { deleteAccount, signOut } from '@/features/auth/api';
import { useAuthStore } from '@/store/auth';
import { useDataExport } from '@/features/profile/export';
import { confirm, confirmDestructive } from '@/lib/confirm';
import { getErrorMessage } from '@/lib/errors';
import { showToast } from '@/store/toast';
import { goBackOr } from '@/lib/navigation';

const WHAT_GOES = t('deleteAccount.whatGoes', { returnObjects: true });

export default function DeleteAccountScreen() {
  const theme = useTheme();
  const queryClient = useQueryClient();
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const email = useAuthStore((s) => s.session?.user.email ?? '');
  const { exporting, run: exportData } = useDataExport();

  async function handleDelete() {
    if (!password) {
      setError(t('login.passwordMissing'));
      return;
    }
    setError(null);
    const ok = await confirmDestructive({
      title: t('deleteAccount.confirmTitle'),
      message: t('deleteAccount.confirmMessage'),
      confirmLabel: t('common.delete'),
      icon: 'warning',
    });
    if (!ok) return;
    setBusy(true);
    try {
      await deleteAccount(password);
      queryClient.clear();
      showToast({ message: t('deleteAccount.deleted') });
    } catch (err) {
      setBusy(false);
      setError(getErrorMessage(err));
    }
  }

  async function handleForgot() {
    const ok = await confirm({
      title: t('deleteAccount.forgotTitle'),
      message: t('deleteAccount.forgotMessage'),
      confirmLabel: t('deleteAccount.forgotConfirm'),
      icon: 'sign-out',
    });
    if (!ok) return;
    try {
      await signOut();
      router.push({ pathname: '/(auth)/forgot-password', params: { email } });
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  return (
    <ScreenBackground style={styles.container}>
      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
        <ScreenHeader title={t('deleteAccount.title')} />
        <KeyboardAvoider style={styles.container}>
          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            <View style={[styles.icon, { backgroundColor: `${theme.danger}1F` }]}>
              <Icon name="warning" size={24} color={theme.danger} />
            </View>
            <ThemedText themeColor="textSecondary">{t('deleteAccount.intro')}</ThemedText>
            <View style={[styles.list, { backgroundColor: theme.backgroundElement }]}>
              {WHAT_GOES.map((item) => (
                <View key={item} style={styles.listRow}>
                  <Icon name="x-circle" size={20} color={theme.danger} />
                  <ThemedText style={styles.flex}>{item}</ThemedText>
                </View>
              ))}
            </View>
            <ThemedText type="small" themeColor="textSecondary">
              {t('deleteAccount.groupMessages')}
            </ThemedText>
            <PasswordField
              label={t('auth.password')}
              value={password}
              onChangeText={(text) => {
                setPassword(text);
                if (error) setError(null);
              }}
              autoComplete="current-password"
              textContentType="password"
              error={error}
              returnKeyType="done"
              onSubmitEditing={handleDelete}
            />
            <Button
              label={t('deleteAccount.forgotPassword')}
              variant="ghost"
              size="sm"
              disabled={busy}
              onPress={handleForgot}
            />
            <Button
              label={exporting ? t('settings.exporting') : t('deleteAccount.exportFirst')}
              variant="ghost"
              size="sm"
              loading={exporting}
              disabled={busy}
              onPress={exportData}
            />
            <Button label={t('deleteAccount.keep')} disabled={busy} onPress={() => goBackOr('/')} />
            <Button
              label={t('deleteAccount.delete')}
              icon="trash"
              tone="danger"
              variant="secondary"
              loading={busy}
              onPress={handleDelete}
            />
          </ScrollView>
        </KeyboardAvoider>
      </SafeAreaView>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  flex: { flex: 1 },
  content: { padding: Spacing.three, gap: Spacing.three, paddingBottom: Spacing.five },
  icon: {
    width: 56,
    height: 56,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  list: { borderRadius: Radius.lg, padding: Spacing.three, gap: Spacing.two },
  listRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
});
