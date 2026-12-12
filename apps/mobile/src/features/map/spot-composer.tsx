import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { t } from '@/i18n';
import { Spacing } from '@/constants/theme';
import { SPOT_ICONS } from '@/features/map/map-icons';
import { createSpot, WARNING_TYPES, type SpotKind, type WarningType } from '@/features/map/spots';
import { getErrorMessage } from '@/lib/errors';
import { FormSheet } from '@/components/form-sheet';
import { Chip } from '@/components/chip';

type SpotComposerProps = {
  at: { lat: number; lng: number };
  creatorId: string;
  initialKind: SpotKind;
  onClose: () => void;
  onCreated: (kind: SpotKind, name: string) => void;
};

export function SpotComposer({
  at,
  creatorId,
  initialKind: kind,
  onClose,
  onCreated,
}: SpotComposerProps) {
  const [name, setName] = useState('');
  const [warningType, setWarningType] = useState<WarningType>('vagarbete');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const nameMissing = kind === 'ragg' && !name.trim();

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
        kind,
        lat: at.lat,
        lng: at.lng,
        name: kind === 'ragg' ? name : undefined,
        warningType: kind === 'varning' ? warningType : undefined,
      });
      onCreated(kind, name.trim());
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <FormSheet
      title={kind === 'ragg' ? t('spotComposer.titleRagg') : t('spotComposer.titleWarning')}
      onClose={onClose}
      gap="four"
      action={{ label: t('words.place'), onPress: handleSubmit, loading: saving }}
    >
      {kind === 'ragg' ? (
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
      ) : (
        <View style={styles.section}>
          <ThemedText type="smallBold">{t('spotComposer.whatIsIt')}</ThemedText>
          <View style={styles.chips}>
            {WARNING_TYPES.map((warning) => (
              <Chip
                key={warning.key}
                label={warning.label}
                selected={warning.key === warningType}
                onPress={() => setWarningType(warning.key)}
                role="radio"
                leading={<SvgXml xml={SPOT_ICONS[warning.key]} width={22} height={22} />}
              />
            ))}
          </View>
          {error ? <ThemedText type="error">{error}</ThemedText> : null}
        </View>
      )}

      <ThemedText type="caption" themeColor="textSecondary">
        {kind === 'ragg' ? t('spotComposer.raggaStays') : t('spotComposer.warningGone')}.{' '}
        {t('spotComposer.who')}
      </ThemedText>
    </FormSheet>
  );
}

const styles = StyleSheet.create({
  section: { gap: Spacing.two },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
});
