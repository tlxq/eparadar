import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';

import { AuthShell } from '@/components/auth-shell';
import { BirthDatePicker, PickedAge, minimumAgeParts } from '@/components/birth-date-picker';
import { Button } from '@/components/button';
import { ThemedText } from '@/components/themed-text';
import { saveBirthDate } from '@/features/profile/age';
import { useUserId } from '@/hooks/use-user-id';
import { birthDateError, toBirthDate, type DateParts } from '@/lib/age';
import { phoneSaysTooYoung } from '@/lib/age-signal';
import { signOut } from '@/lib/api';
import { getErrorMessage } from '@/lib/errors';
import { queryKeys } from '@/lib/query-keys';

export default function AgeScreen() {
  const userId = useUserId();
  const queryClient = useQueryClient();
  const [parts, setParts] = useState<DateParts>(() => minimumAgeParts());
  const [picked, setPicked] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function handleChange(next: DateParts) {
    setParts(next);
    setPicked(true);
    setError(null);
  }

  async function handleSave() {
    const birthDate = toBirthDate(parts);
    const problem = picked ? birthDateError(birthDate) : 'Välj ditt födelsedatum.';
    if (problem) {
      setError(problem);
      return;
    }
    if (!userId || saving) return;
    setSaving(true);
    setError(null);
    try {
      if ((await phoneSaysTooYoung()) || !(await saveBirthDate(birthDate))) {
        router.replace('/age-refused');
        return;
      }
      queryClient.setQueryData(queryKeys.birthYear(userId), Number(birthDate.slice(0, 4)));
      router.replace('/');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <AuthShell
      title="Födelsedatum"
      subtitle="Vi frågar för att hålla epaRadar tryggt. Vi sparar bara födelseåret, och bara du ser det. Går inte att ändra senare."
      footer={
        <>
          <Button label="Fortsätt" onPress={handleSave} loading={saving} />
          <Button label="Logga ut" variant="ghost" onPress={() => signOut()} />
        </>
      }
    >
      <BirthDatePicker value={parts} onChange={handleChange} />
      <PickedAge value={parts} picked={picked} />
      {error ? (
        <ThemedText type="error" accessibilityLiveRegion="polite">
          {error}
        </ThemedText>
      ) : null}
    </AuthShell>
  );
}
