import { useState } from 'react';

import { FormSheet } from '@/components/form-sheet';
import { TextField } from '@/components/text-field';
import { renameConversation } from '@/features/chat/api';
import { getErrorMessage } from '@/lib/errors';
import { t } from '@/i18n';

type GroupNameSheetProps = {
  conversationId: string;
  currentName: string;
  visible: boolean;
  onClose: () => void;
  onSaved: () => void;
};

export function GroupNameSheet({
  conversationId,
  currentName,
  visible,
  onClose,
  onSaved,
}: GroupNameSheetProps) {
  const [name, setName] = useState(currentName);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const changed = name.trim() !== currentName.trim();

  async function save() {
    if (!changed || saving) return;
    setSaving(true);
    setError(null);
    try {
      await renameConversation(conversationId, name);
      onSaved();
      onClose();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <FormSheet
      title={t('group.nameTitle')}
      visible={visible}
      onClose={onClose}
      action={{ label: t('common.save'), onPress: save, loading: saving, disabled: !changed }}
    >
      <TextField
        label={t('newChat.groupName')}
        value={name}
        onChangeText={setName}
        maxLength={40}
        autoFocus
        error={error}
        onSubmitEditing={save}
      />
    </FormSheet>
  );
}
