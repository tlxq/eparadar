import { useEffect, useState } from 'react';
import { MINIMUM_AGE } from '@eparadar/legal';
import { router } from 'expo-router';

import { AuthShell } from '@/components/auth-shell';
import { Button } from '@/components/button';
import { canCorrectBirthDate, startBirthDateCorrection } from '@/lib/age-refusal';
import { signOut } from '@/lib/api';
import { useAuthStore } from '@/store/auth';

export default function AgeRefusedScreen() {
  const signedIn = useAuthStore((state) => !!state.session);
  const [canCorrect, setCanCorrect] = useState<boolean | null>(null);

  useEffect(() => {
    canCorrectBirthDate().then(setCanCorrect);
  }, []);

  function leaveStack() {
    if (router.canDismiss()) router.dismissAll();
  }

  async function handleLeave() {
    if (signedIn) await signOut();
    leaveStack();
    router.replace('/(auth)/login');
  }

  async function handleCorrect() {
    await startBirthDateCorrection();
    leaveStack();
    router.replace('/(auth)/sign-up');
  }

  const showCorrect = canCorrect === true && !signedIn;

  return (
    <AuthShell
      title="Du kan inte använda epaRadar"
      subtitle={
        canCorrect === null
          ? ' '
          : showCorrect
            ? `epaRadar är för dig som är ${MINIMUM_AGE} år eller äldre. Därför kan vi inte skapa ett konto åt dig. Skrev du fel födelsedatum kan du ange det en gång till.`
            : `epaRadar är för dig som är ${MINIMUM_AGE} år eller äldre. Därför kan vi inte skapa ett konto åt dig. Det går inte att försöka igen.`
      }
      footer={
        canCorrect === null ? null : (
          <>
            {showCorrect ? <Button label="Jag skrev fel datum" onPress={handleCorrect} /> : null}
            <Button
              label="Till inloggningen"
              variant={showCorrect ? 'ghost' : 'primary'}
              onPress={handleLeave}
            />
          </>
        )
      }
    >
      {null}
    </AuthShell>
  );
}
