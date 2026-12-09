import { MINIMUM_AGE } from '@eparadar/legal';
import { router } from 'expo-router';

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
      title={`epaRadar är för dig som är ${MINIMUM_AGE} år eller äldre`}
      subtitle={`Därför kan du inte skapa ett konto just nu. Välkommen tillbaka när du har fyllt ${MINIMUM_AGE}!`}
      footer={<Button label="Till start" onPress={toStart} />}
    >
      {null}
    </AuthShell>
  );
}
