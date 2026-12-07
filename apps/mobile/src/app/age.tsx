import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';

import { AuthShell } from '@/components/auth-shell';
import { Button } from '@/components/button';
import { TextField } from '@/components/text-field';
import { saveBirthDate } from '@/features/profile/age';
import { useUserId } from '@/hooks/use-user-id';
import { BIRTH_DATE_PLACEHOLDER, birthDateError, formatBirthDateInput } from '@/lib/age';
import { markDeviceRefused } from '@/lib/age-refusal';
import { phoneSaysTooYoung } from '@/lib/age-signal';
import { signOut } from '@/lib/api';
import { confirm } from '@/lib/confirm';
import { getErrorMessage } from '@/lib/errors';
import { queryKeys } from '@/lib/query-keys';

export default function AgeScreen() {
  const userId = useUserId();
  const queryClient = useQueryClient();
  const [birthDate, setBirthDate] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function refuse() {
    await markDeviceRefused({ final: true });
    router.replace('/age-refused');
  }

  async function handleSave() {
    const problem = birthDateError(birthDate);
    if (problem) {
      setError(problem);
      return;
    }
    if (!userId || saving) return;
    const ok = await confirm({
      title: 'Stämmer datumet?',
      message: `Du är född ${birthDate}. Det går inte att ändra senare.`,
      confirmLabel: 'Det stämmer',
      cancelLabel: 'Ändra',
      icon: 'calendar-outline',
    });
    if (!ok) return;
    setSaving(true);
    setError(null);
    try {
      if (await phoneSaysTooYoung()) {
        await refuse();
        return;
      }
      const allowed = await saveBirthDate(birthDate);
      if (!allowed) {
        await refuse();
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

  function handleChange(value: string) {
    const next = formatBirthDateInput(value);
    setBirthDate(next);
    if (error) setError(birthDateError(next));
  }

  return (
    <AuthShell
      title="När är du född?"
      subtitle="Vi frågar för att hålla epaRadar tryggt. Vi sparar bara födelseåret, och bara du ser det."
      footer={
        <>
          <Button label="Fortsätt" onPress={handleSave} loading={saving} />
          <Button label="Logga ut" variant="ghost" onPress={() => signOut()} />
        </>
      }
    >
      <TextField
        label="Födelsedatum"
        placeholder={BIRTH_DATE_PLACEHOLDER}
        keyboardType="number-pad"
        maxLength={10}
        value={birthDate}
        onChangeText={handleChange}
        hint="Går inte att ändra senare."
        error={error}
        autoFocus
      />
    </AuthShell>
  );
}
