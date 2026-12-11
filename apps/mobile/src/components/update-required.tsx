import { Linking } from 'react-native';

import { t } from '@/i18n';
import { AuthShell } from '@/components/auth-shell';
import { Button } from '@/components/button';
import { showToast } from '@/store/toast';

export function UpdateRequired({ storeLink }: { storeLink: string }) {
  return (
    <AuthShell
      title={t('updateRequired.title')}
      subtitle={t('updateRequired.subtitle')}
      footer={
        <Button
          label={t('updateRequired.update')}
          onPress={() =>
            Linking.openURL(storeLink).catch(() =>
              showToast({ tone: 'error', message: t('updateRequired.openFailed') }),
            )
          }
        />
      }
    >
      {null}
    </AuthShell>
  );
}
