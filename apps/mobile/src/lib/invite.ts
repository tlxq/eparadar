import { Share } from 'react-native';

import { t } from '@/i18n';

const INVITE_URL = 'https://eparadar.se/testa';

export async function inviteFriends(): Promise<void> {
  await Share.share({ message: t('invite.message', { url: INVITE_URL }) });
}
