import { signOut } from '@/features/auth/api';
import { t } from '@/i18n';
import { confirmDestructive } from '@/lib/confirm';

export async function confirmSignOut() {
  const ok = await confirmDestructive({
    title: t('settings.logOutTitle'),
    message: t('settings.logOutMessage'),
    confirmLabel: t('auth.logOut'),
    icon: 'sign-out',
  });
  if (!ok) return;
  await signOut();
}
