import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { ThemedText } from '@/components/themed-text';
import { t } from '@/i18n';
import { Spacing } from '@/constants/theme';
import { SettingsGroup, SwitchRow } from '@/features/profile/components/settings-rows';
import {
  useNotificationSettings,
  useSetNotificationSetting,
} from '@/features/profile/notification-settings';
import { useNotificationPermission } from '@/features/profile/use-notification-permission';
import { useUserId } from '@/hooks/use-user-id';
import type { NotificationKind } from '@/features/profile/api';

const KINDS: { kind: NotificationKind; title: string; hint: string }[] = [
  {
    kind: 'messages',
    title: t('notificationSettings.messages'),
    hint: t('notificationSettings.messagesHint'),
  },
  {
    kind: 'friend_requests',
    title: t('notificationSettings.friendRequests'),
    hint: t('notificationSettings.friendRequestsHint'),
  },
  {
    kind: 'meets',
    title: t('notificationSettings.meets'),
    hint: t('notificationSettings.meetsHint'),
  },
  {
    kind: 'comments',
    title: t('notificationSettings.comments'),
    hint: t('notificationSettings.commentsHint'),
  },
];

export function NotificationSection() {
  const { data, isPending, isError, refetch } = useNotificationSettings();
  const setSetting = useSetNotificationSetting();
  const { denied, turnOn } = useNotificationPermission(useUserId());

  if (isError && !data) {
    return (
      <SettingsGroup>
        <View style={styles.row}>
          <ThemedText type="small" themeColor="textSecondary" style={styles.text}>
            {t('notificationSettings.loadError')}
          </ThemedText>
          <Button
            label={t('common.retry')}
            size="sm"
            variant="secondary"
            onPress={() => refetch()}
          />
        </View>
      </SettingsGroup>
    );
  }

  return (
    <SettingsGroup>
      {denied ? (
        <View style={styles.row}>
          <ThemedText type="headline" style={styles.text}>
            {t('notificationSettings.offOnPhone')}
          </ThemedText>
          <Button label={t('common.turnOn')} size="sm" variant="secondary" onPress={turnOn} />
        </View>
      ) : null}
      {KINDS.map(({ kind, title, hint }) => (
        <SwitchRow
          key={kind}
          testID={`notify-${kind}`}
          title={title}
          hint={hint}
          loading={isPending}
          disabled={denied}
          dimmed={denied}
          value={data?.[kind] ?? true}
          onValueChange={(enabled) => setSetting.mutate({ kind, enabled })}
        />
      ))}
    </SettingsGroup>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.three,
  },
  text: { flex: 1 },
});
