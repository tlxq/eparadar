import { MINIMUM_AGE } from '@eparadar/legal';
import { Redirect, router } from 'expo-router';
import { useState } from 'react';

import { AuthShell } from '@/components/auth-shell';
import { BirthDatePicker, PickedAge, minimumAgeParts } from '@/components/birth-date-picker';
import { Button } from '@/components/button';
import { ThemedText } from '@/components/themed-text';
import { DemoError, createDemoAccount } from '@/features/auth/api';
import { AuthTopBar } from '@/features/auth/components/auth-top-bar';
import { DEMO_CODE } from '@/features/auth/demo-code';
import { t } from '@/i18n';
import { ageOn, birthDateError, toBirthDate, type DateParts } from '@/lib/age';
import { getErrorMessage } from '@/lib/errors';
import { goBackOr } from '@/lib/navigation';

export default function DemoScreen() {
  const [parts, setParts] = useState<DateParts>(() => minimumAgeParts());
  const [birthDate, setBirthDate] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if (!DEMO_CODE) return <Redirect href="/(auth)/start" />;
  const code = DEMO_CODE;

  function pick(next: DateParts) {
    setParts(next);
    setBirthDate(toBirthDate(next));
    setError(null);
  }

  async function start() {
    const problem = birthDate ? birthDateError(birthDate) : t('birthDate.missing');
    if (problem) {
      setError(problem);
      return;
    }
    if (ageOn(birthDate) < MINIMUM_AGE) {
      router.replace('/age-refused');
      return;
    }
    if (loading) return;
    setLoading(true);
    try {
      await createDemoAccount(code, birthDate);
    } catch (err) {
      if (err instanceof DemoError && err.reason === 'too_young') {
        router.replace('/age-refused');
        return;
      }
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      title={t('demo.title')}
      subtitle={t('demo.subtitle')}
      top={<AuthTopBar onBack={() => goBackOr('/(auth)/start')} />}
      footer={<Button label={t('demo.go')} onPress={start} loading={loading} />}
    >
      <BirthDatePicker value={parts} onChange={pick} />
      <PickedAge value={parts} picked={!!birthDate} />
      {error ? (
        <ThemedText type="error" accessibilityLiveRegion="polite">
          {error}
        </ThemedText>
      ) : null}
    </AuthShell>
  );
}
