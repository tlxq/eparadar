import { MINIMUM_AGE } from '@eparadar/legal';
import { router } from 'expo-router';

import { AuthShell } from '@/components/auth-shell';
import { Button } from '@/components/button';
import { signOut } from '@/lib/api';
import { useAuthStore } from '@/store/auth';

export default function AgeRefusedScreen() {
  const signedIn = useAuthStore((state) => !!state.session);

  async function handleLeave() {
    if (signedIn) await signOut();
    router.replace('/(auth)/login');
  }

  return (
    <AuthShell
      title="Du kan inte använda epaRadar"
      subtitle={`epaRadar är för dig som är ${MINIMUM_AGE} år eller äldre. Därför kan vi inte skapa ett konto åt dig. Det går inte att försöka igen.`}
      footer={<Button label="Till inloggningen" onPress={handleLeave} />}
    >
      {null}
    </AuthShell>
  );
}
