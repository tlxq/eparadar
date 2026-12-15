import * as Clipboard from 'expo-clipboard';
import { Share } from 'react-native';

import { t } from '@/i18n';
import { ON_WEB } from '@/lib/platform';
import { showToast } from '@/store/toast';

const INVITE_URL = 'https://eparadar.se/testa';

export async function inviteFriends(): Promise<void> {
  const message = t('invite.message', { url: INVITE_URL });
  if (ON_WEB && typeof navigator !== 'undefined' && !navigator.share) {
    await Clipboard.setStringAsync(message);
    showToast({ message: t('invite.copied') });
    return;
  }
  await Share.share({ message });
}
