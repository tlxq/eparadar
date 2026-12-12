import { router } from 'expo-router';

import { Button } from '@/components/button';
import { FriendCodeCard, useFriendCode } from '@/features/friends/components/friend-code-card';
import { t } from '@/i18n';
import { inviteFriends } from '@/lib/invite';

export function AddFriendPanel({
  qrSize,
  friendCode,
}: {
  qrSize?: number;
  friendCode: ReturnType<typeof useFriendCode>;
}) {
  return (
    <>
      <FriendCodeCard state={friendCode} qrSize={qrSize} />
      <Button
        label={t('words.scanCode')}
        icon="scan"
        variant="secondary"
        onPress={() => router.push('/friends/scan')}
      />
      <Button
        label={t('invite.action')}
        icon="share-network"
        variant="secondary"
        onPress={() => void inviteFriends()}
      />
      <Button
        label={t('onboarding.openRadar')}
        icon="broadcast"
        variant="ghost"
        size="sm"
        onPress={() => router.push('/friends/nearby')}
      />
    </>
  );
}
