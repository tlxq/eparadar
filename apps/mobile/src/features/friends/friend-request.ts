import { t } from '@/i18n';

export function friendRequestToast(status: string, name: string) {
  return status === 'accepted'
    ? t('friends.nowFriends', { name })
    : t('friends.requestSentTo', { name });
}

export function friendRequestPermissionReason(status: string) {
  return status === 'accepted' ? 'friend_accepted' : 'friend_request';
}
