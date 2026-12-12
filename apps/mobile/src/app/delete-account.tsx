import { useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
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
import { deleteAccount } from '@/features/auth/api';
import { confirmDestructive } from '@/lib/confirm';
import { getErrorMessage } from '@/lib/errors';
import { stopLocationSharingQuietly } from '@/lib/location-task';
import { showToast } from '@/store/toast';

const WHAT_GOES = t('deleteAccount.whatGoes', { returnObjects: true });

export default function DeleteAccountScreen() {
  const theme = useTheme();
  const queryClient = useQueryClient();
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleDelete() {
    if (!password) {
      setError(t('login.passwordMissing'));
      return;
    }
    setError(null);
    const ok = await confirmDestructive({
      title: t('deleteAccount.confirmTitle'),
      message: t('deleteAccount.confirmMessage'),
      confirmLabel: t('deleteAccount.confirmLabel'),
      icon: 'warning-outline',
    });
    if (!ok) return;
    setBusy(true);
    try {
      await stopLocationSharingQuietly();
      await deleteAccount(password);
      queryClient.clear();
      showToast({ message: t('deleteAccount.deleted') });
    } catch (err) {
      setBusy(false);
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
              <Ionicons name="warning-outline" size={32} color={theme.danger} />
            </View>
            <ThemedText themeColor="textSecondary">{t('deleteAccount.intro')}</ThemedText>
            <View style={[styles.list, { backgroundColor: theme.backgroundElement }]}>
              {WHAT_GOES.map((item) => (
                <View key={item} style={styles.listRow}>
                  <Ionicons name="close-circle" size={18} color={theme.danger} />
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
              label={t('deleteAccount.delete')}
              icon="trash-outline"
              tone="danger"
              loading={busy}
              onPress={handleDelete}
            />
            <Button
              label={t('deleteAccount.keep')}
              variant="secondary"
              disabled={busy}
              onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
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
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  list: { borderRadius: Radius.lg, padding: Spacing.three, gap: Spacing.two },
  listRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
});
