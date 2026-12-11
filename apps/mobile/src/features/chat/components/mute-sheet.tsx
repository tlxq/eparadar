import { useQueryClient } from '@tanstack/react-query';

import { ActionSheet, type SheetAction } from '@/components/action-sheet';
import { muteChoices, muteConversation } from '@/features/chat/actions';
import { useUserId } from '@/hooks/use-user-id';
import { t } from '@/i18n';

type MuteSheetProps = {
  conversationId: string | null;
  onClose: () => void;
};

export function MuteSheet({ conversationId, onClose }: MuteSheetProps) {
  const queryClient = useQueryClient();
  const userId = useUserId();
  const actions: SheetAction[] = conversationId
    ? muteChoices().map((choice) => ({
        label: choice.label,
        icon: choice.key === 'forever' ? 'notifications-off-outline' : 'time-outline',
        onPress: () => muteConversation(queryClient, userId, conversationId, choice.key),
      }))
    : [];
  return (
    <ActionSheet
      visible={!!conversationId}
      title={t('chatList.muteTitle')}
      onClose={onClose}
      actions={actions}
    />
  );
}
