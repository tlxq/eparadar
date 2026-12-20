import { StyleSheet, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { Button } from '@/components/button';
import { Skeleton } from '@/components/skeleton';
import { ThemedText } from '@/components/themed-text';
import { t } from '@/i18n';
import { AvatarSize, Spacing } from '@/constants/theme';
import { useBlockedUsers, useUnblockUser } from '@/features/friends/hooks';
import { SettingsGroup } from '@/components/settings-rows';
import { useUserId } from '@/hooks/use-user-id';
import { friendProfile } from '@/features/friends/api';
import { getErrorMessage } from '@/lib/errors';
import { showToast } from '@/store/toast';

export function BlockedList() {
  const userId = useUserId();
  const { data: blocked, isPending, isError, refetch } = useBlockedUsers();
  const unblock = useUnblockUser();

  function body() {
    if (isError && !blocked) {
      return (
        <View style={styles.row}>
          <ThemedText type="small" themeColor="textSecondary" style={styles.text}>
            {t('blocked.loadFailed')}
          </ThemedText>
          <Button
            label={t('common.retry')}
            size="sm"
            variant="secondary"
            onPress={() => refetch()}
          />
        </View>
      );
    }
    if (isPending || !userId) {
      return (
        <View style={styles.row}>
          <Skeleton width={40} height={40} radius={20} />
          <Skeleton width="50%" height={14} />
        </View>
      );
    }
    return (blocked ?? []).map((row) => {
      const person = friendProfile(row, userId);
      return (
        <View key={row.id} style={styles.row}>
          <Avatar
            name={person.display_name}
            avatarPath={person.avatar_url}
            size={AvatarSize.compact}
          />
          <View style={styles.text}>
            <ThemedText type="headline" numberOfLines={1}>
              {person.display_name}
            </ThemedText>
            <ThemedText type="caption" themeColor="textSecondary" numberOfLines={1}>
              @{person.username}
            </ThemedText>
          </View>
          <Button
            label={t('blocked.unblock')}
            size="sm"
            variant="secondary"
            loading={unblock.isPending && unblock.variables === person.id}
            onPress={() =>
              unblock.mutate(person.id, {
                onSuccess: () =>
                  showToast({ message: t('blocked.unblocked', { name: person.display_name }) }),
                onError: (error) => showToast({ tone: 'error', message: getErrorMessage(error) }),
              })
            }
          />
        </View>
      );
    });
  }

  const loaded = !isPending && !!userId && !(isError && !blocked);
  if (loaded && !blocked?.length) {
    return (
      <ThemedText type="small" themeColor="textSecondary" style={styles.note}>
        {t('blocked.none')}
      </ThemedText>
    );
  }

  return (
    <>
      {loaded ? (
        <ThemedText type="small" themeColor="textSecondary" style={styles.note}>
          {t('blocked.what')}
        </ThemedText>
      ) : null}
      <SettingsGroup>{body()}</SettingsGroup>
      {loaded ? (
        <ThemedText type="caption" themeColor="textSecondary" style={styles.note}>
          {t('blocked.note')}
        </ThemedText>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  note: { paddingHorizontal: Spacing.three },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.three,
  },
  text: { flex: 1, gap: Spacing.half },
});
