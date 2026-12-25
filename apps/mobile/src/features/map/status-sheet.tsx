import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { setMapStatus } from '@/features/map/api';
import { STATUS_MAX_LENGTH, STATUS_PRESETS } from '@/features/map/status';
import { getErrorMessage } from '@/lib/errors';
import { FormSheet } from '@/components/form-sheet';
import { Chip } from '@/components/chip';
import { ListRow } from '@/components/list-row';
import { t } from '@/i18n';
import type { Visibility } from '@/lib/hide-timer';

type StatusSheetProps = {
  userId: string;
  current: string | null;
  visibility: Visibility;
  onClose: () => void;
  onSaved: (text: string | null) => void;
};

export function StatusSheet({ userId, current, visibility, onClose, onSaved }: StatusSheetProps) {
  const ghost = visibility !== 'visible';
  const [text, setText] = useState(current ?? '');
  const [custom, setCustom] = useState(() => !!current && !STATUS_PRESETS.includes(current));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save(value: string | null) {
    setSaving(true);
    setError(null);
    try {
      await setMapStatus(userId, value);
      onSaved(value?.trim() ? value.trim() : null);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <FormSheet
      title={t('mapStatus.title')}
      onClose={onClose}
      action={
        custom
          ? {
              label: t('common.save'),
              onPress: () => save(text),
              loading: saving,
              disabled: ghost || !text.trim(),
            }
          : undefined
      }
    >
      {ghost ? (
        <ThemedText type="smallBold" themeColor="textSecondary">
          {visibility === 'unknown' ? t('meMenu.youAreUnknown') : t('mapStatus.ghost')}
        </ThemedText>
      ) : null}
      <View
        style={[styles.chips, ghost && styles.off]}
        pointerEvents={ghost ? 'none' : 'auto'}
        accessibilityElementsHidden={ghost}
        importantForAccessibility={ghost ? 'no-hide-descendants' : 'auto'}
      >
        {STATUS_PRESETS.map((preset) => (
          <Chip
            key={preset}
            label={preset}
            selected={preset === current}
            onPress={() => {
              if (saving) return;
              setText(preset);
              save(preset);
            }}
          />
        ))}
      </View>
      {custom ? (
        <TextField
          label={t('mapStatus.own')}
          value={text}
          onChangeText={setText}
          maxLength={STATUS_MAX_LENGTH}
          editable={!ghost}
          autoFocus
          style={ghost ? styles.off : undefined}
          hint={visibility === 'hidden' ? t('meMenu.ghostFirst') : undefined}
          error={error}
          onSubmitEditing={() => text.trim() && !saving && save(text)}
        />
      ) : (
        <>
          <ListRow
            title={t('mapStatus.own')}
            onPress={ghost ? undefined : () => setCustom(true)}
            accessibilityHint={t('mapStatus.ownHint')}
          />
          {error ? (
            <ThemedText type="caption" themeColor="danger">
              {error}
            </ThemedText>
          ) : null}
        </>
      )}
      <ThemedText type="caption" themeColor="textSecondary">
        {t('mapStatus.why')}
      </ThemedText>
      {current ? (
        <Button
          label={t('mapStatus.remove')}
          variant="ghost"
          disabled={saving}
          onPress={() => save(null)}
        />
      ) : null}
    </FormSheet>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  off: { opacity: 0.4 },
});
