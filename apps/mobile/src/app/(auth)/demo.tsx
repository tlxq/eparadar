import { Redirect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';

import { AuthShell } from '@/components/auth-shell';
import { Button } from '@/components/button';
import { PasswordField } from '@/components/password-field';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { forgetDemoLogin, reserveDemoAccount, type DemoLogin } from '@/features/auth/api';
import { signIn } from '@/lib/sign-in';
import { DEMO_CODE } from '@/features/auth/demo-code';
import { t } from '@/i18n';
import { getErrorMessage } from '@/lib/errors';

export default function DemoScreen() {
  const [login, setLogin] = useState<DemoLogin | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reserving, setReserving] = useState(!!DEMO_CODE);
  const [signingIn, setSigningIn] = useState(false);

  const reserve = useCallback(async () => {
    if (!DEMO_CODE) return;
    try {
      setLogin(await reserveDemoAccount(DEMO_CODE));
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setReserving(false);
    }
  }, []);

  useEffect(() => {
    if (!DEMO_CODE) return;
    reserveDemoAccount(DEMO_CODE)
      .then(setLogin, (err: unknown) => setError(getErrorMessage(err)))
      .finally(() => setReserving(false));
  }, []);

  if (!DEMO_CODE) return <Redirect href="/(auth)/start" />;

  async function logIn() {
    if (!login) {
      setReserving(true);
      setError(null);
      await reserve();
      return;
    }
    if (signingIn) return;
    setSigningIn(true);
    setError(null);
    try {
      await signIn(login.email, login.password);
    } catch (err) {
      forgetDemoLogin();
      setLogin(null);
      setError(getErrorMessage(err));
    } finally {
      setSigningIn(false);
    }
  }

  return (
    <AuthShell
      title={t('login.title')}
      subtitle={error && !login ? t('login.subtitle') : t('demo.subtitle')}
      footer={<Button label={t('auth.logIn')} onPress={logIn} loading={reserving || signingIn} />}
    >
      <TextField label={t('auth.email')} value={login?.email ?? ''} editable={false} />
      <PasswordField label={t('auth.password')} value={login?.password ?? ''} editable={false} />
      {error ? (
        <ThemedText type="error" accessibilityLiveRegion="polite">
          {error}
        </ThemedText>
      ) : null}
    </AuthShell>
  );
}
