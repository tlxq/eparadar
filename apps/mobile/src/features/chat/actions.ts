import type { QueryClient } from '@tanstack/react-query';

import {
  clearConversation,
  leaveConversation,
  MUTE_FOREVER,
  setConversationMute,
} from '@/features/chat/api';
import { t } from '@/i18n';
import { confirmDestructive } from '@/lib/confirm';
import { getErrorMessage } from '@/lib/errors';
import { queryKeys } from '@/lib/query-keys';
import { showToast } from '@/store/toast';
import { HOUR_MS } from '@/lib/time';

type MuteChoice = '1h' | '8h' | 'forever';

export function muteChoices(): { key: MuteChoice; label: string }[] {
  return [
    { key: '1h', label: t('chatActions.oneHour') },
    { key: '8h', label: t('chatActions.eightHours') },
    { key: 'forever', label: t('chatActions.forever') },
  ];
}

export function muteItem(muted: boolean, onMute: () => void, onUnmute: () => void) {
  return muted
    ? { label: t('chatList.unmute'), icon: 'bell' as const, onPress: onUnmute }
    : { label: t('chatList.mute'), icon: 'bell-slash' as const, onPress: onMute };
}

function muteUntil(choice: MuteChoice) {
  if (choice === 'forever') return MUTE_FOREVER;
  return new Date(Date.now() + (choice === '1h' ? 1 : 8) * HOUR_MS);
}

function mutedToast(choice: MuteChoice) {
  if (choice === 'forever') return t('chatActions.mutedForever');
  return choice === '1h' ? t('chatActions.mutedOneHour') : t('chatActions.mutedEightHours');
}

export async function muteConversation(
  queryClient: QueryClient,
  userId: string | undefined,
  conversationId: string,
  choice: MuteChoice | null,
) {
  try {
    await setConversationMute(conversationId, choice ? muteUntil(choice) : null);
    showToast({ message: choice ? mutedToast(choice) : t('chatActions.unmuted') });
  } catch (error) {
    showToast({ tone: 'error', message: getErrorMessage(error) });
  } finally {
    queryClient.invalidateQueries({ queryKey: queryKeys.conversations(userId) });
  }
}

export async function confirmLeaveGroup(
  queryClient: QueryClient,
  userId: string | undefined,
  conversationId: string,
  title: string,
): Promise<boolean> {
  const ok = await confirmDestructive({
    title: t('chatActions.leaveTitle'),
    message: t('chatActions.leaveMessage'),
    confirmLabel: t('chatActions.leave'),
    icon: 'sign-out',
  });
  if (!ok) return false;
  try {
    await leaveConversation(conversationId);
  } catch (error) {
    showToast({ tone: 'error', message: getErrorMessage(error) });
    return false;
  }
  queryClient.removeQueries({ queryKey: queryKeys.conversation(conversationId) });
  queryClient.removeQueries({ queryKey: queryKeys.messages(conversationId) });
  queryClient.invalidateQueries({ queryKey: queryKeys.conversations(userId) });
  showToast({ message: t('chatActions.left', { title }) });
  return true;
}

export async function confirmClearChat(
  queryClient: QueryClient,
  userId: string | undefined,
  conversationId: string,
): Promise<boolean> {
  const ok = await confirmDestructive({
    title: t('chatActions.clearTitle'),
    message: t('chatActions.clearMessage'),
    confirmLabel: t('chatActions.clear'),
    icon: 'trash',
  });
  if (!ok) return false;
  try {
    await clearConversation(conversationId);
  } catch (error) {
    showToast({ tone: 'error', message: getErrorMessage(error) });
    return false;
  }
  queryClient.removeQueries({ queryKey: queryKeys.messages(conversationId) });
  queryClient.invalidateQueries({ queryKey: queryKeys.conversations(userId) });
  showToast({ message: t('chatActions.cleared') });
  return true;
}
