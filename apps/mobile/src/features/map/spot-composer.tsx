import { useState } from 'react';

import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { t } from '@/i18n';
import { createSpot } from '@/features/map/spots';
import { getErrorMessage } from '@/lib/errors';
import { FormSheet } from '@/components/form-sheet';

type SpotComposerProps = {
  at: { lat: number; lng: number };
  creatorId: string;
  onClose: () => void;
  onCreated: (name: string) => void;
};

export function SpotComposer({ at, creatorId, onClose, onCreated }: SpotComposerProps) {
  const [name, setName] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const nameMissing = !name.trim();

  async function handleSubmit() {
    if (nameMissing) {
      setError(t('spotComposer.nameMissing'));
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await createSpot({
        creatorId,
        kind: 'ragg',
        lat: at.lat,
        lng: at.lng,
        name,
      });
      onCreated(name.trim());
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <FormSheet
      title={t('spotComposer.titleRagg')}
      onClose={onClose}
      gap="four"
      action={{ label: t('words.place'), onPress: handleSubmit, loading: saving }}
    >
      <TextField
        label={t('spotComposer.name')}
        value={name}
        onChangeText={(text) => {
          setName(text);
          if (error) setError(null);
        }}
        maxLength={40}
        autoFocus
        error={error}
        onSubmitEditing={() => !saving && handleSubmit()}
      />

      <ThemedText type="caption" themeColor="textSecondary">
        {t('spotComposer.raggaStays')}. {t('spotComposer.who')}
      </ThemedText>
    </FormSheet>
  );
}
