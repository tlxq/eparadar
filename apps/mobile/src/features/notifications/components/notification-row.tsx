import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { Tappable } from '@/components/tappable';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import type { NotificationItem } from '@/features/notifications/api';
import { t } from '@/i18n';
import { notificationTarget } from '@/lib/notification-route';
import { formatPostAge } from '@/lib/time';

type NotificationRowProps = {
  item: NotificationItem;
  isNew: boolean;
};

export function notificationText(item: NotificationItem): string {
  const name = item.actor?.display_name || t('notifications.someone');
  return t(`notifications.${item.kind}`, { name });
}

export function openNotification(item: NotificationItem) {
  const target = notificationTarget({
    type: item.kind,
    postId: item.postId,
    meetupId: item.meetupId,
    actorId: item.actor ? item.actorId : null,
  });
  if (!target) return;
  if (target.base) router.navigate(target.base);
  router.push(target.path);
}

export function NotificationRow({ item, isNew }: NotificationRowProps) {
  const text = notificationText(item);
  const when = formatPostAge(item.createdAt);
  return (
    <Tappable
      feedback="row"
      accessible
      accessibilityLabel={t(isNew ? 'notifications.rowLabelNew' : 'notifications.rowLabel', {
        text,
        when,
      })}
      onPress={() => openNotification(item)}
      style={styles.row}
    >
      <View importantForAccessibility="no-hide-descendants">
        <Avatar
          name={item.actor?.display_name ?? t('notifications.someone')}
          avatarPath={item.actor?.avatar_url}
          size={44}
        />
      </View>
      <View style={styles.text} importantForAccessibility="no-hide-descendants">
        <ThemedText type="default" numberOfLines={3}>
          {text}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
          {when}
        </ThemedText>
      </View>
      {isNew ? (
        <ThemedText
          type="smallBold"
          themeColor="brandOnSurface"
          importantForAccessibility="no-hide-descendants"
        >
          {t('notifications.new')}
        </ThemedText>
      ) : null}
    </Tappable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    minHeight: 64,
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.three,
  },
  text: { flex: 1, gap: Spacing.half },
});
