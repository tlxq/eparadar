import { useSetSuggestMe, useSuggestMe } from '@/features/friends/hooks';
import { SwitchRow } from '@/features/profile/components/settings-rows';
import { t } from '@/i18n';

export function SuggestMeRow() {
  const { data, isPending } = useSuggestMe();
  const setSuggestMe = useSetSuggestMe();

  return (
    <SwitchRow
      testID="suggest-me"
      title={t('settings.suggestMe')}
      hint={t('settings.suggestMeHint')}
      loading={isPending}
      value={data ?? true}
      onValueChange={(value) => setSuggestMe.mutate(value)}
    />
  );
}
