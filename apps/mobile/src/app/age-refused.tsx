import { MINIMUM_AGE } from '@eparadar/legal';
import { router } from 'expo-router';

import { t } from '@/i18n';
import { AuthShell } from '@/components/auth-shell';
import { Button } from '@/components/button';
import { signOut } from '@/features/auth/api';
import { useAuthStore } from '@/store/auth';

export default function AgeRefusedScreen() {
  const signedIn = useAuthStore((state) => !!state.session);

  async function toStart() {
    if (signedIn) await signOut();
    if (router.canDismiss()) router.dismissAll();
    router.replace('/(auth)/start');
  }

  return (
    <AuthShell
      title={t('ageRefused.title', { age: MINIMUM_AGE })}
      subtitle={t('ageRefused.subtitle', { age: MINIMUM_AGE })}
      footer={<Button label={t('ageRefused.toStart')} onPress={toStart} />}
    >
      {null}
    </AuthShell>
  );
}
