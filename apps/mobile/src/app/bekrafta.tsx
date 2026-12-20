import { useEffect, useRef, useState } from 'react';
import { Redirect, router, useLocalSearchParams } from 'expo-router';

import { AuthShell } from '@/components/auth-shell';
import { Button } from '@/components/button';
import { Loader } from '@/components/loader';
import { ThemedText } from '@/components/themed-text';
import { ConfirmLinkError, verifyConfirmLink } from '@/features/auth/api';
import { t } from '@/i18n';
import { signedInHome } from '@/lib/web-return';
import { useAuthStore } from '@/store/auth';

type Outcome = 'checking' | 'dead' | 'failed';

export default function ConfirmLinkScreen() {
  const { token_hash: tokenHash = '', type = 'email' } = useLocalSearchParams<{
    token_hash?: string;
    type?: string;
  }>();
  const signedIn = useAuthStore((state) => !!state.session);
  const [outcome, setOutcome] = useState<Outcome>('checking');
  const [attempt, setAttempt] = useState(0);
  const started = useRef(false);

  useEffect(() => {
    if (signedIn || started.current) return;
    started.current = true;
    setOutcome('checking');
    verifyConfirmLink(tokenHash, type).catch((err: unknown) => {
      started.current = false;
      setOutcome(err instanceof ConfirmLinkError && err.reason === 'dead' ? 'dead' : 'failed');
    });
  }, [attempt, signedIn, tokenHash, type]);

  if (signedIn) return <Redirect href={signedInHome()} />;

  const checking = outcome === 'checking';
  return (
    <AuthShell
      title={t('confirmLink.title')}
      subtitle={checking ? t('confirmLink.subtitle') : ''}
      footer={
        outcome === 'dead' ? (
          <Button label={t('confirmLink.logIn')} onPress={() => router.replace('/(auth)/login')} />
        ) : outcome === 'failed' ? (
          <Button label={t('confirmLink.retry')} onPress={() => setAttempt((count) => count + 1)} />
        ) : null
      }
    >
      {checking ? (
        <Loader size={32} />
      ) : (
        <ThemedText type="error" accessibilityLiveRegion="polite">
          {t(outcome === 'dead' ? 'confirmLink.dead' : 'confirmLink.failed')}
        </ThemedText>
      )}
    </AuthShell>
  );
}
