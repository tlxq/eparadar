import { Linking } from 'react-native';

import { t } from '@/i18n';
import { showToast } from '@/store/toast';

export function openLink(url: string) {
  Linking.openURL(url).catch(() => showToast({ message: t('links.openFailed'), tone: 'error' }));
}
