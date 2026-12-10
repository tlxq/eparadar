import { signOut } from '@/features/auth/api';
import { t } from '@/i18n';
import { confirmDestructive } from '@/lib/confirm';
import { stopLocationSharingQuietly } from '@/lib/location-task';

export async function confirmSignOut() {
  const ok = await confirmDestructive({
    title: t('settings.logOutTitle'),
    message: t('settings.logOutMessage'),
    confirmLabel: t('auth.logOut'),
    icon: 'log-out-outline',
  });
  if (!ok) return;
  await stopLocationSharingQuietly();
  await signOut();
}
