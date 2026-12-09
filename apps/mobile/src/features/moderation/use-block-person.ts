import { t } from '@/i18n';
import { useBlockUser } from '@/features/friends/hooks';
import { confirmDestructive } from '@/lib/confirm';
import { getErrorMessage } from '@/lib/errors';
import { showToast } from '@/store/toast';

export function useBlockPerson() {
  const block = useBlockUser();

  return async function blockPerson(userId: string, name: string | null, title?: string) {
    const ok = await confirmDestructive({
      title: title ?? (name ? t('block.title', { name }) : t('block.titleUnnamed')),
      message: name ? t('moderation.blocked', { name }) : t('moderation.blockedUnnamed'),
      confirmLabel: t('common.block'),
      icon: 'ban-outline',
    });
    if (!ok) return false;
    try {
      await block.mutateAsync(userId);
      showToast({ message: name ? t('block.done', { name }) : t('block.doneUnnamed') });
      return true;
    } catch (error) {
      showToast({ tone: 'error', message: getErrorMessage(error) });
      return false;
    }
  };
}
